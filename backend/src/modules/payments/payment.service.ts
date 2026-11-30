
import Stripe from "stripe";
import mongoose from "mongoose";

import Payment from "./payment.model.js";
import PaymentWebhookEvent from "./payment-webhook-event.model.js";
import Order from "../orders/order.model.js";

import {
  confirmInventoryReservation,
  releaseInventoryReservation,
} from "../inventory/inventory-reservation.service.js";

let stripeClient: Stripe | null = null;

function getStripe(): Stripe {
  const secretKey = process.env.STRIPE_SECRET_KEY;
  if (!secretKey) {
    throw new Error("STRIPE_SECRET_KEY is missing from environment configuration.");
  }
  if (!stripeClient) stripeClient = new Stripe(secretKey);
  return stripeClient;
}

const frontendUrl =
  process.env.FRONTEND_URL || "http://localhost:5173";

const CHECKOUT_EXPIRY_MINUTES = 30;
const WEBHOOK_LEASE_MINUTES = 5;

export const createStripeCheckout = async (
  orderId: string,
  userId: string
) => {
  if (!mongoose.Types.ObjectId.isValid(orderId)) {
    throw new Error("Invalid order ID.");
  }

  const order = await Order.findOne({
    _id: orderId,
    userId,
  });

  if (!order) {
    throw new Error("Order not found.");
  }

  if (order.status !== "PENDING_PAYMENT") {
    throw new Error("This order cannot be paid.");
  }

  if (order.paymentStatus === "PAID") {
    throw new Error("This order has already been paid.");
  }

  const amountPaise = Math.round(
    order.pricing.grandTotal * 100
  );

  if (
    !Number.isSafeInteger(amountPaise) ||
    amountPaise <= 0
  ) {
    throw new Error("Invalid order amount.");
  }

  // Reuse an existing open Checkout Session.
  const existingPayment = await Payment.findOne({
    orderId: order._id,
    userId,
    provider: "STRIPE",
    status: "CREATED",
    stripeCheckoutSessionId: {
      $exists: true,
      $ne: null,
    },
  }).sort({ createdAt: -1 });

  if (existingPayment?.stripeCheckoutSessionId) {
    try {
      const existingSession =
        await getStripe().checkout.sessions.retrieve(
          existingPayment.stripeCheckoutSessionId
        );

      if (
        existingSession.status === "open" &&
        existingSession.url
      ) {
        return {
          paymentId: existingPayment._id,
          checkoutUrl: existingSession.url,
          sessionId: existingSession.id,
        };
      }
    } catch {
      // Continue by creating a new Checkout Session.
    }
  }

  const payment = await Payment.create({
    orderId: order._id,
    userId: order.userId,
    provider: "STRIPE",
    amountPaise,
    currency: "inr",
    status: "CREATED",
  });

  try {
    const session = await getStripe().checkout.sessions.create({
      mode: "payment",

      line_items: [
        {
          price_data: {
            currency: "inr",
            product_data: {
              name: `Marketplace Order ${order.orderNumber}`,
            },
            unit_amount: amountPaise,
          },
          quantity: 1,
        },
      ],

      client_reference_id: order._id.toString(),

      metadata: {
        orderId: order._id.toString(),
        paymentId: payment._id.toString(),
        userId,
      },

      payment_intent_data: {
        metadata: {
          orderId: order._id.toString(),
          paymentId: payment._id.toString(),
          userId,
        },
      },

      success_url:
        `${frontendUrl}/payment/success` +
        `?session_id={CHECKOUT_SESSION_ID}&orderId=${order._id}`,

      cancel_url:
        `${frontendUrl}/payment/cancel` +
        `?orderId=${order._id}`,

      expires_at:
        Math.floor(Date.now() / 1000) +
        CHECKOUT_EXPIRY_MINUTES * 60,
    });

    payment.stripeCheckoutSessionId = session.id;
    await payment.save();

    return {
      paymentId: payment._id,
      checkoutUrl: session.url,
      sessionId: session.id,
    };
  } catch (error) {
    payment.status = "FAILED";
    payment.failureReason =
      "Could not create Stripe Checkout Session";

    await payment.save();

    // Release reservations if Stripe session creation fails.
    for (const reservationId of order.reservationIds) {
      try {
        await releaseInventoryReservation(reservationId);
      } catch (releaseError) {
        console.error(
          "Checkout reservation cleanup requires reconciliation:",
          reservationId,
          releaseError
        );
      }
    }

    order.status = "CANCELLED";
    order.paymentStatus = "FAILED";

    await order.save();

    throw error;
  }
};

const markOrderPaid = async (
  session: Stripe.Checkout.Session
) => {
  const paymentId = session.metadata?.paymentId;
  const orderId = session.metadata?.orderId;
  const userId = session.metadata?.userId;

  if (!paymentId || !orderId || !userId) {
    throw new Error(
      "Stripe session is missing payment metadata."
    );
  }

  const payment = await Payment.findOne({
    _id: paymentId,
    orderId,
    userId,
    provider: "STRIPE",
  });

  if (!payment) {
    throw new Error("Matching payment record not found.");
  }

  const order = await Order.findOne({
    _id: orderId,
    userId,
  });

  if (!order) {
    throw new Error("Order not found for this payment.");
  }

  if (
    payment.stripeCheckoutSessionId &&
    payment.stripeCheckoutSessionId !== session.id
  ) {
    throw new Error("Stripe Checkout Session mismatch.");
  }

  if (
    session.client_reference_id &&
    session.client_reference_id !== order._id.toString()
  ) {
    throw new Error("Stripe order reference mismatch.");
  }

  if (
    session.payment_status !== "paid" ||
    session.amount_total !== payment.amountPaise ||
    session.currency?.toLowerCase() !== payment.currency
  ) {
    throw new Error(
      "Stripe payment amount or status verification failed."
    );
  }

  if (payment.status === "SUCCEEDED") {
    return;
  }

  if (order.paymentStatus === "PAID") {
    payment.status = "SUCCEEDED";

    payment.stripePaymentIntentId =
      typeof session.payment_intent === "string"
        ? session.payment_intent
        : session.payment_intent?.id;

    payment.paidAt = new Date();

    await payment.save();
    return;
  }

  if (order.status !== "PENDING_PAYMENT") {
    throw new Error(
      "Order is no longer eligible for payment confirmation."
    );
  }

  // Confirm each reservation only after verified payment.
  // Reservation confirmation is idempotent.
  for (const reservationId of order.reservationIds) {
    await confirmInventoryReservation(reservationId);
  }

  order.paymentStatus = "PAID";
  order.status = "CONFIRMED";

  await order.save();

  payment.status = "SUCCEEDED";

  payment.stripePaymentIntentId =
    typeof session.payment_intent === "string"
      ? session.payment_intent
      : session.payment_intent?.id;

  payment.paidAt = new Date();

  await payment.save();
};

const markPaymentFailed = async (
  session: Stripe.Checkout.Session
) => {
  const paymentId = session.metadata?.paymentId;
  const orderId = session.metadata?.orderId;
  const userId = session.metadata?.userId;

  if (!paymentId || !orderId || !userId) {
    return;
  }

  const payment = await Payment.findOne({
    _id: paymentId,
    orderId,
    userId,
    provider: "STRIPE",
  });

  if (!payment || payment.status === "SUCCEEDED") {
    return;
  }

  const order = await Order.findOne({
    _id: orderId,
    userId,
  });

  if (!order || order.paymentStatus === "PAID") {
    return;
  }

  for (const reservationId of order.reservationIds) {
    try {
      await releaseInventoryReservation(reservationId);
    } catch (error) {
      console.error(
        "Reservation release skipped or requires reconciliation:",
        reservationId,
        error
      );
    }
  }

  payment.status = "FAILED";
  payment.failureReason =
    "Stripe Checkout payment failed or expired";

  await payment.save();

  order.paymentStatus = "FAILED";
  order.status = "CANCELLED";

  await order.save();
};

// Atomically claim a webhook event.
// A currently active event cannot be processed by another request.
// Failed or stale events can be reclaimed.
const claimWebhookEvent = async (
  event: Stripe.Event
): Promise<{
  eventId: mongoose.Types.ObjectId;
  claimTime: Date;
} | null> => {
  const claimTime = new Date();

  try {
    const created = await PaymentWebhookEvent.create({
      provider: "STRIPE",
      eventId: event.id,
      eventType: event.type,
      status: "PROCESSING",
      processingStartedAt: claimTime,
      attempts: 1,
    });

    return {
      eventId: created._id,
      claimTime,
    };
  } catch (error: unknown) {
    if (
      !(
        error instanceof mongoose.mongo.MongoServerError &&
        error.code === 11000
      )
    ) {
      throw error;
    }
  }

  const existing = await PaymentWebhookEvent.findOne({
    provider: "STRIPE",
    eventId: event.id,
  });

  if (!existing) {
    throw new Error("Webhook event record could not be retrieved.");
  }

  if (existing.status === "PROCESSED") {
    return null;
  }

  const staleBefore = new Date(
    Date.now() - WEBHOOK_LEASE_MINUTES * 60 * 1000
  );

  const claimed = await PaymentWebhookEvent.findOneAndUpdate(
    {
      _id: existing._id,
      $or: [
        {
          status: "FAILED",
        },
        {
          status: "PROCESSING",
          processingStartedAt: {
            $lte: staleBefore,
          },
        },
        {
          status: "PROCESSING",
          processingStartedAt: {
            $exists: false,
          },
        },
      ],
    },
    {
      $set: {
        status: "PROCESSING",
        processingStartedAt: claimTime,
        eventType: event.type,
      },
      $unset: {
        error: 1,
        processedAt: 1,
      },
      $inc: {
        attempts: 1,
      },
    },
    {
      new: true,
    }
  );

  if (!claimed) {
    // Another request currently owns this event.
    return null;
  }

  return {
    eventId: claimed._id,
    claimTime,
  };
};

export const processStripeWebhook = async (
  event: Stripe.Event
): Promise<void> => {
  const claim = await claimWebhookEvent(event);

  if (!claim) {
    return;
  }

  const { eventId, claimTime } = claim;

  try {
    switch (event.type) {
      case "checkout.session.completed":
      case "checkout.session.async_payment_succeeded": {
        const session =
          event.data.object as Stripe.Checkout.Session;

        if (session.payment_status === "paid") {
          await markOrderPaid(session);
        }

        break;
      }

      case "checkout.session.async_payment_failed":
      case "checkout.session.expired": {
        const session =
          event.data.object as Stripe.Checkout.Session;

        await markPaymentFailed(session);
        break;
      }

      case "charge.refunded": {
        const charge = event.data.object as Stripe.Charge;

        // Only mark the payment refunded after a full refund.
        if (!charge.refunded) {
          break;
        }

        const paymentIntentId =
          typeof charge.payment_intent === "string"
            ? charge.payment_intent
            : charge.payment_intent?.id;

        if (paymentIntentId) {
          const payment = await Payment.findOne({
            stripePaymentIntentId: paymentIntentId,
          });

          if (payment) {
            payment.status = "REFUNDED";
            await payment.save();

            await Order.findByIdAndUpdate(
              payment.orderId,
              {
                $set: {
                  paymentStatus: "REFUNDED",
                },
              }
            );
          }
        }

        break;
      }

      default:
        break;
    }

    // Only the current lease owner can mark this event processed.
    await PaymentWebhookEvent.updateOne(
      {
        _id: eventId,
        status: "PROCESSING",
        processingStartedAt: claimTime,
      },
      {
        $set: {
          status: "PROCESSED",
          processedAt: new Date(),
        },
        $unset: {
          error: 1,
        },
      }
    );
  } catch (error) {
    // An old attempt must not overwrite a newer attempt's state.
    await PaymentWebhookEvent.updateOne(
      {
        _id: eventId,
        status: "PROCESSING",
        processingStartedAt: claimTime,
      },
      {
        $set: {
          status: "FAILED",
          error:
            error instanceof Error
              ? error.message.slice(0, 2000)
              : "Webhook processing failed",
        },
      }
    );

    throw error;
  }
};

export const getCustomerPaymentStatus = async (
  orderId: string,
  userId: string
) => {
  if (!mongoose.Types.ObjectId.isValid(orderId)) {
    throw new Error("Invalid order ID.");
  }

  const order = await Order.findOne({
    _id: orderId,
    userId,
  });

  if (!order) {
    throw new Error("Order not found.");
  }

  const payment = await Payment.findOne({
    orderId,
    userId,
  }).sort({
    createdAt: -1,
  });

  return {
    orderStatus: order.status,
    paymentStatus: order.paymentStatus,
    latestPayment: payment,
  };
};

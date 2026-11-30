
import type { Request, Response } from "express";
import Stripe from "stripe";

import {
  createStripeCheckout,
  getCustomerPaymentStatus,
  processStripeWebhook,
} from "./payment.service.js";

function getUserId(req: Request): string {
  const userId = req.user?.userId;

  if (!userId) {
    throw new Error("Authentication required.");
  }

  return userId;
}

export const createCheckoutController = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const userId = getUserId(req);

    const { orderId } = req.body as {
      orderId?: string;
    };

    if (!orderId || typeof orderId !== "string") {
      res.status(400).json({
        success: false,
        message: "Valid orderId is required.",
      });
      return;
    }

    const result = await createStripeCheckout(orderId, userId);

    res.status(201).json({
      success: true,
      message: "Stripe Checkout Session created.",
      data: result,
    });
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Unable to create checkout.";

    res.status(message === "Authentication required." ? 401 : 400).json({
      success: false,
      message,
    });
  }
};

export const paymentStatusController = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const userId = getUserId(req);

    const result = await getCustomerPaymentStatus(
      String(req.params.orderId),
      userId
    );

    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Unable to get payment status.";

    res.status(message === "Authentication required." ? 401 : 400).json({
      success: false,
      message,
    });
  }
};

export const stripeWebhookController = async (
  req: Request,
  res: Response
): Promise<void> => {
  const signature = req.headers["stripe-signature"];
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  const stripeSecretKey = process.env.STRIPE_SECRET_KEY;

  if (!signature || !webhookSecret || !stripeSecretKey) {
    res.status(400).json({
      success: false,
      message: "Missing Stripe webhook configuration.",
    });
    return;
  }

  try {
    const stripe = new Stripe(stripeSecretKey);

    const event = stripe.webhooks.constructEvent(
      req.body as Buffer,
      signature,
      webhookSecret
    );

    await processStripeWebhook(event);

    res.status(200).json({
      success: true,
      received: true,
    });
  } catch (error) {
    console.error("Stripe webhook error:", error);

    res.status(400).json({
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "Webhook processing failed.",
    });
  }
};

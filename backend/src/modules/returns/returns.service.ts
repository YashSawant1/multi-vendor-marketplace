
import { randomBytes } from "crypto";
import { Types } from "mongoose";
import Stripe from "stripe";

import ReturnRequest from "./return.model.js";
import Order from "../orders/order.model.js";
import Shipment from "../shipping/shipment.model.js";
import Payment from "../payments/payment.model.js";

import type {
  CreateReturnInput,
  ReturnActor,
  ReviewReturnInput,
} from "./returns.types.js";

const stripeKey = process.env.STRIPE_SECRET_KEY;

if (!stripeKey) {
  throw new Error("STRIPE_SECRET_KEY is missing from .env");
}

const stripe = new Stripe(stripeKey);

const RETURN_WINDOW_DAYS = Number(
  process.env.RETURN_WINDOW_DAYS || 7
);

const generateReturnNumber = () =>
  `RET-${Date.now()}-${randomBytes(3).toString("hex").toUpperCase()}`;

const assertSellerAccess = async (
  actor: ReturnActor,
  sellerId: Types.ObjectId
) => {
  if (actor.role === "ADMIN") return;

  if (
    actor.role !== "SELLER" ||
    !actor.sellerId ||
    String(actor.sellerId) !== String(sellerId)
  ) {
    throw new Error("You cannot manage this return request");
  }
};

export const createReturnRequest = async (
  actor: ReturnActor,
  input: CreateReturnInput
) => {
  if (actor.role !== "USER") {
    throw new Error("Only customers can request returns");
  }

  if (!Types.ObjectId.isValid(input.orderId)) {
    throw new Error("Invalid order ID");
  }

  if (!input.items?.length) {
    throw new Error("Select at least one product to return");
  }

  const customerReason = input.customerReason?.trim();

  if (!customerReason || customerReason.length < 5) {
    throw new Error("Please provide a valid return reason");
  }

  const order = await Order.findOne({
    _id: input.orderId,
    userId: actor.userId,
  });

  if (!order) throw new Error("Order not found");

  if (order.paymentStatus !== "PAID") {
    throw new Error("Only paid orders can be returned");
  }

  const normalizedItems = input.items.map((item) => {
    if (!Types.ObjectId.isValid(item.productId)) {
      throw new Error("Invalid product ID");
    }

    if (!Number.isSafeInteger(item.quantity) || item.quantity < 1) {
      throw new Error("Return quantity must be a positive integer");
    }

    if (!item.reason?.trim()) {
      throw new Error("A reason is required for each returned product");
    }

    return {
      productId: item.productId,
      quantity: item.quantity,
      reason: item.reason.trim(),
    };
  });

  const uniqueProductIds = new Set(
    normalizedItems.map((item) => item.productId)
  );

  if (uniqueProductIds.size !== normalizedItems.length) {
    throw new Error("Duplicate products are not allowed in one return request");
  }

  const sellers = new Set<string>();

  for (const item of normalizedItems) {
    const orderItem = order.items.find(
      (candidate) =>
        String(candidate.productId) === item.productId
    );

    if (!orderItem) {
      throw new Error("Product does not belong to this order");
    }

    sellers.add(String(orderItem.sellerId));
  }

  if (sellers.size !== 1) {
    throw new Error(
      "Create separate return requests for products from different sellers"
    );
  }

  const sellerId = new Types.ObjectId([...sellers][0]);

  const shipment = await Shipment.findOne({
    orderId: order._id,
    sellerId,
    status: "DELIVERED",
  });

  if (!shipment || !shipment.deliveredAt) {
    throw new Error("Products must be delivered before requesting a return");
  }

  const deadline = new Date(shipment.deliveredAt);
  deadline.setDate(deadline.getDate() + RETURN_WINDOW_DAYS);

  if (new Date() > deadline) {
    throw new Error("The return window has expired");
  }

  const returnItems = [];

  for (const item of normalizedItems) {
    const orderItem = order.items.find(
      (candidate) =>
        String(candidate.productId) === item.productId &&
        String(candidate.sellerId) === String(sellerId)
    );

    if (!orderItem) {
      throw new Error("Invalid order item");
    }

    const alreadyRequested = await ReturnRequest.find({
      orderId: order._id,
      sellerId,
      status: {
        $nin: ["REJECTED", "CANCELLED"],
      },
      "items.productId": orderItem.productId,
    });

    const previouslyReturnedQuantity = alreadyRequested.reduce(
      (total, request) => {
        const matchingItems = request.items.filter(
          (existing) =>
            String(existing.productId) === String(orderItem.productId)
        );

        return total + matchingItems.reduce(
          (sum, existing) => sum + existing.quantity,
          0
        );
      },
      0
    );

    if (
      previouslyReturnedQuantity + item.quantity >
      orderItem.quantity
    ) {
      throw new Error(
        `Return quantity exceeds purchased quantity for ${orderItem.productName}`
      );
    }

    const originalLineValue =
      orderItem.lineSubtotal - orderItem.discount;

    const refundPerUnit =
      orderItem.quantity > 0
        ? originalLineValue / orderItem.quantity
        : 0;

    const refundAmountPaise = Math.round(
      refundPerUnit * item.quantity * 100
    );

    returnItems.push({
      productId: orderItem.productId,
      productName: orderItem.productName,
      quantity: item.quantity,
      unitPrice: orderItem.unitPrice,
      refundAmountPaise,
      reason: item.reason,
    });
  }

  const refundAmountPaise = returnItems.reduce(
    (total, item) => total + item.refundAmountPaise,
    0
  );

  if (refundAmountPaise <= 0) {
    throw new Error("Calculated refund amount is invalid");
  }

  return ReturnRequest.create({
    returnNumber: generateReturnNumber(),
    orderId: order._id,
    userId: order.userId,
    sellerId,
    items: returnItems,
    customerReason,
    refundAmountPaise,
    status: "REQUESTED",
  });
};

export const reviewReturnRequest = async (
  actor: ReturnActor,
  returnId: string,
  input: ReviewReturnInput
) => {
  if (!Types.ObjectId.isValid(returnId)) {
    throw new Error("Invalid return request ID");
  }

  if (!["APPROVED", "REJECTED"].includes(input.decision)) {
    throw new Error("Invalid return decision");
  }

  const returnRequest = await ReturnRequest.findById(returnId);

  if (!returnRequest) {
    throw new Error("Return request not found");
  }

  await assertSellerAccess(actor, returnRequest.sellerId);

  if (returnRequest.status !== "REQUESTED") {
    throw new Error("This return request has already been reviewed");
  }

  returnRequest.status = input.decision;
  returnRequest.sellerResponse = input.response?.trim();

  if (input.decision === "APPROVED") {
    returnRequest.approvedAt = new Date();
  }

  await returnRequest.save();

  return returnRequest;
};

export const updateReturnReceipt = async (
  actor: ReturnActor,
  returnId: string,
  status: "PICKUP_SCHEDULED" | "RECEIVED",
  notes?: string
) => {
  if (!Types.ObjectId.isValid(returnId)) {
    throw new Error("Invalid return request ID");
  }

  const returnRequest = await ReturnRequest.findById(returnId);

  if (!returnRequest) {
    throw new Error("Return request not found");
  }

  await assertSellerAccess(actor, returnRequest.sellerId);

  if (
    status === "PICKUP_SCHEDULED" &&
    returnRequest.status !== "APPROVED"
  ) {
    throw new Error("Only approved returns can be scheduled for pickup");
  }

  if (
    status === "RECEIVED" &&
    !["APPROVED", "PICKUP_SCHEDULED"].includes(returnRequest.status)
  ) {
    throw new Error("This return is not ready to be marked received");
  }

  returnRequest.status = status;

  if (status === "RECEIVED") {
    returnRequest.receivedAt = new Date();
  }

  if (notes) {
    returnRequest.adminNotes = notes.trim();
  }

  await returnRequest.save();

  return returnRequest;
};

export const processReturnRefund = async (
  actor: ReturnActor,
  returnId: string,
  adminNotes?: string
) => {
  if (actor.role !== "ADMIN") {
    throw new Error("Only administrators can initiate refunds");
  }

  if (!Types.ObjectId.isValid(returnId)) {
    throw new Error("Invalid return request ID");
  }

  const returnRequest = await ReturnRequest.findById(returnId);

  if (!returnRequest) {
    throw new Error("Return request not found");
  }

  if (returnRequest.status !== "RECEIVED") {
    throw new Error("Returned products must be received before refund");
  }

  const payment = await Payment.findOne({
    orderId: returnRequest.orderId,
    status: "SUCCEEDED",
  }).sort({ createdAt: -1 });

  if (!payment?.stripePaymentIntentId) {
    throw new Error("Successful Stripe payment was not found");
  }

  const order = await Order.findById(returnRequest.orderId);

  if (!order) throw new Error("Original order not found");

  const refund = await stripe.refunds.create(
    {
      payment_intent: payment.stripePaymentIntentId,
      amount: returnRequest.refundAmountPaise,
      reason: "requested_by_customer",
      metadata: {
        returnId: returnRequest._id.toString(),
        orderId: returnRequest.orderId.toString(),
      },
    },
    {
      idempotencyKey: `return-refund-${returnRequest._id.toString()}`,
    }
  );

  returnRequest.stripeRefundId = refund.id;
  returnRequest.status =
    refund.status === "succeeded" ? "REFUNDED" : "REFUND_PROCESSING";

  if (refund.status === "succeeded") {
    returnRequest.refundedAt = new Date();
  }

  if (adminNotes) {
    returnRequest.adminNotes = adminNotes.trim();
  }

  await returnRequest.save();

  const completedRefunds = await ReturnRequest.find({
    orderId: returnRequest.orderId,
    status: "REFUNDED",
  });

  const totalRefunded = completedRefunds.reduce(
    (total, request) => total + request.refundAmountPaise,
    0
  );

  const orderTotalPaise = Math.round(
    order.pricing.grandTotal * 100
  );

  order.paymentStatus =
    totalRefunded >= orderTotalPaise
      ? "REFUNDED"
      : "PARTIALLY_REFUNDED";

  await order.save();

  return {
    returnRequest,
    stripeRefundId: refund.id,
    stripeRefundStatus: refund.status,
  };
};

export const cancelReturnRequest = async (
  userId: string,
  returnId: string
) => {
  if (!Types.ObjectId.isValid(returnId)) {
    throw new Error("Invalid return request ID");
  }

  const returnRequest = await ReturnRequest.findOne({
    _id: returnId,
    userId,
  });

  if (!returnRequest) {
    throw new Error("Return request not found");
  }

  if (returnRequest.status !== "REQUESTED") {
    throw new Error("Only pending return requests can be cancelled");
  }

  returnRequest.status = "CANCELLED";
  await returnRequest.save();

  return returnRequest;
};

export const getCustomerReturns = async (userId: string) => {
  return ReturnRequest.find({ userId })
    .populate("orderId", "orderNumber status")
    .populate("sellerId", "storeName")
    .sort({ createdAt: -1 });
};

export const getSellerReturns = async (actor: ReturnActor) => {
  if (actor.role === "ADMIN") {
    return ReturnRequest.find()
      .populate("orderId", "orderNumber")
      .populate("userId", "name email")
      .populate("sellerId", "storeName")
      .sort({ createdAt: -1 });
  }

  if (actor.role !== "SELLER" || !actor.sellerId) {
    throw new Error("Seller access required");
  }

  return ReturnRequest.find({ sellerId: actor.sellerId })
    .populate("orderId", "orderNumber")
    .populate("userId", "name email")
    .sort({ createdAt: -1 });
};

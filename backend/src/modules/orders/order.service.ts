import { randomBytes } from "node:crypto";
import { Types } from "mongoose";

import Order from "./order.model.js";
import Cart from "../cart/cart.model.js";
import User from "../users/user.model.js";
import MediaAsset from "../media/media.model.js";
import "../products/product.model.js";
import "../sellers/seller.model.js";

import InventoryReservation from "../inventory/inventory-reservation.model.js";
import {
  reserveInventory,
  releaseInventoryReservation,
} from "../inventory/inventory-reservation.service.js";

import type { CreateOrderInput } from "./order.types.js";
import { validateCreateOrder } from "./order.validation.js";

const generateOrderNumber = (): string => {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  const randomPart = randomBytes(4).toString("hex").toUpperCase();
  return `ORD-${datePart}-${randomPart}`;
};

export const createOrder = async (
  userId: Types.ObjectId,
  input: CreateOrderInput
) => {
  validateCreateOrder(input);

  const user = await User.findOne({ _id: userId, status: "ACTIVE" }).select("_id");
  if (!user) throw new Error("Active customer account not found.");

  const cart = await Cart.findOne({ userId }).populate({
    path: "items.productId",
    select: "name sku mrp sellingPrice stockQuantity approvalStatus isActive images sellerId",
    populate: { path: "sellerId", select: "storeName approvalStatus" },
  });

  if (!cart || cart.items.length === 0) throw new Error("Your cart is empty.");

  const reservations: Types.ObjectId[] = [];
  let createdOrderId: Types.ObjectId | null = null;

  try {
    const orderItems = [];
    let subtotal = 0;
    let totalDiscount = 0;

    for (const cartItem of cart.items) {
      const product = cartItem.productId as any;
      if (!product?._id) throw new Error("A product in your cart no longer exists.");

      if (product.approvalStatus !== "APPROVED" || product.isActive !== true) {
        throw new Error(`Product '${product.name}' is not available for purchase.`);
      }

      const seller = product.sellerId;
      if (!seller || seller.approvalStatus !== "APPROVED") {
        throw new Error(`Seller for '${product.name}' is not approved.`);
      }

      const quantity = cartItem.quantity;
      if (!Number.isSafeInteger(quantity) || quantity < 1) {
        throw new Error("Invalid product quantity.");
      }

      const mrp = Number(product.mrp);
      const sellingPrice = Number(product.sellingPrice);
      if (!Number.isFinite(mrp) || !Number.isFinite(sellingPrice) ||
          mrp < 0 || sellingPrice < 0 || sellingPrice > mrp) {
        throw new Error(`Invalid pricing for '${product.name}'.`);
      }

      const reservation = await reserveInventory({ userId, productId: product._id, quantity });
      reservations.push(reservation._id);

      const lineSubtotal = sellingPrice * quantity;
      const lineDiscount = (mrp - sellingPrice) * quantity;
      subtotal += lineSubtotal;
      totalDiscount += lineDiscount;

      let productImage: string | undefined;
      if (product.images?.length > 0) {
        const media = await MediaAsset.findOne({
          _id: product.images[0],
          status: "READY",
          visibility: "PUBLIC",
        }).select("key");
        productImage = media?.key;
      }

      orderItems.push({
        productId: product._id,
        sellerId: seller._id,
        productName: product.name,
        sku: product.sku,
        productImage,
        sellerStoreName: seller.storeName,
        unitPrice: sellingPrice,
        mrp,
        quantity,
        lineSubtotal,
        discount: lineDiscount,
      });
    }

    if (!Number.isFinite(subtotal) || !Number.isFinite(totalDiscount)) {
      throw new Error("Invalid order pricing calculation.");
    }

    const shippingFee = 0;
    const tax = 0;
    const grandTotal = subtotal + shippingFee + tax;

    const order = await Order.create({
      orderNumber: generateOrderNumber(),
      userId,
      items: orderItems,
      shippingAddress: input.shippingAddress,
      billingAddress: input.billingAddress ?? input.shippingAddress,
      pricing: { subtotal, discount: totalDiscount, shippingFee, tax, grandTotal },
      reservationIds: reservations,
      status: "PENDING_PAYMENT",
      paymentStatus: "PENDING",
      currency: "INR",
    });

    createdOrderId = order._id;

    const linked = await InventoryReservation.updateMany(
      { _id: { $in: reservations }, userId, status: "ACTIVE", orderId: { $exists: false } },
      { $set: { orderId: order._id } }
    );

    if (linked.modifiedCount !== reservations.length) {
      throw new Error("Failed to link all inventory reservations to the order.");
    }

    await Cart.updateOne({ _id: cart._id, userId }, { $set: { items: [] } });
    return order;
  } catch (error) {
    if (createdOrderId) {
      await Order.deleteOne({ _id: createdOrderId, status: "PENDING_PAYMENT" });
    }

    for (const reservationId of reservations) {
      try {
        await releaseInventoryReservation(reservationId);
      } catch (releaseError) {
        console.error("[Order Cleanup] Reservation requires reconciliation:", reservationId, releaseError);
      }
    }
    throw error;
  }
};

export const getCustomerOrders = async (userId: Types.ObjectId) =>
  Order.find({ userId }).sort({ createdAt: -1 }).lean();

export const getCustomerOrderById = async (userId: Types.ObjectId, orderId: string) => {
  if (!Types.ObjectId.isValid(orderId)) throw new Error("Invalid order ID.");
  const order = await Order.findOne({ _id: orderId, userId }).lean();
  if (!order) throw new Error("Order not found.");
  return order;
};

export const cancelCustomerOrder = async (userId: Types.ObjectId, orderId: string) => {
  if (!Types.ObjectId.isValid(orderId)) throw new Error("Invalid order ID.");

  const order = await Order.findOneAndUpdate(
    { _id: orderId, userId, status: "PENDING_PAYMENT", paymentStatus: "PENDING" },
    { $set: { status: "CANCELLED" } },
    { new: true }
  );

  if (!order) {
    const existing = await Order.findOne({ _id: orderId, userId }).select("status paymentStatus");
    if (!existing) throw new Error("Order not found.");
    throw new Error("This order cannot be cancelled because its payment or order status has changed.");
  }

  const activeReservations = await InventoryReservation.find({
    _id: { $in: order.reservationIds },
    status: "ACTIVE",
  }).select("_id");

  const failures: unknown[] = [];
  for (const reservation of activeReservations) {
    try {
      await releaseInventoryReservation(reservation._id);
    } catch (error) {
      failures.push(error);
      console.error("[Order Cancellation] Reservation release failed:", reservation._id, error);
    }
  }

  if (failures.length) {
    throw new Error("Order cancelled, but some inventory reservations require reconciliation.");
  }
  return order;
};

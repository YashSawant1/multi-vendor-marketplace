import { Types } from "mongoose";
import Shipment, {
  type IShipment,
  type ShipmentStatus,
} from "./shipment.model.js";
import Order from "../orders/order.model.js";
import type {
  CreateShipmentInput,
  ShippingActor,
  UpdateShipmentInput,
} from "./shipping.types.js";

const validTransitions: Record<ShipmentStatus, ShipmentStatus[]> = {
  READY_TO_SHIP: ["PICKED_UP", "FAILED", "CANCELLED" as ShipmentStatus],
  PICKED_UP: ["IN_TRANSIT", "FAILED", "RETURNED"],
  IN_TRANSIT: ["OUT_FOR_DELIVERY", "FAILED", "RETURNED"],
  OUT_FOR_DELIVERY: ["DELIVERED", "FAILED", "RETURNED"],
  DELIVERED: [],
  FAILED: ["READY_TO_SHIP", "PICKED_UP"],
  RETURNED: [],
};

function toObjectId(value: string | Types.ObjectId): Types.ObjectId {
  if (value instanceof Types.ObjectId) {
    return value;
  }

  if (!Types.ObjectId.isValid(value)) {
    throw new Error("Invalid ObjectId.");
  }

  return new Types.ObjectId(value);
}

function requireSellerId(actor: ShippingActor): Types.ObjectId {
  if (!actor.sellerId) {
    throw new Error("Seller profile is required.");
  }

  return toObjectId(actor.sellerId);
}

function assertAdmin(actor: ShippingActor): void {
  if (actor.role !== "ADMIN") {
    throw new Error("Admin access required.");
  }
}

function assertSeller(actor: ShippingActor): void {
  if (actor.role !== "SELLER" && actor.role !== "ADMIN") {
    throw new Error("Seller or admin access required.");
  }
}

function normalizeProductId(value: unknown): string {
  return String(value);
}

/**
 * Create a shipment for an order.
 *
 * Sellers can only create shipments for their own order items.
 * Admins can create shipments for a selected seller.
 */
export async function createShipment(
  actor: ShippingActor,
  input: CreateShipmentInput
): Promise<IShipment> {
  assertSeller(actor);

  if (!Types.ObjectId.isValid(input.orderId)) {
    throw new Error("Invalid order ID.");
  }

  const order = await Order.findById(input.orderId);

  if (!order) {
    throw new Error("Order not found.");
  }

  if (
    order.paymentStatus !== "PAID" &&
    order.paymentStatus !== "PARTIALLY_REFUNDED"
  ) {
    throw new Error("Shipment can only be created for a paid order.");
  }

  if (
    order.status !== "CONFIRMED" &&
    order.status !== "PROCESSING" &&
    order.status !== "SHIPPED"
  ) {
    throw new Error("Order is not in a shippable status.");
  }

  if (!input.items || input.items.length === 0) {
    throw new Error("Shipment must contain at least one item.");
  }

  const selectedSellerId =
    actor.role === "SELLER"
      ? requireSellerId(actor)
      : input.sellerId
        ? toObjectId(input.sellerId)
        : undefined;

  if (!selectedSellerId) {
    throw new Error("Seller ID is required when an admin creates a shipment.");
  }

  // Get all order items belonging to the selected seller.
  const sellerOrderItems = order.items.filter(
    (item) => String(item.sellerId) === String(selectedSellerId)
  );

  if (sellerOrderItems.length === 0) {
    throw new Error("This seller has no items in the order.");
  }

  // Validate requested shipment items.
  const selectedItems = input.items.map((item) => {
    if (!Types.ObjectId.isValid(item.productId)) {
      throw new Error("Invalid product ID in shipment.");
    }

    if (!Number.isInteger(item.quantity) || item.quantity <= 0) {
      throw new Error("Shipment quantity must be a positive integer.");
    }

    const expectedItem = sellerOrderItems.find(
      (orderItem) =>
        normalizeProductId(orderItem.productId) === item.productId
    );

    if (!expectedItem) {
      throw new Error("Product does not belong to this seller's order.");
    }

    if (item.quantity !== expectedItem.quantity) {
      throw new Error(
        "Partial shipments are not supported. Include the full ordered quantity."
      );
    }

    return {
      productId: new Types.ObjectId(item.productId),
      quantity: item.quantity,
    };
  });

  // Reject duplicate product IDs in a shipment.
  const uniqueProductIds = new Set(
    selectedItems.map((item) => String(item.productId))
  );

  if (uniqueProductIds.size !== selectedItems.length) {
    throw new Error("Duplicate products are not allowed in a shipment.");
  }

  // Every product belonging to this seller must be included.
  if (selectedItems.length !== sellerOrderItems.length) {
    throw new Error(
      "Shipment must contain all products belonging to this seller."
    );
  }

  // Prevent duplicate shipments for the same seller/order.
  const existingShipment = await Shipment.findOne({
    orderId: order._id,
    sellerId: selectedSellerId,
  });

  if (existingShipment) {
    throw new Error("Shipment already exists for this seller and order.");
  }

  const shipment = await Shipment.create({
    orderId: order._id,
    sellerId: selectedSellerId,
    userId: order.userId,
    items: selectedItems,
    carrierName: input.carrierName,
    trackingNumber: input.trackingNumber,
    trackingUrl: input.trackingUrl,
    estimatedDelivery: input.estimatedDelivery
      ? new Date(input.estimatedDelivery)
      : undefined,
    status: "READY_TO_SHIP",
    events: [
      {
        status: "READY_TO_SHIP",
        description: "Shipment created and ready to ship.",
        timestamp: new Date(),
      },
    ],
  });

  return shipment;
}

/**
 * Update shipment tracking information and shipment status.
 */
export async function updateShipment(
  actor: ShippingActor,
  shipmentId: string,
  input: UpdateShipmentInput
): Promise<IShipment> {
  assertSeller(actor);

  if (!Types.ObjectId.isValid(shipmentId)) {
    throw new Error("Invalid shipment ID.");
  }

  const shipment = await Shipment.findById(shipmentId);

  if (!shipment) {
    throw new Error("Shipment not found.");
  }

  // Seller ownership enforcement.
  if (actor.role === "SELLER") {
    const sellerId = requireSellerId(actor);

    if (String(shipment.sellerId) !== String(sellerId)) {
      throw new Error("You cannot update another seller's shipment.");
    }
  }

  if (input.carrierName !== undefined) {
    shipment.carrierName = input.carrierName;
  }

  if (input.trackingNumber !== undefined) {
    shipment.trackingNumber = input.trackingNumber;
  }

  if (input.trackingUrl !== undefined) {
    shipment.trackingUrl = input.trackingUrl;
  }

  if (input.estimatedDelivery !== undefined) {
    if (input.estimatedDelivery === null) {
      shipment.estimatedDelivery = undefined;
    } else {
      const date = new Date(input.estimatedDelivery);

      if (Number.isNaN(date.getTime())) {
        throw new Error("Invalid estimated delivery date.");
      }

      shipment.estimatedDelivery = date;
    }
  }

  if (input.status !== undefined) {
    const nextStatus = input.status;

    if (!validTransitions[shipment.status].includes(nextStatus)) {
      throw new Error(
        `Invalid shipment status transition: ${shipment.status} -> ${nextStatus}`
      );
    }

    shipment.status = nextStatus;

    if (nextStatus === "PICKED_UP" || nextStatus === "IN_TRANSIT") {
      shipment.shippedAt = shipment.shippedAt ?? new Date();
    }

    if (nextStatus === "DELIVERED") {
      shipment.deliveredAt = new Date();
    }

    shipment.events.push({
      status: nextStatus,
      description:
        input.description ??
        input.note ??
        `Shipment status updated to ${nextStatus}.`,
      location: input.location,
      updatedAt: new Date(),
    });
  }

  await shipment.save();

  // Update aggregate order status when shipment state changes.
  await updateOrderShipmentStatus(shipment.orderId);

  return shipment;
}

/**
 * Recalculate order shipping status based on its shipments.
 */
async function updateOrderShipmentStatus(
  orderId: Types.ObjectId
): Promise<void> {
  const order = await Order.findById(orderId);

  if (!order) {
    return;
  }

  const shipments = await Shipment.find({ orderId });

  if (shipments.length === 0) {
    return;
  }

  const allDelivered = shipments.every(
    (shipment) => shipment.status === "DELIVERED"
  );

  const anyShipped = shipments.some(
    (shipment) =>
      shipment.status === "PICKED_UP" ||
      shipment.status === "IN_TRANSIT" ||
      shipment.status === "OUT_FOR_DELIVERY" ||
      shipment.status === "DELIVERED"
  );

  if (allDelivered) {
    order.status = "DELIVERED";
  } else if (anyShipped) {
    order.status = "SHIPPED";
  } else if (order.status === "CONFIRMED") {
    order.status = "PROCESSING";
  }

  await order.save();
}

/**
 * Customer: list their shipments.
 */
export async function getCustomerShipments(
  userId: string,
  page = 1,
  limit = 20
) {
  const safePage = Math.max(1, page);
  const safeLimit = Math.min(Math.max(1, limit), 50);

  const filter = {
    userId: toObjectId(userId),
  };

  const [shipments, total] = await Promise.all([
    Shipment.find(filter)
      .populate("orderId", "orderNumber status paymentStatus")
      .populate("sellerId", "storeName")
      .sort({ createdAt: -1 })
      .skip((safePage - 1) * safeLimit)
      .limit(safeLimit)
      .lean(),

    Shipment.countDocuments(filter),
  ]);

  return {
    shipments,
    pagination: {
      page: safePage,
      limit: safeLimit,
      total,
      pages: Math.ceil(total / safeLimit),
      hasNextPage: safePage * safeLimit < total,
      hasPreviousPage: safePage > 1,
    },
  };
}

/**
 * Seller: list shipments belonging to their store.
 * Admin: list shipments across the marketplace.
 */
export async function getSellerShipments(
  actor: ShippingActor,
  page = 1,
  limit = 20
) {
  assertSeller(actor);

  const safePage = Math.max(1, page);
  const safeLimit = Math.min(Math.max(1, limit), 50);

  const filter: Record<string, unknown> = {};

  if (actor.role === "SELLER") {
    filter.sellerId = requireSellerId(actor);
  }

  const [shipments, total] = await Promise.all([
    Shipment.find(filter)
      .populate("orderId", "orderNumber status paymentStatus")
      .populate("sellerId", "storeName")
      .populate("userId", "name email phone")
      .sort({ createdAt: -1 })
      .skip((safePage - 1) * safeLimit)
      .limit(safeLimit)
      .lean(),

    Shipment.countDocuments(filter),
  ]);

  return {
    shipments,
    pagination: {
      page: safePage,
      limit: safeLimit,
      total,
      pages: Math.ceil(total / safeLimit),
      hasNextPage: safePage * safeLimit < total,
      hasPreviousPage: safePage > 1,
    },
  };
}
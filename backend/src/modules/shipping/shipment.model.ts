
import mongoose, { Document, Schema, Types } from "mongoose";

export type ShipmentStatus =
  | "READY_TO_SHIP"
  | "PICKED_UP"
  | "IN_TRANSIT"
  | "OUT_FOR_DELIVERY"
  | "DELIVERED"
  | "FAILED"
  | "RETURNED";

export interface IShipmentItem {
  productId: Types.ObjectId;
  productName: string;
  quantity: number;
}

export interface IShipmentEvent {
  status: ShipmentStatus;
  description: string;
  location?: string;
  updatedAt: Date;
}

export interface IShipment extends Document {
  orderId: Types.ObjectId;
  sellerId: Types.ObjectId;
  userId: Types.ObjectId;
  items: IShipmentItem[];
  carrierName?: string;
  trackingNumber?: string;
  trackingUrl?: string;
  status: ShipmentStatus;
  estimatedDelivery?: Date;
  shippedAt?: Date;
  deliveredAt?: Date;
  events: IShipmentEvent[];
  createdAt: Date;
  updatedAt: Date;
}

const shipmentItemSchema = new Schema<IShipmentItem>(
  {
    productId: {
      type: Schema.Types.ObjectId,
      ref: "Product",
      required: true,
    },
    productName: { type: String, required: true },
    quantity: { type: Number, required: true, min: 1 },
  },
  { _id: false }
);

const shipmentEventSchema = new Schema<IShipmentEvent>(
  {
    status: {
      type: String,
      enum: [
        "READY_TO_SHIP",
        "PICKED_UP",
        "IN_TRANSIT",
        "OUT_FOR_DELIVERY",
        "DELIVERED",
        "FAILED",
        "RETURNED",
      ],
      required: true,
    },
    description: { type: String, required: true },
    location: String,
    updatedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const shipmentSchema = new Schema<IShipment>(
  {
    orderId: {
      type: Schema.Types.ObjectId,
      ref: "Order",
      required: true,
    },
    sellerId: {
      type: Schema.Types.ObjectId,
      ref: "SellerProfile",
      required: true,
    },
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    items: {
      type: [shipmentItemSchema],
      required: true,
      validate: {
        validator: (items: IShipmentItem[]) => items.length > 0,
        message: "A shipment must contain at least one item",
      },
    },
    carrierName: String,
    trackingNumber: String,
    trackingUrl: String,
    status: {
      type: String,
      enum: [
        "READY_TO_SHIP",
        "PICKED_UP",
        "IN_TRANSIT",
        "OUT_FOR_DELIVERY",
        "DELIVERED",
        "FAILED",
        "RETURNED",
      ],
      default: "READY_TO_SHIP",
    },
    estimatedDelivery: Date,
    shippedAt: Date,
    deliveredAt: Date,
    events: { type: [shipmentEventSchema], default: [] },
  },
  { timestamps: true }
);

shipmentSchema.index(
  { orderId: 1, sellerId: 1 },
  { unique: true }
);
shipmentSchema.index({ userId: 1, createdAt: -1 });
shipmentSchema.index({ sellerId: 1, createdAt: -1 });
shipmentSchema.index({ trackingNumber: 1 }, { sparse: true });

export default mongoose.model<IShipment>("Shipment", shipmentSchema);

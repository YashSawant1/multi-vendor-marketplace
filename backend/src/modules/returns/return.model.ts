
import mongoose, { Document, Schema, Types } from "mongoose";

export type ReturnStatus =
  | "REQUESTED"
  | "APPROVED"
  | "REJECTED"
  | "PICKUP_SCHEDULED"
  | "RECEIVED"
  | "REFUND_PROCESSING"
  | "REFUNDED"
  | "CANCELLED";

export interface IReturnItem {
  productId: Types.ObjectId;
  productName: string;
  quantity: number;
  unitPrice: number;
  refundAmountPaise: number;
  reason: string;
}

export interface IReturnRequest extends Document {
  returnNumber: string;
  orderId: Types.ObjectId;
  userId: Types.ObjectId;
  sellerId: Types.ObjectId;
  items: IReturnItem[];
  status: ReturnStatus;
  customerReason: string;
  sellerResponse?: string;
  adminNotes?: string;
  refundAmountPaise: number;
  stripeRefundId?: string;
  requestedAt: Date;
  approvedAt?: Date;
  receivedAt?: Date;
  refundedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const returnItemSchema = new Schema<IReturnItem>(
  {
    productId: {
      type: Schema.Types.ObjectId,
      ref: "Product",
      required: true,
    },
    productName: { type: String, required: true },
    quantity: { type: Number, required: true, min: 1 },
    unitPrice: { type: Number, required: true, min: 0 },
    refundAmountPaise: { type: Number, required: true, min: 0 },
    reason: { type: String, required: true },
  },
  { _id: false }
);

const returnRequestSchema = new Schema<IReturnRequest>(
  {
    returnNumber: {
      type: String,
      required: true,
      unique: true,
    },
    orderId: {
      type: Schema.Types.ObjectId,
      ref: "Order",
      required: true,
    },
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    sellerId: {
      type: Schema.Types.ObjectId,
      ref: "SellerProfile",
      required: true,
    },
    items: {
      type: [returnItemSchema],
      required: true,
      validate: {
        validator: (items: IReturnItem[]) => items.length > 0,
        message: "A return must contain at least one item",
      },
    },
    status: {
      type: String,
      enum: [
        "REQUESTED",
        "APPROVED",
        "REJECTED",
        "PICKUP_SCHEDULED",
        "RECEIVED",
        "REFUND_PROCESSING",
        "REFUNDED",
        "CANCELLED",
      ],
      default: "REQUESTED",
    },
    customerReason: { type: String, required: true },
    sellerResponse: String,
    adminNotes: String,
    refundAmountPaise: { type: Number, required: true, min: 0 },
    stripeRefundId: String,
    requestedAt: { type: Date, default: Date.now },
    approvedAt: Date,
    receivedAt: Date,
    refundedAt: Date,
  },
  { timestamps: true }
);

returnRequestSchema.index({ userId: 1, createdAt: -1 });
returnRequestSchema.index({ sellerId: 1, status: 1, createdAt: -1 });
returnRequestSchema.index({ orderId: 1, createdAt: -1 });
returnRequestSchema.index(
  { stripeRefundId: 1 },
  { unique: true, sparse: true }
);

export default mongoose.model<IReturnRequest>(
  "ReturnRequest",
  returnRequestSchema
);

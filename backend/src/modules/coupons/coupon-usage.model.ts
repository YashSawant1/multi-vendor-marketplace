
import mongoose, { Schema, Types } from "mongoose";

export type CouponUsageStatus = "RESERVED" | "REDEEMED" | "RELEASED";

export interface ICouponUsage extends mongoose.Document {
  couponId: Types.ObjectId;
  userId: Types.ObjectId;
  orderId: Types.ObjectId;
  discountAmount: number;
  status: CouponUsageStatus;
  redeemedAt?: Date;
  releasedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const couponUsageSchema = new Schema<ICouponUsage>(
  {
    couponId: {
      type: Schema.Types.ObjectId,
      ref: "Coupon",
      required: true,
    },
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    orderId: {
      type: Schema.Types.ObjectId,
      ref: "Order",
      required: true,
    },
    discountAmount: { type: Number, required: true, min: 0 },
    status: {
      type: String,
      enum: ["RESERVED", "REDEEMED", "RELEASED"],
      default: "RESERVED",
    },
    redeemedAt: Date,
    releasedAt: Date,
  },
  { timestamps: true }
);

couponUsageSchema.index({ couponId: 1, orderId: 1 }, { unique: true });
couponUsageSchema.index({ couponId: 1, userId: 1, status: 1 });
couponUsageSchema.index({ orderId: 1 });

export default mongoose.model<ICouponUsage>(
  "CouponUsage",
  couponUsageSchema
);

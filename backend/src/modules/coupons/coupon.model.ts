
import mongoose, { Schema, Types } from "mongoose";

export type CouponDiscountType = "PERCENTAGE" | "FIXED";
export type CouponAppliesTo = "ALL" | "PRODUCTS" | "CATEGORIES" | "SELLERS";

export interface ICoupon extends mongoose.Document {
  code: string;
  description?: string;
  discountType: CouponDiscountType;
  discountValue: number;
  maxDiscountAmount?: number;
  minimumOrderAmount: number;
  startsAt: Date;
  endsAt: Date;
  usageLimit?: number;
  usageCount: number;
  perUserLimit: number;
  appliesTo: CouponAppliesTo;
  productIds: Types.ObjectId[];
  categoryIds: Types.ObjectId[];
  sellerIds: Types.ObjectId[];
  isActive: boolean;
  createdBy: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const couponSchema = new Schema<ICoupon>(
  {
    code: {
      type: String,
      required: true,
      uppercase: true,
      trim: true,
      unique: true,
      minlength: 3,
      maxlength: 40,
    },
    description: { type: String, trim: true, maxlength: 300 },
    discountType: {
      type: String,
      enum: ["PERCENTAGE", "FIXED"],
      required: true,
    },
    discountValue: { type: Number, required: true, min: 0.01 },
    maxDiscountAmount: { type: Number, min: 0 },
    minimumOrderAmount: { type: Number, default: 0, min: 0 },
    startsAt: { type: Date, required: true },
    endsAt: { type: Date, required: true },
    usageLimit: { type: Number, min: 1 },
    usageCount: { type: Number, default: 0, min: 0 },
    perUserLimit: { type: Number, default: 1, min: 1 },
    appliesTo: {
      type: String,
      enum: ["ALL", "PRODUCTS", "CATEGORIES", "SELLERS"],
      default: "ALL",
    },
    productIds: [{ type: Schema.Types.ObjectId, ref: "Product" }],
    categoryIds: [{ type: Schema.Types.ObjectId, ref: "Category" }],
    sellerIds: [{ type: Schema.Types.ObjectId, ref: "SellerProfile" }],
    isActive: { type: Boolean, default: true },
    createdBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true }
);

couponSchema.index({ isActive: 1, startsAt: 1, endsAt: 1 });

export default mongoose.model<ICoupon>("Coupon", couponSchema);

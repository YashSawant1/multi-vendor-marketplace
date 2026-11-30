
import { Types } from "mongoose";
import { CouponAppliesTo, CouponDiscountType } from "./coupon.model.js";

export interface CreateCouponInput {
  code: string;
  description?: string;
  discountType: CouponDiscountType;
  discountValue: number;
  maxDiscountAmount?: number;
  minimumOrderAmount?: number;
  startsAt: string;
  endsAt: string;
  usageLimit?: number;
  perUserLimit?: number;
  appliesTo?: CouponAppliesTo;
  productIds?: string[];
  categoryIds?: string[];
  sellerIds?: string[];
}

export interface UpdateCouponInput {
  description?: string;
  discountValue?: number;
  maxDiscountAmount?: number | null;
  minimumOrderAmount?: number;
  startsAt?: string;
  endsAt?: string;
  usageLimit?: number | null;
  perUserLimit?: number;
  appliesTo?: CouponAppliesTo;
  productIds?: string[];
  categoryIds?: string[];
  sellerIds?: string[];
  isActive?: boolean;
}

export interface CouponActor {
  userId: string;
  role: "USER" | "SELLER" | "ADMIN";
}

export interface CouponCartItem {
  productId: Types.ObjectId;
  categoryId: Types.ObjectId;
  sellerId: Types.ObjectId;
  quantity: number;
  unitPrice: number;
}

export interface CouponCalculation {
  couponId: Types.ObjectId;
  code: string;
  subtotal: number;
  discountAmount: number;
  payableAmount: number;
}


import { Types } from "mongoose";
import { CreateCouponInput, UpdateCouponInput } from "./coupon.types.js";

const validDiscountTypes = ["PERCENTAGE", "FIXED"];
const validAppliesTo = ["ALL", "PRODUCTS", "CATEGORIES", "SELLERS"];

function validObjectIds(values?: string[]): boolean {
  return !values || values.every((value) => Types.ObjectId.isValid(value));
}

export function validateCreateCoupon(input: CreateCouponInput): void {
  if (!input.code || !/^[A-Za-z0-9_-]{3,40}$/.test(input.code)) {
    throw new Error("Coupon code must be 3-40 characters (letters, numbers, _ or -).");
  }

  if (!validDiscountTypes.includes(input.discountType)) {
    throw new Error("Invalid coupon discount type.");
  }

  if (!Number.isFinite(input.discountValue) || input.discountValue <= 0) {
    throw new Error("Discount value must be greater than zero.");
  }

  if (
    input.discountType === "PERCENTAGE" &&
    input.discountValue > 100
  ) {
    throw new Error("Percentage discount cannot exceed 100.");
  }

  if (
    input.maxDiscountAmount !== undefined &&
    input.maxDiscountAmount < 0
  ) {
    throw new Error("Maximum discount cannot be negative.");
  }

  if (
    input.minimumOrderAmount !== undefined &&
    input.minimumOrderAmount < 0
  ) {
    throw new Error("Minimum order amount cannot be negative.");
  }

  const startsAt = new Date(input.startsAt);
  const endsAt = new Date(input.endsAt);

  if (
    Number.isNaN(startsAt.getTime()) ||
    Number.isNaN(endsAt.getTime()) ||
    endsAt <= startsAt
  ) {
    throw new Error("Coupon end date must be after its start date.");
  }

  if (input.usageLimit !== undefined && input.usageLimit < 1) {
    throw new Error("Usage limit must be at least 1.");
  }

  if (input.perUserLimit !== undefined && input.perUserLimit < 1) {
    throw new Error("Per-user limit must be at least 1.");
  }

  if (input.appliesTo && !validAppliesTo.includes(input.appliesTo)) {
    throw new Error("Invalid coupon applicability.");
  }

  if (
    !validObjectIds(input.productIds) ||
    !validObjectIds(input.categoryIds) ||
    !validObjectIds(input.sellerIds)
  ) {
    throw new Error("One or more applicability IDs are invalid.");
  }

  const appliesTo = input.appliesTo ?? "ALL";

  if (appliesTo === "PRODUCTS" && !input.productIds?.length) {
    throw new Error("Select at least one eligible product.");
  }

  if (appliesTo === "CATEGORIES" && !input.categoryIds?.length) {
    throw new Error("Select at least one eligible category.");
  }

  if (appliesTo === "SELLERS" && !input.sellerIds?.length) {
    throw new Error("Select at least one eligible seller.");
  }
}

export function validateUpdateCoupon(input: UpdateCouponInput): void {
  if (
    input.discountValue !== undefined &&
    (!Number.isFinite(input.discountValue) || input.discountValue <= 0)
  ) {
    throw new Error("Discount value must be greater than zero.");
  }

  if (
    input.minimumOrderAmount !== undefined &&
    input.minimumOrderAmount < 0
  ) {
    throw new Error("Minimum order amount cannot be negative.");
  }

  if (
    input.usageLimit !== undefined &&
    input.usageLimit !== null &&
    input.usageLimit < 1
  ) {
    throw new Error("Usage limit must be at least 1.");
  }

  if (input.perUserLimit !== undefined && input.perUserLimit < 1) {
    throw new Error("Per-user limit must be at least 1.");
  }

  if (input.discountValue !== undefined && !Number.isFinite(input.discountValue)) {
    throw new Error("Invalid discount value.");
  }

  if (
    input.appliesTo &&
    !validAppliesTo.includes(input.appliesTo)
  ) {
    throw new Error("Invalid coupon applicability.");
  }

  if (
    !validObjectIds(input.productIds) ||
    !validObjectIds(input.categoryIds) ||
    !validObjectIds(input.sellerIds)
  ) {
    throw new Error("One or more applicability IDs are invalid.");
  }

  if (input.startsAt && Number.isNaN(new Date(input.startsAt).getTime())) {
    throw new Error("Invalid coupon start date.");
  }

  if (input.endsAt && Number.isNaN(new Date(input.endsAt).getTime())) {
    throw new Error("Invalid coupon end date.");
  }
}

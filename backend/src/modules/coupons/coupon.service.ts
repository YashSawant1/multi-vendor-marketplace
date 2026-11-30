
import mongoose, { Types } from "mongoose";
import Coupon from "./coupon.model.js";
import CouponUsage from "./coupon-usage.model.js";
import Cart from "../cart/cart.model.js";
import {
  CouponCalculation,
  CouponCartItem,
  CreateCouponInput,
  UpdateCouponInput,
} from "./coupon.types.js";
import {
  validateCreateCoupon,
  validateUpdateCoupon,
} from "./coupon.validation.js";

function toObjectIds(values: string[] = []): Types.ObjectId[] {
  return values.map((value) => new Types.ObjectId(value));
}

function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

function isEligibleItem(
  item: CouponCartItem,
  coupon: {
    appliesTo: string;
    productIds: Types.ObjectId[];
    categoryIds: Types.ObjectId[];
    sellerIds: Types.ObjectId[];
  }
): boolean {
  if (coupon.appliesTo === "ALL") return true;

  if (coupon.appliesTo === "PRODUCTS") {
    return coupon.productIds.some((id) => id.equals(item.productId));
  }

  if (coupon.appliesTo === "CATEGORIES") {
    return coupon.categoryIds.some((id) => id.equals(item.categoryId));
  }

  if (coupon.appliesTo === "SELLERS") {
    return coupon.sellerIds.some((id) => id.equals(item.sellerId));
  }

  return false;
}

function calculateDiscount(
  coupon: {
    discountType: string;
    discountValue: number;
    maxDiscountAmount?: number;
    minimumOrderAmount: number;
    appliesTo: string;
    productIds: Types.ObjectId[];
    categoryIds: Types.ObjectId[];
    sellerIds: Types.ObjectId[];
  },
  items: CouponCartItem[]
): CouponCalculation {
  const subtotal = roundMoney(
    items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0)
  );

  const eligibleItems = items.filter((item) => isEligibleItem(item, coupon));

  const eligibleSubtotal = roundMoney(
    eligibleItems.reduce(
      (sum, item) => sum + item.unitPrice * item.quantity,
      0
    )
  );

  if (eligibleSubtotal < coupon.minimumOrderAmount) {
    throw new Error(
      `Eligible order amount must be at least ₹${coupon.minimumOrderAmount}.`
    );
  }

  if (eligibleSubtotal <= 0) {
    throw new Error("This coupon is not applicable to the cart.");
  }

  let discountAmount =
    coupon.discountType === "PERCENTAGE"
      ? (eligibleSubtotal * coupon.discountValue) / 100
      : coupon.discountValue;

  if (coupon.maxDiscountAmount !== undefined) {
    discountAmount = Math.min(discountAmount, coupon.maxDiscountAmount);
  }

  discountAmount = roundMoney(Math.min(discountAmount, eligibleSubtotal));

  return {
    couponId: new Types.ObjectId(),
    code: "",
    subtotal,
    discountAmount,
    payableAmount: roundMoney(subtotal - discountAmount),
  };
}

async function getCouponItemsFromCart(userId: string): Promise<CouponCartItem[]> {
  const cart = await Cart.findOne({ userId }).populate("items.productId");

  if (!cart || cart.items.length === 0) {
    throw new Error("Your cart is empty.");
  }

  return cart.items.map((cartItem) => {
    const product = cartItem.productId as unknown as {
      _id: Types.ObjectId;
      categoryId: Types.ObjectId;
      sellerId: Types.ObjectId;
      sellingPrice: number;
      isActive: boolean;
      approvalStatus: string;
    };

    if (
      !product ||
      !product._id ||
      !product.isActive ||
      product.approvalStatus !== "APPROVED"
    ) {
      throw new Error("Your cart contains a product that is not available.");
    }

    return {
      productId: product._id,
      categoryId: product.categoryId,
      sellerId: product.sellerId,
      quantity: cartItem.quantity,
      unitPrice: product.sellingPrice,
    };
  });
}

async function findValidCoupon(code: string) {
  const normalizedCode = code.trim().toUpperCase();

  const coupon = await Coupon.findOne({
    code: normalizedCode,
    isActive: true,
  });

  if (!coupon) throw new Error("Invalid or inactive coupon code.");

  const now = new Date();

  if (now < coupon.startsAt) {
    throw new Error("This coupon is not active yet.");
  }

  if (now > coupon.endsAt) {
    throw new Error("This coupon has expired.");
  }

  if (
    coupon.usageLimit !== undefined &&
    coupon.usageCount >= coupon.usageLimit
  ) {
    throw new Error("This coupon has reached its usage limit.");
  }

  return coupon;
}

export async function previewCoupon(userId: string, code: string) {
  const coupon = await findValidCoupon(code);
  const items = await getCouponItemsFromCart(userId);

  const previousUsageCount = await CouponUsage.countDocuments({
    couponId: coupon._id,
    userId,
    status: { $in: ["RESERVED", "REDEEMED"] },
  });

  if (previousUsageCount >= coupon.perUserLimit) {
    throw new Error("You have already used this coupon the maximum number of times.");
  }

  const calculation = calculateDiscount(coupon, items);
  calculation.couponId = coupon._id;
  calculation.code = coupon.code;

  return {
    code: coupon.code,
    discountType: coupon.discountType,
    discountValue: coupon.discountValue,
    subtotal: calculation.subtotal,
    discountAmount: calculation.discountAmount,
    payableAmount: calculation.payableAmount,
  };
}

export async function createCoupon(
  input: CreateCouponInput,
  adminUserId: string
) {
  validateCreateCoupon(input);

  const startsAt = new Date(input.startsAt);
  const endsAt = new Date(input.endsAt);

  if (input.discountType === "PERCENTAGE" && input.discountValue > 100) {
    throw new Error("Percentage discount cannot exceed 100.");
  }

  const appliesTo = input.appliesTo ?? "ALL";

  return Coupon.create({
    code: input.code.trim().toUpperCase(),
    description: input.description,
    discountType: input.discountType,
    discountValue: input.discountValue,
    maxDiscountAmount: input.maxDiscountAmount,
    minimumOrderAmount: input.minimumOrderAmount ?? 0,
    startsAt,
    endsAt,
    usageLimit: input.usageLimit,
    perUserLimit: input.perUserLimit ?? 1,
    appliesTo,
    productIds: toObjectIds(input.productIds),
    categoryIds: toObjectIds(input.categoryIds),
    sellerIds: toObjectIds(input.sellerIds),
    createdBy: new Types.ObjectId(adminUserId),
  });
}

export async function updateCoupon(
  couponId: string,
  input: UpdateCouponInput
) {
  validateUpdateCoupon(input);

  const coupon = await Coupon.findById(couponId);
  if (!coupon) throw new Error("Coupon not found.");

  const updatedStartsAt = input.startsAt
    ? new Date(input.startsAt)
    : coupon.startsAt;

  const updatedEndsAt = input.endsAt
    ? new Date(input.endsAt)
    : coupon.endsAt;

  if (updatedEndsAt <= updatedStartsAt) {
    throw new Error("Coupon end date must be after its start date.");
  }

  const discountType = coupon.discountType;

  if (
    discountType === "PERCENTAGE" &&
    input.discountValue !== undefined &&
    input.discountValue > 100
  ) {
    throw new Error("Percentage discount cannot exceed 100.");
  }

  if (
    input.usageLimit !== undefined &&
    input.usageLimit !== null &&
    input.usageLimit < coupon.usageCount
  ) {
    throw new Error("Usage limit cannot be lower than the number already used.");
  }

  if (input.appliesTo === "PRODUCTS" && !input.productIds?.length && !coupon.productIds.length) {
    throw new Error("Select at least one eligible product.");
  }

  if (input.appliesTo === "CATEGORIES" && !input.categoryIds?.length && !coupon.categoryIds.length) {
    throw new Error("Select at least one eligible category.");
  }

  if (input.appliesTo === "SELLERS" && !input.sellerIds?.length && !coupon.sellerIds.length) {
    throw new Error("Select at least one eligible seller.");
  }

  const update: Record<string, unknown> = { ...input };

  if (input.startsAt) update.startsAt = updatedStartsAt;
  if (input.endsAt) update.endsAt = updatedEndsAt;
  if (input.productIds) update.productIds = toObjectIds(input.productIds);
  if (input.categoryIds) update.categoryIds = toObjectIds(input.categoryIds);
  if (input.sellerIds) update.sellerIds = toObjectIds(input.sellerIds);

  if (input.maxDiscountAmount === null) update.maxDiscountAmount = undefined;
  if (input.usageLimit === null) update.usageLimit = undefined;

  return Coupon.findByIdAndUpdate(
    couponId,
    { $set: update },
    { new: true, runValidators: true }
  );
}

export async function listCoupons(page = 1, limit = 20) {
  const safePage = Math.max(1, Math.floor(page));
  const safeLimit = Math.min(100, Math.max(1, Math.floor(limit)));

  const [coupons, total] = await Promise.all([
    Coupon.find()
      .sort({ createdAt: -1 })
      .skip((safePage - 1) * safeLimit)
      .limit(safeLimit)
      .lean(),
    Coupon.countDocuments(),
  ]);

  return {
    coupons,
    pagination: {
      page: safePage,
      limit: safeLimit,
      total,
      pages: Math.ceil(total / safeLimit),
    },
  };
}

export async function getCouponById(couponId: string) {
  const coupon = await Coupon.findById(couponId).lean();
  if (!coupon) throw new Error("Coupon not found.");
  return coupon;
}

export async function deactivateCoupon(couponId: string) {
  const coupon = await Coupon.findByIdAndUpdate(
    couponId,
    { $set: { isActive: false } },
    { new: true }
  );

  if (!coupon) throw new Error("Coupon not found.");
  return coupon;
}

/**
 * Call this from createOrder after the order document has been created.
 * The coupon is reserved against that order to prevent over-redemption.
 */
export async function reserveCouponForOrder(input: {
  code: string;
  userId: string;
  orderId: string;
  items: CouponCartItem[];
}) {
  const session = await mongoose.startSession();

  try {
    let result: {
      couponId: Types.ObjectId;
      discountAmount: number;
      code: string;
    } | null = null;

    await session.withTransaction(async () => {
      const coupon = await Coupon.findOne({
        code: input.code.trim().toUpperCase(),
        isActive: true,
        startsAt: { $lte: new Date() },
        endsAt: { $gte: new Date() },
      }).session(session);

      if (!coupon) throw new Error("Coupon is invalid or expired.");

      const previousUsageCount = await CouponUsage.countDocuments({
        couponId: coupon._id,
        userId: input.userId,
        status: { $in: ["RESERVED", "REDEEMED"] },
      }).session(session);

      if (previousUsageCount >= coupon.perUserLimit) {
        throw new Error("You have reached this coupon's usage limit.");
      }

      const calculation = calculateDiscount(coupon, input.items);

      const usageFilter: Record<string, unknown> = {
        _id: coupon._id,
        isActive: true,
      };

      if (coupon.usageLimit !== undefined) {
        usageFilter.$expr = { $lt: ["$usageCount", coupon.usageLimit] };
      }

      const updatedCoupon = await Coupon.findOneAndUpdate(
        usageFilter,
        { $inc: { usageCount: 1 } },
        { new: true, session }
      );

      if (!updatedCoupon) {
        throw new Error("This coupon has reached its usage limit.");
      }

      await CouponUsage.create(
        [
          {
            couponId: coupon._id,
            userId: new Types.ObjectId(input.userId),
            orderId: new Types.ObjectId(input.orderId),
            discountAmount: calculation.discountAmount,
            status: "RESERVED",
          },
        ],
        { session }
      );

      result = {
        couponId: coupon._id,
        discountAmount: calculation.discountAmount,
        code: coupon.code,
      };
    });

    if (!result) throw new Error("Coupon reservation failed.");
    return result;
  } finally {
    await session.endSession();
  }
}

export async function confirmCouponUsage(orderId: string) {
  const usage = await CouponUsage.findOneAndUpdate(
    { orderId, status: "RESERVED" },
    { $set: { status: "REDEEMED", redeemedAt: new Date() } },
    { new: true }
  );

  return usage;
}

export async function releaseCouponUsage(orderId: string) {
  const session = await mongoose.startSession();

  try {
    let released = false;

    await session.withTransaction(async () => {
      const usage = await CouponUsage.findOneAndUpdate(
        { orderId, status: "RESERVED" },
        { $set: { status: "RELEASED", releasedAt: new Date() } },
        { new: true, session }
      );

      if (!usage) return;

      await Coupon.updateOne(
        { _id: usage.couponId, usageCount: { $gt: 0 } },
        { $inc: { usageCount: -1 } },
        { session }
      );

      released = true;
    });

    return released;
  } finally {
    await session.endSession();
  }
}

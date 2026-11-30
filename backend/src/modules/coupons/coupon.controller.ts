
import { Request, Response } from "express";
import {
  createCoupon,
  deactivateCoupon,
  getCouponById,
  listCoupons,
  previewCoupon,
  updateCoupon,
} from "./coupon.service.js";
import {
  CreateCouponInput,
  CouponActor,
  UpdateCouponInput,
} from "./coupon.types.js";

interface RequestUser {
  userId?: string;
  _id?: string;
  id?: string;
  role?: "USER" | "SELLER" | "ADMIN";
}

function getActor(req: Request): CouponActor {
  const user = (req as Request & { user?: RequestUser }).user;

  if (!user) {
    throw new Error("Authenticated user context is missing.");
  }

  const userId = user.userId ?? user._id ?? user.id;

  if (!userId || !user.role) {
    throw new Error("Authenticated user context is missing.");
  }

  return {
    userId: String(userId),
    role: user.role,
  };
}

function requireAdmin(actor: CouponActor) {
  if (actor.role !== "ADMIN") {
    throw new Error("Only administrators can perform this action.");
  }
}

function getErrorStatus(message: string): number {
  if (message.includes("not found")) return 404;
  if (
    message.includes("Only administrators") ||
    message.includes("Authenticated")
  ) {
    return 403;
  }
  return 400;
}

export async function previewCouponController(
  req: Request,
  res: Response
) {
  try {
    const actor = getActor(req);
    const code = String(req.body?.code ?? "");

    const result = await previewCoupon(actor.userId, code);

    return res.status(200).json({
      success: true,
      message: "Coupon applied successfully.",
      data: result,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unable to validate coupon.";

    return res.status(getErrorStatus(message)).json({
      success: false,
      message,
    });
  }
}

export async function createCouponController(
  req: Request,
  res: Response
) {
  try {
    const actor = getActor(req);
    requireAdmin(actor);

    const coupon = await createCoupon(
      req.body as CreateCouponInput,
      actor.userId
    );

    return res.status(201).json({
      success: true,
      message: "Coupon created successfully.",
      data: coupon,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unable to create coupon.";

    return res.status(getErrorStatus(message)).json({
      success: false,
      message,
    });
  }
}

export async function listCouponsController(
  req: Request,
  res: Response
) {
  try {
    const actor = getActor(req);
    requireAdmin(actor);

    const page = Number(req.query.page ?? 1);
    const limit = Number(req.query.limit ?? 20);

    if (!Number.isInteger(page) || page < 1) {
      throw new Error("Page must be a positive integer.");
    }

    if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
      throw new Error("Limit must be between 1 and 100.");
    }

    const result = await listCoupons(page, limit);

    return res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unable to list coupons.";

    return res.status(getErrorStatus(message)).json({
      success: false,
      message,
    });
  }
}

export async function getCouponController(
  req: Request,
  res: Response
) {
  try {
    const actor = getActor(req);
    requireAdmin(actor);

    const coupon = await getCouponById(String(req.params.couponId));

    return res.status(200).json({
      success: true,
      data: coupon,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unable to get coupon.";

    return res.status(getErrorStatus(message)).json({
      success: false,
      message,
    });
  }
}

export async function updateCouponController(
  req: Request,
  res: Response
) {
  try {
    const actor = getActor(req);
    requireAdmin(actor);

    const coupon = await updateCoupon(
      String(req.params.couponId),
      req.body as UpdateCouponInput
    );

    return res.status(200).json({
      success: true,
      message: "Coupon updated successfully.",
      data: coupon,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unable to update coupon.";

    return res.status(getErrorStatus(message)).json({
      success: false,
      message,
    });
  }
}

export async function deactivateCouponController(
  req: Request,
  res: Response
) {
  try {
    const actor = getActor(req);
    requireAdmin(actor);

    const coupon = await deactivateCoupon(String(req.params.couponId));

    return res.status(200).json({
      success: true,
      message: "Coupon deactivated successfully.",
      data: coupon,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unable to deactivate coupon.";

    return res.status(getErrorStatus(message)).json({
      success: false,
      message,
    });
  }
}

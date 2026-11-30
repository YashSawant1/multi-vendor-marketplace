
import { Router } from "express";

import {
  createCouponController,
  deactivateCouponController,
  getCouponController,
  listCouponsController,
  previewCouponController,
  updateCouponController,
} from "./coupon.controller.js";

import {
  authenticate,
  authorize,
} from "../auth/auth.middleware.js";

const router = Router();

// Customer: preview coupon against the server-side cart.
router.post(
  "/preview",
  authenticate,
  authorize("USER"),
  previewCouponController
);

// Admin-only coupon management.
router.use(authenticate);
router.use(authorize("ADMIN"));

router.post("/", createCouponController);
router.get("/", listCouponsController);
router.get("/:couponId", getCouponController);
router.patch("/:couponId", updateCouponController);
router.patch("/:couponId/deactivate", deactivateCouponController);

export default router;


import express, { Router } from "express";

import {
  createCheckoutController,
  paymentStatusController,
  stripeWebhookController,
} from "./payment.controller.js";

import {
  authenticate,
  authorize,
} from "../auth/auth.middleware.js";

const router = Router();

// Public Stripe webhook.
// Raw body is required for Stripe signature verification.
router.post(
  "/webhook",
  express.raw({ type: "application/json" }),
  stripeWebhookController
);

// Parse JSON for authenticated payment endpoints.
router.use(express.json());

router.post(
  "/create-checkout",
  authenticate,
  authorize("USER", "SELLER"),
  createCheckoutController
);

router.get(
  "/:orderId/status",
  authenticate,
  authorize("USER", "SELLER"),
  paymentStatusController
);

export default router;

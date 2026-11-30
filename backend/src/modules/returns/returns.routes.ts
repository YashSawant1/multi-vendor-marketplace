
import { Router } from "express";

import {
  createReturnController,
  reviewReturnController,
  updateReturnReceiptController,
  processReturnRefundController,
  cancelReturnController,
  customerReturnsController,
  sellerReturnsController,
} from "./returns.controller.js";

import {
  authenticate,
  authorize,
} from "../auth/auth.middleware.js";

const router = Router();

// All return operations require authentication.
router.use(authenticate);

// Customer operations
router.post(
  "/",
  authorize("USER"),
  createReturnController
);

router.get(
  "/customer",
  authorize("USER"),
  customerReturnsController
);

router.patch(
  "/:returnId/cancel",
  authorize("USER"),
  cancelReturnController
);

// Seller and admin operations
router.get(
  "/seller",
  authorize("SELLER", "ADMIN"),
  sellerReturnsController
);

router.patch(
  "/:returnId/review",
  authorize("SELLER", "ADMIN"),
  reviewReturnController
);

router.patch(
  "/:returnId/receipt",
  authorize("SELLER", "ADMIN"),
  updateReturnReceiptController
);

// Admin-only refund processing
router.post(
  "/:returnId/refund",
  authorize("ADMIN"),
  processReturnRefundController
);

export default router;


import { Router } from "express";

import {
  adminReviewsController,
  createReviewController,
  customerReviewsController,
  deleteReviewController,
  moderateReviewController,
  productReviewsController,
  updateReviewController,
} from "./reviews.controller.js";

import {
  authenticate,
  authorize,
} from "../auth/auth.middleware.js";

const router = Router();

// Public product reviews
router.get("/product/:productId", productReviewsController);

// Customer review management
router.post(
  "/",
  authenticate,
  authorize("USER"),
  createReviewController
);

router.get(
  "/customer",
  authenticate,
  authorize("USER"),
  customerReviewsController
);

router.patch(
  "/:reviewId",
  authenticate,
  authorize("USER"),
  updateReviewController
);

router.delete(
  "/:reviewId",
  authenticate,
  authorize("USER"),
  deleteReviewController
);

// Admin review moderation
router.get(
  "/admin",
  authenticate,
  authorize("ADMIN"),
  adminReviewsController
);

router.patch(
  "/:reviewId/moderate",
  authenticate,
  authorize("ADMIN"),
  moderateReviewController
);

export default router;

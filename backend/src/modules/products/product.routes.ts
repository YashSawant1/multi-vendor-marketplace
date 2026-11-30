import { Router } from "express";

import {
  createProductController,
  updateProductController,
  submitProductController,
  sellerProductsController,
  sellerProductByIdController,
  publicProductBySlugController,
  pendingProductsController,
  moderateProductController,
} from "./product.controller.js";

import { authenticate, authorize } from "../auth/auth.middleware.js";

const router = Router();

// Seller product management routes must precede the public /:slug route.
router.post("/seller", authenticate, authorize("SELLER"), createProductController);
router.get("/seller", authenticate, authorize("SELLER"), sellerProductsController);
router.get("/seller/:productId", authenticate, authorize("SELLER"), sellerProductByIdController);
router.patch("/seller/:productId", authenticate, authorize("SELLER"), updateProductController);
router.post("/seller/:productId/submit", authenticate, authorize("SELLER"), submitProductController);

// Admin product moderation.
router.get("/admin/pending", authenticate, authorize("ADMIN"), pendingProductsController);
router.patch("/admin/:productId/moderate", authenticate, authorize("ADMIN"), moderateProductController);

// Public product detail must be last so /seller and /admin are not treated as slugs.
router.get("/:slug", publicProductBySlugController);

export default router;

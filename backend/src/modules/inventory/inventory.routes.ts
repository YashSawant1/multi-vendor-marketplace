
import { Router } from "express";

import {
  authenticate,
  authorize,
} from "../auth/auth.middleware.js";

import {
  getAdminInventoryController,
  getProductInventoryController,
  getSellerInventoryController,
  setProductStockController,
  updateLowStockThresholdController,
} from "./inventory.controller.js";

const router = Router();

router.use(authenticate);

// Seller inventory management
router.get(
  "/seller",
  authorize("SELLER"),
  getSellerInventoryController
);

router.patch(
  "/stock",
  authorize("SELLER", "ADMIN"),
  setProductStockController
);

router.patch(
  "/threshold",
  authorize("SELLER", "ADMIN"),
  updateLowStockThresholdController
);

router.get(
  "/product/:productId",
  authorize("SELLER", "ADMIN"),
  getProductInventoryController
);

// Admin inventory monitoring
router.get(
  "/admin",
  authorize("ADMIN"),
  getAdminInventoryController
);

export default router;

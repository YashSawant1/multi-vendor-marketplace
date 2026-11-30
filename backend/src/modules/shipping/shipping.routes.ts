
import { Router } from "express";

import {
  createShipmentController,
  updateShipmentController,
  customerShipmentsController,
  sellerShipmentsController,
} from "./shipping.controller.js";

import {
  authenticate,
  authorize,
} from "../auth/auth.middleware.js";

const router = Router();

// All shipping endpoints require authentication.
router.use(authenticate);

// Create shipment: seller or admin.
router.post(
  "/",
  authorize("SELLER", "ADMIN"),
  createShipmentController
);

// Update shipment: seller or admin.
// Service must enforce seller ownership.
router.patch(
  "/:shipmentId",
  authorize("SELLER", "ADMIN"),
  updateShipmentController
);

// Customer shipment tracking.
router.get(
  "/customer",
  authorize("USER"),
  customerShipmentsController
);

// Seller shipment management.
router.get(
  "/seller",
  authorize("SELLER", "ADMIN"),
  sellerShipmentsController
);

export default router;

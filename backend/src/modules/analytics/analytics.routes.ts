
import { Router } from "express";

import {
  adminDashboardController,
  sellerDashboardController,
  sellerSalesReportController,
} from "./analytics.controller.js";

import {
  authenticate,
  authorize,
} from "../auth/auth.middleware.js";

const router = Router();

// All analytics endpoints require authentication.
router.use(authenticate);

// Seller analytics
router.get(
  "/seller/dashboard",
  authorize("SELLER"),
  sellerDashboardController
);

router.get(
  "/seller/sales-report",
  authorize("SELLER"),
  sellerSalesReportController
);

// Admin analytics
router.get(
  "/admin/dashboard",
  authorize("ADMIN"),
  adminDashboardController
);

export default router;

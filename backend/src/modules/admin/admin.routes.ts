
import { Router } from "express";

import {
  adminGetUserController,
  adminListAuditLogsController,
  adminListSellersController,
  adminListUsersController,
  adminReviewSellerController,
  adminUpdateSellerStatusController,
  adminUpdateUserStatusController,
} from "./admin.controller.js";

import {
  authenticate,
  authorize,
} from "../auth/auth.middleware.js";

const router = Router();

// All admin routes require authentication and ADMIN role.
router.use(authenticate);
router.use(authorize("ADMIN"));

// User administration
router.get("/users", adminListUsersController);
router.get("/users/:userId", adminGetUserController);
router.patch("/users/:userId/status", adminUpdateUserStatusController);

// Seller administration
router.get("/sellers", adminListSellersController);
router.patch("/sellers/:sellerId/review", adminReviewSellerController);
router.patch("/sellers/:sellerId/status", adminUpdateSellerStatusController);

// Audit trail
router.get("/audit-logs", adminListAuditLogsController);

export default router;

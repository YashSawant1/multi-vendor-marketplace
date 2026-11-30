
import { Router } from "express";

import {
  createSellerApplicationController,
  mySellerApplicationController,
  updateSellerApplicationController,
  approvedSellerProfileController,
} from "./seller.controller.js";

import {
  authenticate,
  authorize,
} from "../auth/auth.middleware.js";

const router = Router();

// All seller profile endpoints require authentication.
router.use(authenticate);

// Apply to become a seller.
router.post(
  "/apply",
  authorize("USER"),
  createSellerApplicationController
);

// View application and approval status.
router.get(
  "/application",
  mySellerApplicationController
);

// Update pending or rejected application.
router.patch(
  "/application",
  authorize("USER"),
  updateSellerApplicationController
);

// View approved seller profile.
router.get(
  "/me",
  authorize("SELLER"),
  approvedSellerProfileController
);

export default router;

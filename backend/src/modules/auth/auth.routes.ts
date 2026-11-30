
import { Router } from "express";

import {
  currentUserController,
  loginController,
  logoutController,
  refreshController,
  registerController,
} from "./auth.controller.js";

import { authenticate } from "./auth.middleware.js";

const router = Router();

// Public authentication endpoints
router.post("/register", registerController);
router.post("/login", loginController);
router.post("/refresh", refreshController);

// Protected authentication endpoints
router.post("/logout", authenticate, logoutController);
router.get("/me", authenticate, currentUserController);

export default router;

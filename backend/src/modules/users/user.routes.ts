
import { Router } from "express";

import { authenticate } from "../auth/auth.middleware.js";

import {
  changeMyPasswordController,
  deactivateMyAccountController,
  getMyProfileController,
  updateMyProfileController,
} from "./user.controller.js";

const router = Router();

router.use(authenticate);

router.get("/me", getMyProfileController);

router.patch("/me", updateMyProfileController);

router.patch("/me/password", changeMyPasswordController);

router.delete("/me", deactivateMyAccountController);

export default router;


import { Router } from "express";

import {
  getCartController,
  addCartItemController,
  updateCartItemController,
  removeCartItemController,
  clearCartController,
} from "./cart.controller.js";

import {
  authenticate,
  authorize,
} from "../auth/auth.middleware.js";

const router = Router();

router.use(authenticate);
router.use(authorize("USER", "SELLER"));

router.get("/", getCartController);

router.post("/items", addCartItemController);

router.patch(
  "/items/:productId",
  updateCartItemController
);

router.delete(
  "/items/:productId",
  removeCartItemController
);

router.delete("/", clearCartController);

export default router;

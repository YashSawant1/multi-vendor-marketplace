
import { Router } from "express";

import {
  getWishlistController,
  addWishlistItemController,
  removeWishlistItemController,
  clearWishlistController,
} from "./wishlist.controller.js";

import {
  authenticate,
  authorize,
} from "../auth/auth.middleware.js";

const router = Router();

router.use(authenticate);
router.use(authorize("USER", "SELLER"));

router.get("/", getWishlistController);

router.post("/items", addWishlistItemController);

router.delete(
  "/items/:productId",
  removeWishlistItemController
);

router.delete("/", clearWishlistController);

export default router;


import { Router } from "express";

import {
  createOrderController,
  getCustomerOrdersController,
  getCustomerOrderByIdController,
  cancelCustomerOrderController,
} from "./order.controller.js";

import {
  authenticate,
  authorize,
} from "../auth/auth.middleware.js";

const router = Router();

// Customer order operations
router.use(authenticate);
router.use(authorize("USER", "SELLER"));

router.post("/", createOrderController);
router.get("/", getCustomerOrdersController);

router.patch(
  "/:orderId/cancel",
  cancelCustomerOrderController
);

router.get("/:orderId", getCustomerOrderByIdController);

export default router;

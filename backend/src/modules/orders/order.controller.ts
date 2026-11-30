
import type { Request, Response } from "express";
import { Types } from "mongoose";

import {
  createOrder,
  getCustomerOrders,
  getCustomerOrderById,
  cancelCustomerOrder,
} from "./order.service.js";

import type { CreateOrderInput } from "./order.types.js";

function getUserId(req: Request): Types.ObjectId | null {
  const id = req.user?.userId;

  if (!id || !Types.ObjectId.isValid(id)) {
    return null;
  }

  return new Types.ObjectId(id);
}

export const createOrderController = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const userId = getUserId(req);

    if (!userId) {
      res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
      return;
    }

    const order = await createOrder(
      userId,
      req.body as CreateOrderInput
    );

    res.status(201).json({
      success: true,
      message: "Order created successfully.",
      data: order,
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "Unable to create order.",
    });
  }
};

export const getCustomerOrdersController = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const userId = getUserId(req);

    if (!userId) {
      res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
      return;
    }

    const orders = await getCustomerOrders(userId);

    res.status(200).json({
      success: true,
      count: orders.length,
      data: orders,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "Unable to retrieve orders.",
    });
  }
};

export const getCustomerOrderByIdController = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const userId = getUserId(req);

    if (!userId) {
      res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
      return;
    }

    const order = await getCustomerOrderById(
      userId,
      String(req.params.orderId)
    );

    res.status(200).json({
      success: true,
      data: order,
    });
  } catch (error) {
    res.status(404).json({
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "Order not found.",
    });
  }
};

export const cancelCustomerOrderController = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const userId = getUserId(req);

    if (!userId) {
      res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
      return;
    }

    const order = await cancelCustomerOrder(
      userId,
      String(req.params.orderId)
    );

    res.status(200).json({
      success: true,
      message: "Order cancelled successfully.",
      data: order,
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "Unable to cancel order.",
    });
  }
};

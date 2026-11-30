
import type { Request, Response } from "express";

import {
  getAdminInventory,
  getProductInventory,
  getSellerInventory,
  setProductStock,
  updateLowStockThreshold,
} from "./inventory.service.js";

import {
  validateInventoryListQuery,
  validateInventoryThreshold,
  validateStockAdjustment,
} from "./inventory.validation.js";

import type { InventoryActor } from "./inventory.types.js";

function getActor(req: Request): InventoryActor {
  if (!req.user) {
    throw new Error("Authentication required");
  }

  return {
    userId: req.user.userId,
    role: req.user.role,
    sellerId: req.user.sellerId,
  };
}

function handleError(res: Response, error: unknown) {
  const message =
    error instanceof Error ? error.message : "Something went wrong";

  const status =
    message === "Authentication required" ? 401 :
    message.includes("not found") ? 404 :
    message.includes("not allowed") ||
    message.includes("required") ? 403 :
    message.includes("reserved") ||
    message.includes("synchronization failed") ? 409 :
    message.includes("Invalid") ||
    message.includes("must be") ? 400 : 500;

  return res.status(status).json({
    success: false,
    message: status === 500
      ? "Internal server error"
      : message,
  });
}

export async function setProductStockController(
  req: Request,
  res: Response
) {
  try {
    const input = validateStockAdjustment(req.body);
    const result = await setProductStock(input, getActor(req));

    return res.status(200).json({
      success: true,
      message: "Stock updated successfully",
      data: result,
    });
  } catch (error) {
    return handleError(res, error);
  }
}

export async function updateLowStockThresholdController(
  req: Request,
  res: Response
) {
  try {
    const input = validateInventoryThreshold(req.body);
    const result = await updateLowStockThreshold(input, getActor(req));

    return res.status(200).json({
      success: true,
      message: "Low-stock threshold updated successfully",
      data: result,
    });
  } catch (error) {
    return handleError(res, error);
  }
}

export async function getSellerInventoryController(
  req: Request,
  res: Response
) {
  try {
    const query = validateInventoryListQuery(
      req.query as Record<string, unknown>
    );

    const result = await getSellerInventory(getActor(req), query);

    return res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    return handleError(res, error);
  }
}

export async function getAdminInventoryController(
  req: Request,
  res: Response
) {
  try {
    const query = validateInventoryListQuery(
      req.query as Record<string, unknown>
    );

    const result = await getAdminInventory(getActor(req), query);

    return res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    return handleError(res, error);
  }
}

export async function getProductInventoryController(
  req: Request,
  res: Response
) {
  try {
    const productId = req.params.productId as string;

    const result = await getProductInventory(
      productId,
      getActor(req)
    );

    return res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    return handleError(res, error);
  }
}

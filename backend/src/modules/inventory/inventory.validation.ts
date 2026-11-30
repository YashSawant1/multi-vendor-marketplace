
import mongoose from "mongoose";

import type {
  AdjustInventoryInput,
  InventoryListQuery,
  UpdateInventoryThresholdInput,
} from "./inventory.types.js";

function validateProductId(productId: unknown): string {
  if (
    typeof productId !== "string" ||
    !mongoose.Types.ObjectId.isValid(productId)
  ) {
    throw new Error("Valid productId is required");
  }

  return productId;
}

export function validateStockAdjustment(
  input: unknown
): AdjustInventoryInput {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    throw new Error("Invalid stock adjustment");
  }

  const data = input as Record<string, unknown>;

  const productId = validateProductId(data.productId);

  if (
    typeof data.quantity !== "number" ||
    !Number.isSafeInteger(data.quantity) ||
    data.quantity < 0
  ) {
    throw new Error("Quantity must be a non-negative whole number");
  }

  return {
    productId,
    quantity: data.quantity,
  };
}

export function validateInventoryThreshold(
  input: unknown
): UpdateInventoryThresholdInput {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    throw new Error("Invalid inventory threshold");
  }

  const data = input as Record<string, unknown>;

  const productId = validateProductId(data.productId);

  if (
    typeof data.lowStockThreshold !== "number" ||
    !Number.isSafeInteger(data.lowStockThreshold) ||
    data.lowStockThreshold < 0
  ) {
    throw new Error("Threshold must be a non-negative whole number");
  }

  return {
    productId,
    lowStockThreshold: data.lowStockThreshold,
  };
}

export function validateInventoryListQuery(
  query: Record<string, unknown>
): InventoryListQuery {
  const page = Number(query.page ?? 1);
  const limit = Number(query.limit ?? 20);

  if (
    !Number.isSafeInteger(page) ||
    page < 1 ||
    !Number.isSafeInteger(limit) ||
    limit < 1 ||
    limit > 100
  ) {
    throw new Error("Invalid pagination values");
  }

  let lowStockOnly = false;

  if (
    query.lowStockOnly === "true" ||
    query.lowStockOnly === true
  ) {
    lowStockOnly = true;
  } else if (
    query.lowStockOnly !== undefined &&
    query.lowStockOnly !== "false" &&
    query.lowStockOnly !== false
  ) {
    throw new Error("lowStockOnly must be true or false");
  }

  return {
    page,
    limit,
    lowStockOnly,
  };
}

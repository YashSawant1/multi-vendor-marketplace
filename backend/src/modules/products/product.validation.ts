
import mongoose from "mongoose";

import type {
  CreateProductInput,
  UpdateProductInput,
  ModerateProductInput,
} from "./product.types.js";

function isObjectId(value: unknown): value is string {
  return (
    typeof value === "string" &&
    mongoose.Types.ObjectId.isValid(value)
  );
}

function isValidPrice(value: unknown): value is number {
  return (
    typeof value === "number" &&
    Number.isFinite(value) &&
    value >= 0
  );
}

export function validateCreateProduct(
  input: unknown
): asserts input is CreateProductInput {
  if (!input || typeof input !== "object") {
    throw new Error("Invalid product data.");
  }

  const data = input as Record<string, unknown>;

  if (!isObjectId(data.categoryId)) {
    throw new Error("Valid categoryId is required.");
  }

  if (
    typeof data.name !== "string" ||
    data.name.trim().length < 3 ||
    data.name.trim().length > 200
  ) {
    throw new Error("Product name must contain 3 to 200 characters.");
  }

  if (
    typeof data.description !== "string" ||
    !data.description.trim() ||
    data.description.length > 10000
  ) {
    throw new Error("Valid product description is required.");
  }

  if (
    typeof data.sku !== "string" ||
    data.sku.trim().length < 2 ||
    data.sku.trim().length > 100
  ) {
    throw new Error("Valid SKU is required.");
  }

  if (!isValidPrice(data.mrp) || data.mrp <= 0) {
    throw new Error("MRP must be greater than zero.");
  }

  if (!isValidPrice(data.sellingPrice)) {
    throw new Error("Valid selling price is required.");
  }

  if ((data.sellingPrice as number) > (data.mrp as number)) {
    throw new Error("Selling price cannot exceed MRP.");
  }

  if (
    !Number.isSafeInteger(data.stockQuantity) ||
    (data.stockQuantity as number) < 0
  ) {
    throw new Error("Stock quantity must be a non-negative integer.");
  }

  if (
    data.brand !== undefined &&
    (typeof data.brand !== "string" || data.brand.length > 100)
  ) {
    throw new Error("Brand must not exceed 100 characters.");
  }

  if (data.images !== undefined) {
    if (
      !Array.isArray(data.images) ||
      !data.images.every(isObjectId)
    ) {
      throw new Error("Images must contain valid media IDs.");
    }
  }
}

export function validateUpdateProduct(
  input: unknown
): asserts input is UpdateProductInput {
  if (!input || typeof input !== "object") {
    throw new Error("Invalid product update data.");
  }

  const data = input as Record<string, unknown>;

  const allowedFields = [
    "categoryId",
    "name",
    "description",
    "brand",
    "mrp",
    "sellingPrice",
    "stockQuantity",
    "images",
  ];

  for (const key of Object.keys(data)) {
    if (!allowedFields.includes(key)) {
      throw new Error(`Field '${key}' cannot be updated.`);
    }
  }

  if (data.categoryId !== undefined && !isObjectId(data.categoryId)) {
    throw new Error("Invalid categoryId.");
  }

  if (
    data.name !== undefined &&
    (typeof data.name !== "string" ||
      data.name.trim().length < 3 ||
      data.name.length > 200)
  ) {
    throw new Error("Invalid product name.");
  }

  if (
    data.description !== undefined &&
    (typeof data.description !== "string" ||
      !data.description.trim() ||
      data.description.length > 10000)
  ) {
    throw new Error("Invalid product description.");
  }

  if (
    data.brand !== undefined &&
    (typeof data.brand !== "string" || data.brand.length > 100)
  ) {
    throw new Error("Invalid brand.");
  }

  if (data.mrp !== undefined && !isValidPrice(data.mrp)) {
    throw new Error("Invalid MRP.");
  }

  if (
    data.sellingPrice !== undefined &&
    !isValidPrice(data.sellingPrice)
  ) {
    throw new Error("Invalid selling price.");
  }

  if (
    data.stockQuantity !== undefined &&
    (!Number.isSafeInteger(data.stockQuantity) ||
      (data.stockQuantity as number) < 0)
  ) {
    throw new Error("Invalid stock quantity.");
  }

  if (
    data.images !== undefined &&
    (!Array.isArray(data.images) ||
      !data.images.every(isObjectId))
  ) {
    throw new Error("Invalid image IDs.");
  }

  const mrp = data.mrp;
  const sellingPrice = data.sellingPrice;

  if (
    mrp !== undefined &&
    sellingPrice !== undefined &&
    (sellingPrice as number) > (mrp as number)
  ) {
    throw new Error("Selling price cannot exceed MRP.");
  }
}

export function validateModerateProduct(
  input: unknown
): asserts input is ModerateProductInput {
  if (!input || typeof input !== "object") {
    throw new Error("Invalid moderation data.");
  }

  const data = input as Record<string, unknown>;

  if (
    !["APPROVED", "REJECTED", "SUSPENDED"].includes(
      data.status as string
    )
  ) {
    throw new Error("Invalid product moderation status.");
  }

  if (
    data.status === "REJECTED" &&
    (typeof data.rejectionReason !== "string" ||
      !data.rejectionReason.trim())
  ) {
    throw new Error("Rejection reason is required.");
  }
}

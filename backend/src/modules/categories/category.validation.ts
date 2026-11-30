
import mongoose from "mongoose";

import type {
  CreateCategoryInput,
  UpdateCategoryInput,
} from "./category.types.js";

export function validateCreateCategory(
  input: CreateCategoryInput
): void {
  if (
    typeof input.name !== "string" ||
    input.name.trim().length < 2 ||
    input.name.trim().length > 100
  ) {
    throw new Error("Category name must be between 2 and 100 characters.");
  }

  if (
    input.description !== undefined &&
    (typeof input.description !== "string" ||
      input.description.length > 500)
  ) {
    throw new Error("Description cannot exceed 500 characters.");
  }

  if (
    input.parentCategory &&
    !mongoose.Types.ObjectId.isValid(input.parentCategory)
  ) {
    throw new Error("Invalid parent category ID.");
  }

  if (
    input.sortOrder !== undefined &&
    (!Number.isInteger(input.sortOrder) || input.sortOrder < 0)
  ) {
    throw new Error("Sort order must be a non-negative integer.");
  }
}

export function validateUpdateCategory(
  input: UpdateCategoryInput
): void {
  if (Object.keys(input).length === 0) {
    throw new Error("At least one field is required.");
  }

  if (
    input.name !== undefined &&
    (typeof input.name !== "string" ||
      input.name.trim().length < 2 ||
      input.name.trim().length > 100)
  ) {
    throw new Error("Category name must be between 2 and 100 characters.");
  }

  if (
    input.description !== undefined &&
    (typeof input.description !== "string" ||
      input.description.length > 500)
  ) {
    throw new Error("Description cannot exceed 500 characters.");
  }

  if (
    input.parentCategory &&
    !mongoose.Types.ObjectId.isValid(input.parentCategory)
  ) {
    throw new Error("Invalid parent category ID.");
  }

  if (
    input.sortOrder !== undefined &&
    (!Number.isInteger(input.sortOrder) || input.sortOrder < 0)
  ) {
    throw new Error("Sort order must be a non-negative integer.");
  }

  if (
    input.isActive !== undefined &&
    typeof input.isActive !== "boolean"
  ) {
    throw new Error("isActive must be a boolean.");
  }
}

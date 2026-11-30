
import { Types } from "mongoose";
import {
  UpdateSellerStatusInput,
  UpdateUserStatusInput,
} from "./admin.types.js";

export function validateObjectId(id: string): void {
  if (!Types.ObjectId.isValid(id)) {
    throw new Error("Invalid ID.");
  }
}

export function validatePagination(page: number, limit: number): void {
  if (!Number.isInteger(page) || page < 1) {
    throw new Error("Page must be a positive integer.");
  }

  if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
    throw new Error("Limit must be between 1 and 100.");
  }
}

export function validateUserStatusInput(
  input: UpdateUserStatusInput
): void {
  if (!["ACTIVE", "BLOCKED", "SUSPENDED"].includes(input.status)) {
    throw new Error("Invalid user status.");
  }

  if (!input.reason || input.reason.trim().length < 3) {
    throw new Error("Please provide a reason of at least 3 characters.");
  }
}

export function validateSellerStatusInput(
  input: UpdateSellerStatusInput
): void {
  if (!["APPROVED", "REJECTED", "SUSPENDED"].includes(input.status)) {
    throw new Error("Invalid seller status.");
  }

  if (
    input.status === "REJECTED" &&
    (!input.reason || input.reason.trim().length < 3)
  ) {
    throw new Error("A rejection reason of at least 3 characters is required.");
  }
}

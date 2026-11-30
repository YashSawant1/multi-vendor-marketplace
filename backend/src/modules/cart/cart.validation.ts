
import mongoose from "mongoose";
import type {
  AddCartItemInput,
  UpdateCartItemInput,
} from "./cart.types.js";

export function validateAddCartItem(
  input: AddCartItemInput
): void {
  if (
    !input.productId ||
    !mongoose.Types.ObjectId.isValid(input.productId)
  ) {
    throw new Error("A valid product ID is required.");
  }

  if (
    !Number.isInteger(input.quantity) ||
    input.quantity < 1 ||
    input.quantity > 100
  ) {
    throw new Error("Quantity must be between 1 and 100.");
  }
}

export function validateUpdateCartItem(
  input: UpdateCartItemInput
): void {
  if (
    !Number.isInteger(input.quantity) ||
    input.quantity < 1 ||
    input.quantity > 100
  ) {
    throw new Error("Quantity must be between 1 and 100.");
  }
}

export function validateProductId(productId: string): void {
  if (!mongoose.Types.ObjectId.isValid(productId)) {
    throw new Error("Invalid product ID.");
  }
}

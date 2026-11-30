
import mongoose from "mongoose";
import type { AddWishlistItemInput } from "./wishlist.types.js";

export function validateAddWishlistItem(
  input: AddWishlistItemInput
): void {
  if (
    !input.productId ||
    !mongoose.Types.ObjectId.isValid(input.productId)
  ) {
    throw new Error("A valid product ID is required.");
  }
}

export function validateWishlistProductId(productId: string): void {
  if (!mongoose.Types.ObjectId.isValid(productId)) {
    throw new Error("Invalid product ID.");
  }
}

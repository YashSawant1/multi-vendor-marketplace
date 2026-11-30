
import mongoose from "mongoose";

import Wishlist from "./wishlist.model.js";
import Product from "../products/product.model.js";

import type {
  WishlistActor,
  AddWishlistItemInput,
} from "./wishlist.types.js";

import {
  validateAddWishlistItem,
  validateWishlistProductId,
} from "./wishlist.validation.js";

async function getOrCreateWishlist(userId: string) {
  let wishlist = await Wishlist.findOne({ userId });

  if (!wishlist) {
    wishlist = await Wishlist.create({
      userId,
      products: [],
    });
  }

  return wishlist;
}

export async function getWishlist(actor: WishlistActor) {
  const wishlist = await getOrCreateWishlist(actor.userId);

  return wishlist.populate({
    path: "products.productId",
    select:
      "name slug brand sku mrp sellingPrice images approvalStatus isActive sellerId categoryId",
    populate: [
      {
        path: "sellerId",
        select: "storeName approvalStatus",
      },
      {
        path: "categoryId",
        select: "name slug",
      },
    ],
  });
}

export async function addWishlistItem(
  actor: WishlistActor,
  input: AddWishlistItemInput
) {
  validateAddWishlistItem(input);

  const product = await Product.findById(input.productId);

  if (!product) {
    throw new Error("Product not found.");
  }

  if (
    product.approvalStatus !== "APPROVED" ||
    !product.isActive
  ) {
    throw new Error("This product is not available.");
  }

  const wishlist = await getOrCreateWishlist(actor.userId);

  const alreadyExists = wishlist.products.some(
    (item) => item.productId.toString() === input.productId
  );

  if (alreadyExists) {
    throw new Error("Product is already in your wishlist.");
  }

  wishlist.products.push({
    productId: new mongoose.Types.ObjectId(input.productId),
    addedAt: new Date(),
  });

  await wishlist.save();

  return getWishlist(actor);
}

export async function removeWishlistItem(
  actor: WishlistActor,
  productId: string
) {
  validateWishlistProductId(productId);

  const wishlist = await Wishlist.findOne({
    userId: actor.userId,
  });

  if (!wishlist) {
    throw new Error("Wishlist not found.");
  }

  const initialLength = wishlist.products.length;

  wishlist.products = wishlist.products.filter(
    (item) => item.productId.toString() !== productId
  );

  if (wishlist.products.length === initialLength) {
    throw new Error("Product not found in your wishlist.");
  }

  await wishlist.save();

  return getWishlist(actor);
}

export async function clearWishlist(actor: WishlistActor) {
  const wishlist = await getOrCreateWishlist(actor.userId);

  wishlist.products = [];

  await wishlist.save();

  return wishlist;
}

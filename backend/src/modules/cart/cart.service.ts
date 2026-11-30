
import mongoose from "mongoose";

import Cart from "./cart.model.js";
import Product from "../products/product.model.js";
import Seller from "../sellers/seller.model.js";
import Inventory from "../inventory/inventory.model.js";

import type {
  CartActor,
  AddCartItemInput,
  UpdateCartItemInput,
} from "./cart.types.js";

import {
  validateAddCartItem,
  validateUpdateCartItem,
  validateProductId,
} from "./cart.validation.js";

async function getOrCreateCart(userId: string) {
  let cart = await Cart.findOne({ userId });

  if (!cart) {
    cart = await Cart.create({
      userId,
      items: [],
    });
  }

  return cart;
}

async function validatePurchasableProduct(productId: string) {
  const product = await Product.findById(productId);

  if (!product) {
    throw new Error("Product not found.");
  }

  if (
    product.approvalStatus !== "APPROVED" ||
    !product.isActive
  ) {
    throw new Error("This product is not available for purchase.");
  }

  const seller = await Seller.findOne({
    _id: product.sellerId,
    approvalStatus: "APPROVED",
  });

  if (!seller) {
    throw new Error("This seller is not approved.");
  }

  const inventory = await Inventory.findOne({
    productId: product._id,
  });

  if (!inventory) {
    throw new Error("Inventory is not available for this product.");
  }

  const availableQuantity =
    inventory.totalQuantity - inventory.reservedQuantity;

  if (availableQuantity <= 0) {
    throw new Error("This product is out of stock.");
  }

  return {
    product,
    inventory,
    availableQuantity,
  };
}

export async function getCart(actor: CartActor) {
  const cart = await getOrCreateCart(actor.userId);

  return cart.populate({
    path: "items.productId",
    select:
      "name slug brand sku mrp sellingPrice images stockQuantity approvalStatus isActive sellerId categoryId",
    populate: [
      {
        path: "sellerId",
        select: "storeName approvalStatus",
      },
      {
        path: "categoryId",
        select: "name slug",
      },
      {
        path: "images",
        select: "key bucket region mimeType visibility status",
      },
    ],
  });
}

export async function addCartItem(
  actor: CartActor,
  input: AddCartItemInput
) {
  validateAddCartItem(input);

  const { availableQuantity } =
    await validatePurchasableProduct(input.productId);

  const cart = await getOrCreateCart(actor.userId);

  const existingItem = cart.items.find(
    (item) => item.productId.toString() === input.productId
  );

  const newQuantity =
    (existingItem?.quantity ?? 0) + input.quantity;

  if (newQuantity > availableQuantity) {
    throw new Error(
      `Only ${availableQuantity} units are currently available.`
    );
  }

  if (existingItem) {
    existingItem.quantity = newQuantity;
  } else {
    cart.items.push({
      productId: new mongoose.Types.ObjectId(input.productId),
      quantity: input.quantity,
      addedAt: new Date(),
    });
  }

  await cart.save();

  return getCart(actor);
}

export async function updateCartItem(
  actor: CartActor,
  productId: string,
  input: UpdateCartItemInput
) {
  validateProductId(productId);
  validateUpdateCartItem(input);

  const { availableQuantity } =
    await validatePurchasableProduct(productId);

  if (input.quantity > availableQuantity) {
    throw new Error(
      `Only ${availableQuantity} units are currently available.`
    );
  }

  const cart = await Cart.findOne({
    userId: actor.userId,
  });

  if (!cart) {
    throw new Error("Cart not found.");
  }

  const item = cart.items.find(
    (cartItem) => cartItem.productId.toString() === productId
  );

  if (!item) {
    throw new Error("Product not found in your cart.");
  }

  item.quantity = input.quantity;

  await cart.save();

  return getCart(actor);
}

export async function removeCartItem(
  actor: CartActor,
  productId: string
) {
  validateProductId(productId);

  const cart = await Cart.findOne({
    userId: actor.userId,
  });

  if (!cart) {
    throw new Error("Cart not found.");
  }

  const initialLength = cart.items.length;

  cart.items = cart.items.filter(
    (item) => item.productId.toString() !== productId
  );

  if (cart.items.length === initialLength) {
    throw new Error("Product not found in your cart.");
  }

  await cart.save();

  return getCart(actor);
}

export async function clearCart(actor: CartActor) {
  const cart = await getOrCreateCart(actor.userId);

  cart.items = [];

  await cart.save();

  return cart;
}

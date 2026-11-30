
import type { Request, Response } from "express";

import {
  getCart,
  addCartItem,
  updateCartItem,
  removeCartItem,
  clearCart,
} from "./cart.service.js";

import type { CartActor } from "./cart.types.js";

function getActor(req: Request): CartActor {
  if (!req.user?.userId) {
    throw new Error("Authentication required.");
  }

  return {
    userId: req.user.userId,
  };
}

function handleError(res: Response, error: unknown) {
  const message =
    error instanceof Error ? error.message : "Something went wrong.";

  const statusCode =
    message.includes("not found") ? 404 :
    message.includes("Authentication") ? 401 :
    400;

  return res.status(statusCode).json({
    success: false,
    message,
  });
}

export async function getCartController(
  req: Request,
  res: Response
) {
  try {
    const cart = await getCart(getActor(req));

    return res.status(200).json({
      success: true,
      data: cart,
    });
  } catch (error) {
    return handleError(res, error);
  }
}

export async function addCartItemController(
  req: Request,
  res: Response
) {
  try {
    const cart = await addCartItem(
      getActor(req),
      req.body
    );

    return res.status(200).json({
      success: true,
      message: "Product added to cart successfully.",
      data: cart,
    });
  } catch (error) {
    return handleError(res, error);
  }
}

export async function updateCartItemController(
  req: Request,
  res: Response
) {
  try {
    const cart = await updateCartItem(
      getActor(req),
      req.params.productId as string,
      req.body
    );

    return res.status(200).json({
      success: true,
      message: "Cart quantity updated successfully.",
      data: cart,
    });
  } catch (error) {
    return handleError(res, error);
  }
}

export async function removeCartItemController(
  req: Request,
  res: Response
) {
  try {
    const cart = await removeCartItem(
      getActor(req),
      req.params.productId as string
    );

    return res.status(200).json({
      success: true,
      message: "Product removed from cart.",
      data: cart,
    });
  } catch (error) {
    return handleError(res, error);
  }
}

export async function clearCartController(
  req: Request,
  res: Response
) {
  try {
    const cart = await clearCart(getActor(req));

    return res.status(200).json({
      success: true,
      message: "Cart cleared successfully.",
      data: cart,
    });
  } catch (error) {
    return handleError(res, error);
  }
}

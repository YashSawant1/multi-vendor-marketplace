
import type { Request, Response } from "express";

import {
  getWishlist,
  addWishlistItem,
  removeWishlistItem,
  clearWishlist,
} from "./wishlist.service.js";

import type { WishlistActor } from "./wishlist.types.js";

function getActor(req: Request): WishlistActor {
  if (!req.user?.userId) {
    throw new Error("Authentication required.");
  }

  return {
    userId: req.user.userId,
  };
}

function handleError(res: Response, error: unknown) {
  const message =
    error instanceof Error
      ? error.message
      : "Something went wrong.";

  const statusCode =
    message.includes("not found") ? 404 :
    message.includes("Authentication") ? 401 :
    400;

  return res.status(statusCode).json({
    success: false,
    message,
  });
}

export async function getWishlistController(
  req: Request,
  res: Response
) {
  try {
    const wishlist = await getWishlist(getActor(req));

    return res.status(200).json({
      success: true,
      data: wishlist,
    });
  } catch (error) {
    return handleError(res, error);
  }
}

export async function addWishlistItemController(
  req: Request,
  res: Response
) {
  try {
    const wishlist = await addWishlistItem(
      getActor(req),
      req.body
    );

    return res.status(200).json({
      success: true,
      message: "Product added to wishlist.",
      data: wishlist,
    });
  } catch (error) {
    return handleError(res, error);
  }
}

export async function removeWishlistItemController(
  req: Request,
  res: Response
) {
  try {
    const wishlist = await removeWishlistItem(
      getActor(req),
      req.params.productId as string
    );

    return res.status(200).json({
      success: true,
      message: "Product removed from wishlist.",
      data: wishlist,
    });
  } catch (error) {
    return handleError(res, error);
  }
}

export async function clearWishlistController(
  req: Request,
  res: Response
) {
  try {
    const wishlist = await clearWishlist(getActor(req));

    return res.status(200).json({
      success: true,
      message: "Wishlist cleared successfully.",
      data: wishlist,
    });
  } catch (error) {
    return handleError(res, error);
  }
}

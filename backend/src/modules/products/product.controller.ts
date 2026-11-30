
import type { Request, Response } from "express";

import {
  createSellerProduct,
  updateSellerProduct,
  submitProductForApproval,
  getSellerProducts,
  getSellerProductById,
  getPublicProductBySlug,
  getPendingProducts,
  moderateProduct,
} from "./product.service.js";

import {
  validateCreateProduct,
  validateUpdateProduct,
  validateModerateProduct,
} from "./product.validation.js";

import type { ProductActor } from "./product.types.js";

function getActor(req: Request): ProductActor {
  const user = req.user;

  if (!user) {
    throw new Error("Authentication required.");
  }

  return {
    userId: user.userId,
    role: user.role,
    sellerId: user.sellerId,
  };
}

function handleError(
  res: Response,
  error: unknown
): void {
  const message =
    error instanceof Error
      ? error.message
      : "An unexpected error occurred.";

  const status =
    message === "Authentication required."
      ? 401
      : message === "Product not found."
        ? 404
        : 400;

  res.status(status).json({
    success: false,
    message,
  });
}

// Seller: create product
export async function createProductController(
  req: Request,
  res: Response
): Promise<void> {
  try {
    const actor = getActor(req);

    validateCreateProduct(req.body);

    const product = await createSellerProduct(
      actor,
      req.body
    );

    res.status(201).json({
      success: true,
      message: "Product created as draft.",
      data: product,
    });
  } catch (error) {
    handleError(res, error);
  }
}

// Seller: update own product
export async function updateProductController(
  req: Request,
  res: Response
): Promise<void> {
  try {
    const actor = getActor(req);

    validateUpdateProduct(req.body);

    const product = await updateSellerProduct(
      actor,
      req.params.productId as string,
      req.body
    );

    res.status(200).json({
      success: true,
      message: "Product updated successfully.",
      data: product,
    });
  } catch (error) {
    handleError(res, error);
  }
}

// Seller: submit product for approval
export async function submitProductController(
  req: Request,
  res: Response
): Promise<void> {
  try {
    const actor = getActor(req);

    const product = await submitProductForApproval(
      actor,
      req.params.productId as string
    );

    res.status(200).json({
      success: true,
      message: "Product submitted for admin approval.",
      data: product,
    });
  } catch (error) {
    handleError(res, error);
  }
}

// Seller: list own products
export async function sellerProductsController(
  req: Request,
  res: Response
): Promise<void> {
  try {
    const actor = getActor(req);

    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 20;

    const result = await getSellerProducts(
      actor,
      page,
      limit
    );

    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    handleError(res, error);
  }
}

// Seller: get own product
export async function sellerProductByIdController(
  req: Request,
  res: Response
): Promise<void> {
  try {
    const actor = getActor(req);

    const product = await getSellerProductById(
      actor,
      req.params.productId as string
    );

    res.status(200).json({
      success: true,
      data: product,
    });
  } catch (error) {
    handleError(res, error);
  }
}

// Public: product detail
export async function publicProductBySlugController(
  req: Request,
  res: Response
): Promise<void> {
  try {
    const product = await getPublicProductBySlug(
      req.params.slug as string
    );

    res.status(200).json({
      success: true,
      data: product,
    });
  } catch (error) {
    handleError(res, error);
  }
}

// Admin: list products awaiting approval
export async function pendingProductsController(
  req: Request,
  res: Response
): Promise<void> {
  try {
    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 20;

    const result = await getPendingProducts(
      page,
      limit
    );

    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    handleError(res, error);
  }
}

// Admin: approve, reject or suspend product
export async function moderateProductController(
  req: Request,
  res: Response
): Promise<void> {
  try {
    validateModerateProduct(req.body);

    const product = await moderateProduct(
      req.params.productId as string,
      req.body
    );

    res.status(200).json({
      success: true,
      message: `Product ${req.body.status.toLowerCase()} successfully.`,
      data: product,
    });
  } catch (error) {
    handleError(res, error);
  }
}

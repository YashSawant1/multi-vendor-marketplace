
import type { Request, Response } from "express";

import {
  createCategory,
  getActiveCategories,
  getAllCategories,
  getCategoryBySlug,
  updateCategory,
  deleteCategory,
} from "./category.service.js";

function getActor(req: Request) {
  if (!req.user?.userId) {
    throw new Error("Authentication required.");
  }

  return { userId: req.user.userId };
}

function handleError(res: Response, error: unknown) {
  const message =
    error instanceof Error ? error.message : "Something went wrong.";

  if (
    error &&
    typeof error === "object" &&
    "code" in error &&
    error.code === 11000
  ) {
    return res.status(409).json({
      success: false,
      message: "A category with this value already exists.",
    });
  }

  const statusCode =
    message.includes("not found") ? 404 :
    message.includes("Authentication") ? 401 :
    message.includes("Cannot delete") ? 409 :
    400;

  return res.status(statusCode).json({
    success: false,
    message,
  });
}

export async function createCategoryController(
  req: Request,
  res: Response
) {
  try {
    const category = await createCategory(getActor(req), req.body);

    return res.status(201).json({
      success: true,
      message: "Category created successfully.",
      data: category,
    });
  } catch (error) {
    return handleError(res, error);
  }
}

export async function getActiveCategoriesController(
  _req: Request,
  res: Response
) {
  try {
    const categories = await getActiveCategories();

    return res.status(200).json({
      success: true,
      data: categories,
    });
  } catch (error) {
    return handleError(res, error);
  }
}

export async function getAllCategoriesController(
  _req: Request,
  res: Response
) {
  try {
    const categories = await getAllCategories();

    return res.status(200).json({
      success: true,
      data: categories,
    });
  } catch (error) {
    return handleError(res, error);
  }
}

export async function getCategoryBySlugController(
  req: Request,
  res: Response
) {
  try {
    const category = await getCategoryBySlug(
      req.params.slug as string
    );

    return res.status(200).json({
      success: true,
      data: category,
    });
  } catch (error) {
    return handleError(res, error);
  }
}

export async function updateCategoryController(
  req: Request,
  res: Response
) {
  try {
    const category = await updateCategory(
      req.params.categoryId as string,
      req.body
    );

    return res.status(200).json({
      success: true,
      message: "Category updated successfully.",
      data: category,
    });
  } catch (error) {
    return handleError(res, error);
  }
}

export async function deleteCategoryController(
  req: Request,
  res: Response
) {
  try {
    const result = await deleteCategory(
      req.params.categoryId as string
    );

    return res.status(200).json({
      success: true,
      message: "Category deleted successfully.",
      data: result,
    });
  } catch (error) {
    return handleError(res, error);
  }
}

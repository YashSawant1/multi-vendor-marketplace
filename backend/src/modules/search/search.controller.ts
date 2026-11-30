
import { Request, Response } from "express";
import {
  getPopularProducts,
  getSearchSuggestions,
  searchProducts,
} from "./search.service.js";
import { validateProductSearchQuery } from "./search.validation.js";

export async function searchProductsController(
  req: Request,
  res: Response
) {
  try {
    const query = validateProductSearchQuery(
      req.query as Record<string, unknown>
    );

    const result = await searchProducts(query);

    return res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Product search failed.";

    return res.status(400).json({
      success: false,
      message,
    });
  }
}

export async function searchSuggestionsController(
  req: Request,
  res: Response
) {
  try {
    const q = String(req.query.q ?? "");
    const suggestions = await getSearchSuggestions(q);

    return res.status(200).json({
      success: true,
      data: suggestions,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unable to load suggestions.";

    return res.status(400).json({
      success: false,
      message,
    });
  }
}

export async function popularProductsController(
  req: Request,
  res: Response
) {
  try {
    const limit = Number(req.query.limit ?? 10);

    if (!Number.isInteger(limit) || limit < 1 || limit > 50) {
      throw new Error("Limit must be between 1 and 50.");
    }

    const products = await getPopularProducts(limit);

    return res.status(200).json({
      success: true,
      data: products,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unable to load popular products.";

    return res.status(400).json({
      success: false,
      message,
    });
  }
}

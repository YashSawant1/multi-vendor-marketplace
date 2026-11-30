
import { Types } from "mongoose";
import { ProductSearchQuery, ProductSort } from "./search.types.js";

const allowedSorts: ProductSort[] = [
  "newest",
  "oldest",
  "price_low",
  "price_high",
  "rating",
  "popular",
];

function parseOptionalNumber(
  value: unknown,
  fieldName: string
): number | undefined {
  if (value === undefined || value === null || value === "") {
    return undefined;
  }

  const parsed = Number(value);

  if (!Number.isFinite(parsed)) {
    throw new Error(`${fieldName} must be a valid number.`);
  }

  return parsed;
}

export function validateProductSearchQuery(
  query: Record<string, unknown>
): ProductSearchQuery {
  const q = query.q ? String(query.q).trim() : undefined;

  if (q && q.length > 100) {
    throw new Error("Search query cannot exceed 100 characters.");
  }

  const categoryId = query.categoryId
    ? String(query.categoryId)
    : undefined;

  const sellerId = query.sellerId
    ? String(query.sellerId)
    : undefined;

  if (categoryId && !Types.ObjectId.isValid(categoryId)) {
    throw new Error("Invalid category ID.");
  }

  if (sellerId && !Types.ObjectId.isValid(sellerId)) {
    throw new Error("Invalid seller ID.");
  }

  const minPrice = parseOptionalNumber(query.minPrice, "Minimum price");
  const maxPrice = parseOptionalNumber(query.maxPrice, "Maximum price");
  const minRating = parseOptionalNumber(query.minRating, "Minimum rating");

  if (minPrice !== undefined && minPrice < 0) {
    throw new Error("Minimum price cannot be negative.");
  }

  if (maxPrice !== undefined && maxPrice < 0) {
    throw new Error("Maximum price cannot be negative.");
  }

  if (
    minPrice !== undefined &&
    maxPrice !== undefined &&
    minPrice > maxPrice
  ) {
    throw new Error("Minimum price cannot exceed maximum price.");
  }

  if (
    minRating !== undefined &&
    (minRating < 0 || minRating > 5)
  ) {
    throw new Error("Minimum rating must be between 0 and 5.");
  }

  const page = Number(query.page ?? 1);
  const limit = Number(query.limit ?? 20);

  if (!Number.isInteger(page) || page < 1) {
    throw new Error("Page must be a positive integer.");
  }

  if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
    throw new Error("Limit must be between 1 and 100.");
  }

  const sort = String(query.sort ?? "newest") as ProductSort;

  if (!allowedSorts.includes(sort)) {
    throw new Error("Invalid product sorting option.");
  }

  return {
    q,
    categoryId,
    sellerId,
    minPrice,
    maxPrice,
    minRating,
    sort,
    page,
    limit,
  };
}

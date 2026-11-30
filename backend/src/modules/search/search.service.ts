
import { Types, type SortOrder } from "mongoose";
import Product from "../products/product.model.js";
import Seller from "../sellers/seller.model.js";
import type {
  ProductSearchQuery,
  ProductSearchResult,
} from "./search.types.js";

function getSortObject(
  sort: ProductSearchQuery["sort"]
): Record<string, SortOrder> {
  switch (sort) {
    case "oldest":
      return { createdAt: 1 };

    case "price_low":
      return { sellingPrice: 1, createdAt: -1 };

    case "price_high":
      return { sellingPrice: -1, createdAt: -1 };

    case "rating":
      return { averageRating: -1, createdAt: -1 };

    case "popular":
      return { soldCount: -1, createdAt: -1 };

    case "newest":
    default:
      return { createdAt: -1 };
  }
}

async function getApprovedSellerIds(
  sellerId?: string
): Promise<Types.ObjectId[]> {
  const sellerFilter: Record<string, unknown> = {
    approvalStatus: "APPROVED",
  };

  if (sellerId) {
    sellerFilter._id = new Types.ObjectId(sellerId);
  }

  return Seller.find(sellerFilter).distinct("_id");
}

export async function searchProducts(
  query: ProductSearchQuery
): Promise<ProductSearchResult> {
  const page = query.page ?? 1;
  const limit = query.limit ?? 20;
  const skip = (page - 1) * limit;

  const filter: Record<string, unknown> = {
    approvalStatus: "APPROVED",
    isActive: true,
  };

  if (query.q?.trim()) {
    const escapedSearch = query.q.trim().replace(
      /[.*+?^${}()|[\]\\]/g,
      "\\$&"
    );

    const searchRegex = new RegExp(escapedSearch, "i");

    filter.$or = [
      { name: searchRegex },
      { description: searchRegex },
      { brand: searchRegex },
    ];
  }

  if (query.categoryId) {
    filter.categoryId = new Types.ObjectId(query.categoryId);
  }

  if (query.minPrice !== undefined || query.maxPrice !== undefined) {
    const priceFilter: Record<string, number> = {};

    if (query.minPrice !== undefined) {
      priceFilter.$gte = query.minPrice;
    }

    if (query.maxPrice !== undefined) {
      priceFilter.$lte = query.maxPrice;
    }

    filter.sellingPrice = priceFilter;
  }

  if (query.minRating !== undefined) {
    filter.averageRating = { $gte: query.minRating };
  }

  const approvedSellerIds = await getApprovedSellerIds(query.sellerId);

  filter.sellerId = { $in: approvedSellerIds };

  const [products, total] = await Promise.all([
    Product.find(filter)
      .populate("categoryId", "name slug")
      .populate({
        path: "sellerId",
        select: "storeName approvalStatus",
      })
      .populate({
        path: "images",
        select: "key bucket region mimeType visibility status",
      })
      .sort(getSortObject(query.sort))
      .skip(skip)
      .limit(limit)
      .lean(),

    Product.countDocuments(filter),
  ]);

  return {
    products,
    filters: {
      categoryId: query.categoryId ?? undefined,
      sellerId: query.sellerId ?? undefined,
      minPrice: query.minPrice ?? undefined,
      maxPrice: query.maxPrice ?? undefined,
      minRating: query.minRating ?? undefined,
      sort: query.sort ?? "newest",
    },
    pagination: {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit),
      hasNextPage: page * limit < total,
      hasPreviousPage: page > 1,
    },
  };
}

export async function getSearchSuggestions(
  searchTerm: string,
  limit = 8
) {
  const trimmedTerm = searchTerm.trim();

  if (trimmedTerm.length < 2) {
    return [];
  }

  const escapedSearch = trimmedTerm.replace(
    /[.*+?^${}()|[\]\\]/g,
    "\\$&"
  );

  const searchRegex = new RegExp(escapedSearch, "i");

  const approvedSellerIds = await getApprovedSellerIds();

  const products = await Product.find({
    approvalStatus: "APPROVED",
    isActive: true,
    sellerId: { $in: approvedSellerIds },
    name: searchRegex,
  })
    .select("name slug sellingPrice images")
    .populate({
      path: "images",
      select: "key bucket region mimeType visibility status",
    })
    .sort({ soldCount: -1, createdAt: -1 })
    .limit(Math.min(Math.max(limit, 1), 20))
    .lean();

  return products;
}

export async function getPopularProducts(limit = 12) {
  const approvedSellerIds = await getApprovedSellerIds();

  return Product.find({
    approvalStatus: "APPROVED",
    isActive: true,
    sellerId: { $in: approvedSellerIds },
  })
    .populate("categoryId", "name slug")
    .populate({
      path: "sellerId",
      select: "storeName",
    })
    .populate({
      path: "images",
      select: "key bucket region mimeType visibility status",
    })
    .sort({
      soldCount: -1,
      averageRating: -1,
      createdAt: -1,
    })
    .limit(Math.min(Math.max(limit, 1), 50))
    .lean();
}

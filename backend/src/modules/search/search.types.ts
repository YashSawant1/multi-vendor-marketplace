
export type ProductSort =
  | "newest"
  | "oldest"
  | "price_low"
  | "price_high"
  | "rating"
  | "popular";

export interface ProductSearchQuery {
  q?: string;
  categoryId?: string;
  sellerId?: string;
  minPrice?: number;
  maxPrice?: number;
  minRating?: number;
  sort?: ProductSort;
  page: number;
  limit: number;
}

export interface ProductSearchResult {
  products: unknown[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    pages: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
  };
  filters: {
    minPrice?: number;
    maxPrice?: number;
    categoryId?: string;
    sellerId?: string;
    minRating?: number;
    sort: ProductSort;
  };
}

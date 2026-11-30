
export interface InventoryActor {
  userId: string;
  role: "USER" | "SELLER" | "ADMIN";
  sellerId?: string;
}

export interface AdjustInventoryInput {
  productId: string;
  quantity: number;
}

export interface UpdateInventoryThresholdInput {
  productId: string;
  lowStockThreshold: number;
}

export interface InventoryListQuery {
  page: number;
  limit: number;
  lowStockOnly: boolean;
}


export interface CreateProductInput {
  categoryId: string;
  name: string;
  description: string;
  brand?: string;
  sku: string;
  mrp: number;
  sellingPrice: number;
  stockQuantity: number;
  images?: string[];
}

export interface UpdateProductInput {
  categoryId?: string;
  name?: string;
  description?: string;
  brand?: string;
  mrp?: number;
  sellingPrice?: number;
  stockQuantity?: number;
  images?: string[];
}

export interface ModerateProductInput {
  status: "APPROVED" | "REJECTED" | "SUSPENDED";
  rejectionReason?: string;
}

export interface ProductActor {
  userId: string;
  role: "USER" | "SELLER" | "ADMIN";
  sellerId?: string;
}

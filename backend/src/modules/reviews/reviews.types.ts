
export interface CreateReviewInput {
  productId: string;
  orderId: string;
  rating: number;
  title: string;
  comment: string;
}

export interface UpdateReviewInput {
  rating?: number;
  title?: string;
  comment?: string;
}

export interface ModerateReviewInput {
  status: "PUBLISHED" | "REJECTED";
  moderationReason?: string;
}

export interface ReviewActor {
  userId: string;
  role: "USER" | "SELLER" | "ADMIN";
}

export interface ReviewQuery {
  page?: string;
  limit?: string;
  sort?: string;
}

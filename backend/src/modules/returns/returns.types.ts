
export interface CreateReturnInput {
  orderId: string;
  items: {
    productId: string;
    quantity: number;
    reason: string;
  }[];
  customerReason: string;
}

export interface ReviewReturnInput {
  decision: "APPROVED" | "REJECTED";
  response: string;
}

export interface ReturnActor {
  userId: string;
  role: "USER" | "SELLER" | "ADMIN";
  sellerId?: string;
}


import { Types } from "mongoose";

export interface AdminActor {
  userId: string;
  role: "USER" | "SELLER" | "ADMIN";
  ipAddress?: string;
  userAgent?: string;
}

export interface AdminPagination {
  page: number;
  limit: number;
}

export interface UpdateUserStatusInput {
  status: "ACTIVE" | "BLOCKED" | "SUSPENDED";
  reason: string;
}

export interface UpdateSellerStatusInput {
  status: "APPROVED" | "REJECTED" | "SUSPENDED";
  reason?: string;
}

export interface AuditLogInput {
  actorId: Types.ObjectId;
  actorRole: string;
  action:
    | "USER_BLOCKED"
    | "USER_UNBLOCKED"
    | "USER_SUSPENDED"
    | "SELLER_APPROVED"
    | "SELLER_REJECTED"
    | "SELLER_SUSPENDED"
    | "SELLER_REACTIVATED";
  entityType: "USER" | "SELLER";
  entityId: Types.ObjectId;
  before?: Record<string, unknown>;
  after?: Record<string, unknown>;
  reason?: string;
  ipAddress?: string;
  userAgent?: string;
}

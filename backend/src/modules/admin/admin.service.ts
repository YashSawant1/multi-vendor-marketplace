
import { Types } from "mongoose";
import User from "../users/user.model.js";
import Seller from "../sellers/seller.model.js";
import { createAuditLog } from "./audit-log.service.js";

type AdminActionContext = {
  actorId: string;
  ipAddress?: string;
  userAgent?: string;
};

function ensureObjectId(id: string, label: string) {
  if (!Types.ObjectId.isValid(id)) {
    throw new Error(`Invalid ${label} ID.`);
  }
}

function ensureReason(reason?: string) {
  const cleanReason = reason?.trim();

  if (!cleanReason || cleanReason.length < 3) {
    throw new Error("Please provide a reason of at least 3 characters.");
  }

  if (cleanReason.length > 1000) {
    throw new Error("Reason cannot exceed 1000 characters.");
  }

  return cleanReason;
}

export async function listAdminUsers(query: {
  page?: number;
  limit?: number;
  search?: string;
  role?: string;
  status?: string;
}) {
  const page = Math.max(1, Math.floor(query.page ?? 1));
  const limit = Math.min(100, Math.max(1, Math.floor(query.limit ?? 20)));

  const filter: Record<string, unknown> = {};

  if (query.role) {
    if (!["USER", "SELLER", "ADMIN"].includes(query.role)) {
      throw new Error("Invalid user role filter.");
    }
    filter.role = query.role;
  }

  if (query.status) {
    if (!["ACTIVE", "BLOCKED", "SUSPENDED"].includes(query.status)) {
      throw new Error("Invalid user status filter.");
    }
    filter.status = query.status;
  }

  if (query.search?.trim()) {
    const search = query.search.trim().slice(0, 100);
    const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const regex = new RegExp(escaped, "i");

    filter.$or = [
      { name: regex },
      { email: regex },
      { phone: regex },
    ];
  }

  const [users, total] = await Promise.all([
    User.find(filter)
      .select("name email phone role status emailVerified phoneVerified createdAt updatedAt")
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    User.countDocuments(filter),
  ]);

  return {
    users,
    pagination: {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit),
    },
  };
}

export async function getAdminUserById(userId: string) {
  ensureObjectId(userId, "user");

  const user = await User.findById(userId)
    .select("name email phone role status emailVerified phoneVerified profileImage createdAt updatedAt")
    .populate("profileImage")
    .lean();

  if (!user) throw new Error("User not found.");

  return user;
}

export async function updateUserStatus(
  userId: string,
  status: "ACTIVE" | "BLOCKED" | "SUSPENDED",
  reason: string | undefined,
  context: AdminActionContext
) {
  ensureObjectId(userId, "user");

  if (!["ACTIVE", "BLOCKED", "SUSPENDED"].includes(status)) {
    throw new Error("Invalid user status.");
  }

  if (userId === context.actorId) {
    throw new Error("You cannot change your own account status.");
  }

  const cleanReason = status === "ACTIVE" ? reason?.trim() : ensureReason(reason);

  const user = await User.findById(userId);

  if (!user) throw new Error("User not found.");

  if (user.role === "ADMIN") {
    throw new Error("Admin accounts cannot be modified through this operation.");
  }

  if (user.status === status) {
    throw new Error(`User is already ${status.toLowerCase()}.`);
  }

  const before = { status: user.status };
  user.status = status;
  await user.save();

  const action =
    status === "BLOCKED"
      ? "USER_BLOCKED"
      : status === "SUSPENDED"
        ? "USER_SUSPENDED"
        : "USER_UNBLOCKED";

  await createAuditLog({
    actorId: context.actorId,
    action,
    targetType: "USER",
    targetId: userId,
    reason: cleanReason,
    before,
    after: { status: user.status },
    ipAddress: context.ipAddress,
    userAgent: context.userAgent,
  });

  return {
    userId: user._id,
    status: user.status,
  };
}

export async function listAdminSellers(query: {
  page?: number;
  limit?: number;
  search?: string;
  approvalStatus?: string;
}) {
  const page = Math.max(1, Math.floor(query.page ?? 1));
  const limit = Math.min(100, Math.max(1, Math.floor(query.limit ?? 20)));

  const filter: Record<string, unknown> = {};

  if (query.approvalStatus) {
    if (
      !["PENDING", "APPROVED", "REJECTED", "SUSPENDED"].includes(
        query.approvalStatus
      )
    ) {
      throw new Error("Invalid seller approval status.");
    }

    filter.approvalStatus = query.approvalStatus;
  }

  if (query.search?.trim()) {
    const search = query.search.trim().slice(0, 100);
    const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const regex = new RegExp(escaped, "i");

    filter.$or = [
      { storeName: regex },
      { businessEmail: regex },
      { businessPhone: regex },
      { gstin: regex },
    ];
  }

  const [sellers, total] = await Promise.all([
    Seller.find(filter)
      .populate("userId", "name email phone status")
      .populate("approvedBy", "name email")
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Seller.countDocuments(filter),
  ]);

  return {
    sellers,
    pagination: {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit),
    },
  };
}

export async function reviewSellerApplication(input: {
  sellerId: string;
  decision: "APPROVED" | "REJECTED";
  reason?: string;
  context: AdminActionContext;
}) {
  ensureObjectId(input.sellerId, "seller");

  if (!["APPROVED", "REJECTED"].includes(input.decision)) {
    throw new Error("Invalid seller decision.");
  }

  const rejectionReason =
    input.decision === "REJECTED" ? ensureReason(input.reason) : undefined;

  const seller = await Seller.findById(input.sellerId);

  if (!seller) throw new Error("Seller application not found.");

  if (seller.approvalStatus === "SUSPENDED") {
    throw new Error("A suspended seller cannot be approved through this action.");
  }

  if (seller.approvalStatus === input.decision) {
    throw new Error(`Seller is already ${input.decision.toLowerCase()}.`);
  }

  const before = {
    approvalStatus: seller.approvalStatus,
    rejectionReason: seller.rejectionReason,
  };

  seller.approvalStatus = input.decision;
  seller.rejectionReason = rejectionReason;
  seller.approvedAt =
    input.decision === "APPROVED" ? new Date() : undefined;
  seller.approvedBy =
    input.decision === "APPROVED"
      ? new Types.ObjectId(input.context.actorId)
      : undefined;

  const sellerUser = await User.findById(seller.userId);
  if (!sellerUser) {
    throw new Error("User account for this seller application was not found.");
  }

  await seller.save();

  // The authentication model uses a single role field. Keep it synchronized
  // with the seller approval decision so approved sellers can access seller APIs.
  sellerUser.role = input.decision === "APPROVED" ? "SELLER" : "USER";
  await sellerUser.save();

  const action =
    input.decision === "APPROVED"
      ? "SELLER_APPROVED"
      : "SELLER_REJECTED";

  await createAuditLog({
    actorId: input.context.actorId,
    action,
    targetType: "SELLER",
    targetId: input.sellerId,
    reason: rejectionReason,
    before,
    after: {
      approvalStatus: seller.approvalStatus,
      rejectionReason: seller.rejectionReason,
    },
    ipAddress: input.context.ipAddress,
    userAgent: input.context.userAgent,
  });

  return seller;
}

export async function updateSellerStatus(input: {
  sellerId: string;
  status: "APPROVED" | "SUSPENDED";
  reason?: string;
  context: AdminActionContext;
}) {
  ensureObjectId(input.sellerId, "seller");

  if (!["APPROVED", "SUSPENDED"].includes(input.status)) {
    throw new Error("Invalid seller status.");
  }

  const cleanReason =
    input.status === "SUSPENDED" ? ensureReason(input.reason) : input.reason?.trim();

  const seller = await Seller.findById(input.sellerId);

  if (!seller) throw new Error("Seller not found.");

  if (seller.approvalStatus === "REJECTED" && input.status === "APPROVED") {
    throw new Error("Rejected applications must be reviewed through the application workflow.");
  }

  if (seller.approvalStatus === input.status) {
    throw new Error(`Seller is already ${input.status.toLowerCase()}.`);
  }

  const before = { approvalStatus: seller.approvalStatus };
  seller.approvalStatus = input.status;

  if (input.status === "APPROVED") {
    seller.approvedAt = new Date();
    seller.approvedBy = new Types.ObjectId(input.context.actorId);
  }

  await seller.save();

  await createAuditLog({
    actorId: input.context.actorId,
    action:
      input.status === "SUSPENDED"
        ? "SELLER_SUSPENDED"
        : "SELLER_REACTIVATED",
    targetType: "SELLER",
    targetId: input.sellerId,
    reason: cleanReason,
    before,
    after: { approvalStatus: seller.approvalStatus },
    ipAddress: input.context.ipAddress,
    userAgent: input.context.userAgent,
  });

  return seller;
}

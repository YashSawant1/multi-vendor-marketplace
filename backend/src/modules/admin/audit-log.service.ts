
import { Types } from "mongoose";
import AuditLog, { AuditAction } from "./audit-log.model.js";

export interface CreateAuditLogInput {
  actorId: string;
  action: AuditAction;
  targetType: "USER" | "SELLER";
  targetId: string;
  reason?: string;
  before?: Record<string, unknown>;
  after?: Record<string, unknown>;
  ipAddress?: string;
  userAgent?: string;
}

export async function createAuditLog(input: CreateAuditLogInput) {
  return AuditLog.create({
    actorId: new Types.ObjectId(input.actorId),
    action: input.action,
    targetType: input.targetType,
    targetId: new Types.ObjectId(input.targetId),
    reason: input.reason,
    before: input.before,
    after: input.after,
    ipAddress: input.ipAddress,
    userAgent: input.userAgent,
  });
}

export async function listAuditLogs(query: {
  page?: number;
  limit?: number;
  action?: string;
  targetType?: "USER" | "SELLER";
  targetId?: string;
  actorId?: string;
  from?: string;
  to?: string;
}) {
  const page = Math.max(1, Math.floor(query.page ?? 1));
  const limit = Math.min(100, Math.max(1, Math.floor(query.limit ?? 20)));

  const filter: Record<string, unknown> = {};

  if (query.action) filter.action = query.action;
  if (query.targetType) filter.targetType = query.targetType;

  if (query.targetId) {
    if (!Types.ObjectId.isValid(query.targetId)) {
      throw new Error("Invalid target ID.");
    }
    filter.targetId = new Types.ObjectId(query.targetId);
  }

  if (query.actorId) {
    if (!Types.ObjectId.isValid(query.actorId)) {
      throw new Error("Invalid actor ID.");
    }
    filter.actorId = new Types.ObjectId(query.actorId);
  }

  if (query.from || query.to) {
    const createdAt: Record<string, Date> = {};

    if (query.from) {
      const from = new Date(query.from);
      if (Number.isNaN(from.getTime())) throw new Error("Invalid from date.");
      createdAt.$gte = from;
    }

    if (query.to) {
      const to = new Date(query.to);
      if (Number.isNaN(to.getTime())) throw new Error("Invalid to date.");
      if (/^\d{4}-\d{2}-\d{2}$/.test(query.to)) {
        to.setHours(23, 59, 59, 999);
      }
      createdAt.$lte = to;
    }

    filter.createdAt = createdAt;
  }

  const [logs, total] = await Promise.all([
    AuditLog.find(filter)
      .populate("actorId", "name email")
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    AuditLog.countDocuments(filter),
  ]);

  return {
    logs,
    pagination: {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit),
    },
  };
}

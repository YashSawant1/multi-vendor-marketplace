
import mongoose, { Schema, Types } from "mongoose";

export type AuditAction =
  | "USER_BLOCKED"
  | "USER_UNBLOCKED"
  | "USER_SUSPENDED"
  | "USER_REACTIVATED"
  | "SELLER_APPROVED"
  | "SELLER_REJECTED"
  | "SELLER_SUSPENDED"
  | "SELLER_REACTIVATED";

export interface IAuditLog extends mongoose.Document {
  actorId: Types.ObjectId;
  action: AuditAction;
  targetType: "USER" | "SELLER";
  targetId: Types.ObjectId;
  reason?: string;
  before?: Record<string, unknown>;
  after?: Record<string, unknown>;
  ipAddress?: string;
  userAgent?: string;
  createdAt: Date;
}

const auditLogSchema = new Schema<IAuditLog>(
  {
    actorId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    action: {
      type: String,
      enum: [
        "USER_BLOCKED",
        "USER_UNBLOCKED",
        "USER_SUSPENDED",
        "USER_REACTIVATED",
        "SELLER_APPROVED",
        "SELLER_REJECTED",
        "SELLER_SUSPENDED",
        "SELLER_REACTIVATED",
      ],
      required: true,
    },
    targetType: {
      type: String,
      enum: ["USER", "SELLER"],
      required: true,
    },
    targetId: {
      type: Schema.Types.ObjectId,
      required: true,
    },
    reason: { type: String, trim: true, maxlength: 1000 },
    before: { type: Schema.Types.Mixed },
    after: { type: Schema.Types.Mixed },
    ipAddress: { type: String },
    userAgent: { type: String, maxlength: 1000 },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

auditLogSchema.index({ actorId: 1, createdAt: -1 });
auditLogSchema.index({ targetType: 1, targetId: 1, createdAt: -1 });
auditLogSchema.index({ action: 1, createdAt: -1 });

export default mongoose.model<IAuditLog>("AuditLog", auditLogSchema);


import { Request, Response } from "express";
import {
  getAdminUserById,
  listAdminSellers,
  listAdminUsers,
  reviewSellerApplication,
  updateSellerStatus,
  updateUserStatus,
} from "./admin.service.js";
import { listAuditLogs } from "./audit-log.service.js";

interface RequestUser {
  userId?: string;
  _id?: string;
  id?: string;
  role?: "USER" | "SELLER" | "ADMIN";
}

function getAdminContext(req: Request) {
  const user = (req as Request & { user?: RequestUser }).user;

  if (!user) throw new Error("Authenticated user context is missing.");

  const userId = user.userId ?? user._id ?? user.id;

  if (!userId || user.role !== "ADMIN") {
    throw new Error("Administrator access is required.");
  }

  return {
    actorId: String(userId),
    ipAddress: req.ip,
    userAgent: req.get("user-agent"),
  };
}

function queryString(value: unknown): string | undefined {
  return typeof value === "string" ? value : undefined;
}

function queryNumber(value: unknown): number | undefined {
  if (value === undefined) return undefined;
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed < 1) {
    throw new Error("Pagination values must be positive integers.");
  }
  return parsed;
}

function sendError(res: Response, error: unknown) {
  const message =
    error instanceof Error ? error.message : "An unexpected error occurred.";

  const status =
    message.includes("not found")
      ? 404
      : message.includes("access is required") ||
          message.includes("Authenticated")
        ? 403
        : 400;

  return res.status(status).json({
    success: false,
    message,
  });
}

export async function adminListUsersController(
  req: Request,
  res: Response
) {
  try {
    getAdminContext(req);

    const result = await listAdminUsers({
      page: queryNumber(req.query.page),
      limit: queryNumber(req.query.limit),
      search: queryString(req.query.search),
      role: queryString(req.query.role),
      status: queryString(req.query.status),
    });

    return res.status(200).json({ success: true, data: result });
  } catch (error) {
    return sendError(res, error);
  }
}

export async function adminGetUserController(
  req: Request,
  res: Response
) {
  try {
    getAdminContext(req);

    const user = await getAdminUserById(String(req.params.userId));

    return res.status(200).json({ success: true, data: user });
  } catch (error) {
    return sendError(res, error);
  }
}

export async function adminUpdateUserStatusController(
  req: Request,
  res: Response
) {
  try {
    const context = getAdminContext(req);
    const status = String(req.body?.status ?? "");

    if (!["ACTIVE", "BLOCKED", "SUSPENDED"].includes(status)) {
      throw new Error("Status must be ACTIVE, BLOCKED or SUSPENDED.");
    }

    const result = await updateUserStatus(
      String(req.params.userId),
      status as "ACTIVE" | "BLOCKED" | "SUSPENDED",
      queryString(req.body?.reason),
      context
    );

    return res.status(200).json({
      success: true,
      message: "User status updated successfully.",
      data: result,
    });
  } catch (error) {
    return sendError(res, error);
  }
}

export async function adminListSellersController(
  req: Request,
  res: Response
) {
  try {
    getAdminContext(req);

    const result = await listAdminSellers({
      page: queryNumber(req.query.page),
      limit: queryNumber(req.query.limit),
      search: queryString(req.query.search),
      approvalStatus: queryString(req.query.approvalStatus),
    });

    return res.status(200).json({ success: true, data: result });
  } catch (error) {
    return sendError(res, error);
  }
}

export async function adminReviewSellerController(
  req: Request,
  res: Response
) {
  try {
    const context = getAdminContext(req);
    const decision = String(req.body?.decision ?? "");

    if (!["APPROVED", "REJECTED"].includes(decision)) {
      throw new Error("Decision must be APPROVED or REJECTED.");
    }

    const seller = await reviewSellerApplication({
      sellerId: String(req.params.sellerId),
      decision: decision as "APPROVED" | "REJECTED",
      reason: queryString(req.body?.reason),
      context,
    });

    return res.status(200).json({
      success: true,
      message: `Seller application ${decision.toLowerCase()}.`,
      data: seller,
    });
  } catch (error) {
    return sendError(res, error);
  }
}

export async function adminUpdateSellerStatusController(
  req: Request,
  res: Response
) {
  try {
    const context = getAdminContext(req);
    const status = String(req.body?.status ?? "");

    if (!["APPROVED", "SUSPENDED"].includes(status)) {
      throw new Error("Status must be APPROVED or SUSPENDED.");
    }

    const seller = await updateSellerStatus({
      sellerId: String(req.params.sellerId),
      status: status as "APPROVED" | "SUSPENDED",
      reason: queryString(req.body?.reason),
      context,
    });

    return res.status(200).json({
      success: true,
      message: "Seller status updated successfully.",
      data: seller,
    });
  } catch (error) {
    return sendError(res, error);
  }
}

export async function adminListAuditLogsController(
  req: Request,
  res: Response
) {
  try {
    getAdminContext(req);

    const result = await listAuditLogs({
      page: queryNumber(req.query.page),
      limit: queryNumber(req.query.limit),
      action: queryString(req.query.action),
      targetType: queryString(req.query.targetType) as
        | "USER"
        | "SELLER"
        | undefined,
      targetId: queryString(req.query.targetId),
      actorId: queryString(req.query.actorId),
      from: queryString(req.query.from),
      to: queryString(req.query.to),
    });

    return res.status(200).json({ success: true, data: result });
  } catch (error) {
    return sendError(res, error);
  }
}


import { Request, Response } from "express";
import {
  getAdminDashboard,
  getSellerDashboard,
  getSellerSalesReport,
} from "./analytics.service.js";
import { AnalyticsActor } from "./analytics.types.js";

interface RequestUser {
  userId?: string;
  _id?: string;
  id?: string;
  role?: "USER" | "SELLER" | "ADMIN";
}

interface AnalyticsRequestQuery {
  from?: string;
  to?: string;
  limit?: string;
}

function getActor(req: Request): AnalyticsActor {
  const user = (req as Request & {
    user?: RequestUser;
  }).user;

  const userId = user?.userId ?? user?._id ?? user?.id;

  if (!userId || !user?.role) {
    throw new Error("Authenticated user context is missing.");
  }

  return {
    userId: String(userId),
    role: user.role,
  };
}

function getAnalyticsQuery(req: Request): AnalyticsRequestQuery {
  const query = req.query as Record<string, unknown>;

  const from =
    typeof query.from === "string" ? query.from : undefined;

  const to =
    typeof query.to === "string" ? query.to : undefined;

  const limit =
    typeof query.limit === "string" ? query.limit : undefined;

  return { from, to, limit };
}

function handleError(res: Response, error: unknown) {
  const message =
    error instanceof Error
      ? error.message
      : "Analytics request failed.";

  const status =
    message.includes("not found")
      ? 404
      : message.includes("required") ||
          message.includes("Invalid") ||
          message.includes("cannot") ||
          message.includes("Limit")
        ? 400
        : 500;

  return res.status(status).json({
    success: false,
    message,
  });
}

export async function sellerDashboardController(
  req: Request,
  res: Response
) {
  try {
    const actor = getActor(req);

    if (actor.role !== "SELLER" && actor.role !== "ADMIN") {
      return res.status(403).json({
        success: false,
        message: "Seller access required.",
      });
    }

    const query = getAnalyticsQuery(req);

    const data = await getSellerDashboard(
      actor.userId,
      query
    );

    return res.status(200).json({
      success: true,
      data,
    });
  } catch (error) {
    return handleError(res, error);
  }
}

export async function sellerSalesReportController(
  req: Request,
  res: Response
) {
  try {
    const actor = getActor(req);

    if (actor.role !== "SELLER" && actor.role !== "ADMIN") {
      return res.status(403).json({
        success: false,
        message: "Seller access required.",
      });
    }

    const query = getAnalyticsQuery(req);

    const data = await getSellerSalesReport(
      actor.userId,
      query
    );

    return res.status(200).json({
      success: true,
      data,
    });
  } catch (error) {
    return handleError(res, error);
  }
}

export async function adminDashboardController(
  req: Request,
  res: Response
) {
  try {
    const actor = getActor(req);

    if (actor.role !== "ADMIN") {
      return res.status(403).json({
        success: false,
        message: "Administrator access required.",
      });
    }

    const query = getAnalyticsQuery(req);

    const data = await getAdminDashboard(query);

    return res.status(200).json({
      success: true,
      data,
    });
  } catch (error) {
    return handleError(res, error);
  }
}

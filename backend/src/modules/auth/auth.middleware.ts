import type { Request, Response, NextFunction } from "express";

import User from "../users/user.model.js";
import Seller from "../sellers/seller.model.js";
import { verifyAccessToken } from "./auth.service.js";

import type {
  AuthRole,
  AuthenticatedUser,
} from "./auth.types.js";

declare global {
  namespace Express {
    interface Request {
      user?: AuthenticatedUser;
    }
  }
}

export async function authenticate(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const authorization = req.headers.authorization;

    if (!authorization?.startsWith("Bearer ")) {
      res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
      return;
    }

    const token = authorization.slice(7);
    const payload = verifyAccessToken(token);

    const user = await User.findById(payload.sub).select(
      "_id role status"
    );

    if (!user || user.status !== "ACTIVE") {
      res.status(401).json({
        success: false,
        message: "User account is unavailable.",
      });
      return;
    }

    if (user.role !== payload.role) {
      res.status(401).json({
        success: false,
        message: "Invalid authentication token.",
      });
      return;
    }

    const authenticatedUser: AuthenticatedUser = {
      userId: user._id.toString(),
      role: user.role as AuthRole,
    };

    if (user.role === "SELLER") {
      const seller = await Seller.findOne({
        userId: user._id,
        approvalStatus: { $in: ["APPROVED", "PENDING"] },
      }).select("_id");

      if (seller) {
        authenticatedUser.sellerId = seller._id.toString();
      }
    }

    req.user = authenticatedUser;
    next();
  } catch {
    res.status(401).json({
      success: false,
      message: "Invalid or expired authentication token.",
    });
  }
}

export function authorize(...allowedRoles: AuthRole[]) {
  return (
    req: Request,
    res: Response,
    next: NextFunction
  ): void => {
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
      return;
    }

    if (!allowedRoles.includes(req.user.role)) {
      res.status(403).json({
        success: false,
        message: "You are not authorized.",
      });
      return;
    }

    next();
  };
}


export async function optionalAuthenticate(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  const authorization = req.headers.authorization;

  // No token: continue as an anonymous visitor.
  if (!authorization) {
    next();
    return;
  }

  // A supplied token must be valid.
  await authenticate(req, res, next);
}
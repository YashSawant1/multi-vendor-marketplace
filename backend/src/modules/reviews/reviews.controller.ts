
import { Request, Response } from "express";
import {
  createReview,
  deleteCustomerReview,
  getAdminReviews,
  getCustomerReviews,
  getProductReviews,
  moderateReview,
  updateCustomerReview,
} from "./reviews.service.js";
import {
  CreateReviewInput,
  ModerateReviewInput,
  ReviewActor,
  ReviewQuery,
  UpdateReviewInput,
} from "./reviews.types.js";

interface RequestUser {
  userId?: string;
  _id?: string;
  id?: string;
  role?: "USER" | "SELLER" | "ADMIN";
}


function getActor(req: Request): ReviewActor {
  const user = (req as Request & {
    user?: RequestUser;
  }).user;

  if (!user) {
    throw new Error("Authenticated user context is missing.");
  }

  const userId = user.userId ?? user._id ?? user.id;

  if (!userId || !user.role) {
    throw new Error("Authenticated user context is missing.");
  }

  return {
    userId: String(userId),
    role: user.role,
  };
}

function getQuery(req: Request): ReviewQuery & {
  status?: string;
} {
  const query = req.query as Record<string, unknown>;

  return {
    page: typeof query.page === "string" ? query.page : undefined,
    limit: typeof query.limit === "string" ? query.limit : undefined,
    sort: typeof query.sort === "string" ? query.sort : undefined,
    status:
      typeof query.status === "string" ? query.status : undefined,
  };
}

function handleError(res: Response, error: unknown) {
  const message =
    error instanceof Error
      ? error.message
      : "Review request failed.";

  const status =
    message.includes("not found")
      ? 404
      : message.includes("required") ||
          message.includes("Invalid") ||
          message.includes("must") ||
          message.includes("already") ||
          message.includes("cannot") ||
          message.includes("only") ||
          message.includes("At least")
        ? 400
        : 500;

  return res.status(status).json({
    success: false,
    message,
  });
}

export async function createReviewController(
  req: Request,
  res: Response
) {
  try {
    const actor = getActor(req);

    if (actor.role !== "USER") {
      return res.status(403).json({
        success: false,
        message: "Customer access required.",
      });
    }

    const review = await createReview(
      actor.userId,
      req.body as CreateReviewInput
    );

    return res.status(201).json({
      success: true,
      message: "Review submitted for moderation.",
      data: review,
    });
  } catch (error) {
    return handleError(res, error);
  }
}

export async function updateReviewController(
  req: Request,
  res: Response
) {
  try {
    const actor = getActor(req);

    if (actor.role !== "USER") {
      return res.status(403).json({
        success: false,
        message: "Customer access required.",
      });
    }

    const review = await updateCustomerReview(
      actor.userId,
      String(req.params.reviewId),
      req.body as UpdateReviewInput
    );

    return res.status(200).json({
      success: true,
      message: "Review updated and sent for moderation.",
      data: review,
    });
  } catch (error) {
    return handleError(res, error);
  }
}

export async function deleteReviewController(
  req: Request,
  res: Response
) {
  try {
    const actor = getActor(req);

    if (actor.role !== "USER") {
      return res.status(403).json({
        success: false,
        message: "Customer access required.",
      });
    }

    const data = await deleteCustomerReview(
      actor.userId,
      String(req.params.reviewId)
    );

    return res.status(200).json({
      success: true,
      data,
    });
  } catch (error) {
    return handleError(res, error);
  }
}

export async function productReviewsController(
  req: Request,
  res: Response
) {
  try {
    const data = await getProductReviews(
      String(req.params.productId),
      getQuery(req)
    );

    return res.status(200).json({
      success: true,
      data,
    });
  } catch (error) {
    return handleError(res, error);
  }
}

export async function customerReviewsController(
  req: Request,
  res: Response
) {
  try {
    const actor = getActor(req);

    if (actor.role !== "USER") {
      return res.status(403).json({
        success: false,
        message: "Customer access required.",
      });
    }

    const data = await getCustomerReviews(
      actor.userId,
      getQuery(req)
    );

    return res.status(200).json({
      success: true,
      data,
    });
  } catch (error) {
    return handleError(res, error);
  }
}

export async function adminReviewsController(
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

    const data = await getAdminReviews(getQuery(req));

    return res.status(200).json({
      success: true,
      data,
    });
  } catch (error) {
    return handleError(res, error);
  }
}

export async function moderateReviewController(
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

    const review = await moderateReview(
      actor.userId,
      String(req.params.reviewId),
      req.body as ModerateReviewInput
    );

    return res.status(200).json({
      success: true,
      message: "Review moderation completed.",
      data: review,
    });
  } catch (error) {
    return handleError(res, error);
  }
}

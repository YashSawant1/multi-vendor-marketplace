
import { Types } from "mongoose";
import Review from "./review.model.js";
import Order from "../orders/order.model.js";
import {
  CreateReviewInput,
  ModerateReviewInput,
  ReviewQuery,
  UpdateReviewInput,
} from "./reviews.types.js";
import {
  getReviewPagination,
  validateCreateReview,
  validateModeration,
  validateUpdateReview,
} from "./reviews.validation.js";

export async function createReview(
  userId: string,
  input: CreateReviewInput
) {
  if (!Types.ObjectId.isValid(userId)) {
    throw new Error("Invalid user ID.");
  }

  const validated = validateCreateReview(input);

  if (
    !Types.ObjectId.isValid(validated.productId) ||
    !Types.ObjectId.isValid(validated.orderId)
  ) {
    throw new Error("Invalid product or order ID.");
  }

  const order = await Order.findOne({
    _id: validated.orderId,
    userId: new Types.ObjectId(userId),
    paymentStatus: {
      $in: ["PAID", "PARTIALLY_REFUNDED"],
    },
    status: "DELIVERED",
    "items.productId": new Types.ObjectId(validated.productId),
  }).select("_id items");

  if (!order) {
    throw new Error(
      "You can review a product only after its order has been delivered."
    );
  }

  const existingReview = await Review.findOne({
    userId: new Types.ObjectId(userId),
    productId: new Types.ObjectId(validated.productId),
    orderId: new Types.ObjectId(validated.orderId),
  });

  if (existingReview) {
    throw new Error("You have already reviewed this product for this order.");
  }

  try {
    const review = await Review.create({
      productId: validated.productId,
      userId,
      orderId: validated.orderId,
      rating: validated.rating,
      title: validated.title,
      comment: validated.comment,
      verifiedPurchase: true,
      status: "PENDING",
    });

    return review;
  } catch (error: unknown) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === 11000
    ) {
      throw new Error(
        "You have already reviewed this product for this order."
      );
    }

    throw error;
  }
}

export async function updateCustomerReview(
  userId: string,
  reviewId: string,
  input: UpdateReviewInput
) {
  if (
    !Types.ObjectId.isValid(userId) ||
    !Types.ObjectId.isValid(reviewId)
  ) {
    throw new Error("Invalid user or review ID.");
  }

  const validated = validateUpdateReview(input);

  const review = await Review.findOne({
    _id: new Types.ObjectId(reviewId),
    userId: new Types.ObjectId(userId),
  });

  if (!review) {
    throw new Error("Review not found.");
  }

  if (review.status === "REJECTED") {
    throw new Error("A rejected review cannot be edited.");
  }

  if (validated.rating !== undefined) {
    review.rating = validated.rating;
  }

  if (validated.title !== undefined) {
    review.title = validated.title;
  }

  if (validated.comment !== undefined) {
    review.comment = validated.comment;
  }

  // Any edited review returns to moderation.
  review.status = "PENDING";
  review.moderatedBy = undefined;
  review.moderatedAt = undefined;
  review.moderationReason = undefined;

  await review.save();

  return review;
}

export async function deleteCustomerReview(
  userId: string,
  reviewId: string
) {
  if (
    !Types.ObjectId.isValid(userId) ||
    !Types.ObjectId.isValid(reviewId)
  ) {
    throw new Error("Invalid user or review ID.");
  }

  const review = await Review.findOneAndDelete({
    _id: new Types.ObjectId(reviewId),
    userId: new Types.ObjectId(userId),
  });

  if (!review) {
    throw new Error("Review not found.");
  }

  return {
    message: "Review deleted successfully.",
  };
}

export async function getProductReviews(
  productId: string,
  query: ReviewQuery
) {
  if (!Types.ObjectId.isValid(productId)) {
    throw new Error("Invalid product ID.");
  }

  const { page, limit, skip } = getReviewPagination(
    query.page,
    query.limit
  );

  const sort: Record<string, 1 | -1> =
    query.sort === "oldest"
        ? { createdAt: 1 }
        : query.sort === "highest"
        ? { rating: -1, createdAt: -1 }
        : query.sort === "lowest"
            ? { rating: 1, createdAt: -1 }
            : { createdAt: -1 };

  const filter = {
    productId: new Types.ObjectId(productId),
    status: "PUBLISHED",
  };

  const [reviews, total, ratingSummary] = await Promise.all([
    Review.find(filter)
      .populate("userId", "name profileImage")
      .sort(sort)
      .skip(skip)
      .limit(limit)
      .lean(),

    Review.countDocuments(filter),

    Review.aggregate([
      {
        $match: {
          productId: new Types.ObjectId(productId),
          status: "PUBLISHED",
        },
      },
      {
        $group: {
          _id: null,
          averageRating: {
            $avg: "$rating",
          },
          totalReviews: {
            $sum: 1,
          },
          oneStar: {
            $sum: {
              $cond: [{ $eq: ["$rating", 1] }, 1, 0],
            },
          },
          twoStar: {
            $sum: {
              $cond: [{ $eq: ["$rating", 2] }, 1, 0],
            },
          },
          threeStar: {
            $sum: {
              $cond: [{ $eq: ["$rating", 3] }, 1, 0],
            },
          },
          fourStar: {
            $sum: {
              $cond: [{ $eq: ["$rating", 4] }, 1, 0],
            },
          },
          fiveStar: {
            $sum: {
              $cond: [{ $eq: ["$rating", 5] }, 1, 0],
            },
          },
        },
      },
    ]),
  ]);

  const summary = ratingSummary[0] ?? {
    averageRating: 0,
    totalReviews: 0,
    oneStar: 0,
    twoStar: 0,
    threeStar: 0,
    fourStar: 0,
    fiveStar: 0,
  };

  return {
    productId,
    summary: {
      averageRating: Number(
        (summary.averageRating ?? 0).toFixed(2)
      ),
      totalReviews: summary.totalReviews,
      ratingDistribution: {
        1: summary.oneStar,
        2: summary.twoStar,
        3: summary.threeStar,
        4: summary.fourStar,
        5: summary.fiveStar,
      },
    },
    reviews,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
}

export async function getCustomerReviews(
  userId: string,
  query: ReviewQuery
) {
  if (!Types.ObjectId.isValid(userId)) {
    throw new Error("Invalid user ID.");
  }

  const { page, limit, skip } = getReviewPagination(
    query.page,
    query.limit
  );

  const filter = {
    userId: new Types.ObjectId(userId),
  };

  const [reviews, total] = await Promise.all([
    Review.find(filter)
      .populate("productId", "name slug images")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),

    Review.countDocuments(filter),
  ]);

  return {
    reviews,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
}

export async function moderateReview(
  adminId: string,
  reviewId: string,
  input: ModerateReviewInput
) {
  if (
    !Types.ObjectId.isValid(adminId) ||
    !Types.ObjectId.isValid(reviewId)
  ) {
    throw new Error("Invalid admin or review ID.");
  }

  const validated = validateModeration(input);

  const review = await Review.findById(reviewId);

  if (!review) {
    throw new Error("Review not found.");
  }

  review.status = validated.status;
  review.moderatedBy = new Types.ObjectId(adminId);
  review.moderatedAt = new Date();
  review.moderationReason = validated.moderationReason;

  await review.save();

  return review;
}

export async function getAdminReviews(
  query: ReviewQuery & { status?: string }
) {
  const { page, limit, skip } = getReviewPagination(
    query.page,
    query.limit
  );

  const allowedStatuses = [
    "PENDING",
    "PUBLISHED",
    "REJECTED",
  ];

  if (
    query.status &&
    !allowedStatuses.includes(query.status)
  ) {
    throw new Error("Invalid review status filter.");
  }

  const filter = query.status
    ? { status: query.status }
    : {};

  const [reviews, total] = await Promise.all([
    Review.find(filter)
      .populate("userId", "name email")
      .populate("productId", "name slug")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),

    Review.countDocuments(filter),
  ]);

  return {
    reviews,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
}
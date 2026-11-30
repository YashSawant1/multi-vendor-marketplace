
import {
  CreateReviewInput,
  ModerateReviewInput,
  UpdateReviewInput,
} from "./reviews.types.js";

function validateText(
  value: unknown,
  field: string,
  min: number,
  max: number
): string {
  if (typeof value !== "string") {
    throw new Error(`${field} must be a string.`);
  }

  const trimmed = value.trim();

  if (trimmed.length < min || trimmed.length > max) {
    throw new Error(
      `${field} must contain between ${min} and ${max} characters.`
    );
  }

  return trimmed;
}

function validateRating(value: unknown): number {
  const rating = Number(value);

  if (
    !Number.isInteger(rating) ||
    rating < 1 ||
    rating > 5
  ) {
    throw new Error("Rating must be a whole number between 1 and 5.");
  }

  return rating;
}

export function validateCreateReview(
  input: CreateReviewInput
): CreateReviewInput {
  if (!input.productId || !input.orderId) {
    throw new Error("Product ID and order ID are required.");
  }

  return {
    productId: input.productId,
    orderId: input.orderId,
    rating: validateRating(input.rating),
    title: validateText(input.title, "Title", 3, 120),
    comment: validateText(input.comment, "Comment", 10, 3000),
  };
}

export function validateUpdateReview(
  input: UpdateReviewInput
): UpdateReviewInput {
  const result: UpdateReviewInput = {};

  if (input.rating !== undefined) {
    result.rating = validateRating(input.rating);
  }

  if (input.title !== undefined) {
    result.title = validateText(input.title, "Title", 3, 120);
  }

  if (input.comment !== undefined) {
    result.comment = validateText(
      input.comment,
      "Comment",
      10,
      3000
    );
  }

  if (Object.keys(result).length === 0) {
    throw new Error("At least one review field must be provided.");
  }

  return result;
}

export function validateModeration(
  input: ModerateReviewInput
): ModerateReviewInput {
  if (!["PUBLISHED", "REJECTED"].includes(input.status)) {
    throw new Error("Invalid review moderation status.");
  }

  return {
    status: input.status,
    moderationReason:
      input.moderationReason === undefined
        ? undefined
        : validateText(
            input.moderationReason,
            "Moderation reason",
            3,
            500
          ),
  };
}

export function getReviewPagination(
  pageValue?: string,
  limitValue?: string
) {
  const page = Number(pageValue ?? 1);
  const limit = Number(limitValue ?? 10);

  if (!Number.isInteger(page) || page < 1) {
    throw new Error("Page must be a positive integer.");
  }

  if (
    !Number.isInteger(limit) ||
    limit < 1 ||
    limit > 50
  ) {
    throw new Error("Review limit must be between 1 and 50.");
  }

  return {
    page,
    limit,
    skip: (page - 1) * limit,
  };
}

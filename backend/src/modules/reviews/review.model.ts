
import mongoose, { Document, Schema, Types } from "mongoose";

export type ReviewStatus =
  | "PENDING"
  | "PUBLISHED"
  | "REJECTED";

export interface IReview extends Document {
  productId: Types.ObjectId;
  userId: Types.ObjectId;
  orderId: Types.ObjectId;
  rating: number;
  title: string;
  comment: string;
  status: ReviewStatus;
  verifiedPurchase: boolean;
  helpfulCount: number;
  moderatedBy?: Types.ObjectId;
  moderatedAt?: Date;
  moderationReason?: string;
  createdAt: Date;
  updatedAt: Date;
}

const reviewSchema = new Schema<IReview>(
  {
    productId: {
      type: Schema.Types.ObjectId,
      ref: "Product",
      required: true,
    },
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    orderId: {
      type: Schema.Types.ObjectId,
      ref: "Order",
      required: true,
    },
    rating: {
      type: Number,
      required: true,
      min: 1,
      max: 5,
      validate: {
        validator: Number.isInteger,
        message: "Rating must be a whole number between 1 and 5.",
      },
    },
    title: {
      type: String,
      required: true,
      trim: true,
      minlength: 3,
      maxlength: 120,
    },
    comment: {
      type: String,
      required: true,
      trim: true,
      minlength: 10,
      maxlength: 3000,
    },
    status: {
      type: String,
      enum: ["PENDING", "PUBLISHED", "REJECTED"],
      default: "PENDING",
      index: true,
    },
    verifiedPurchase: {
      type: Boolean,
      default: true,
    },
    helpfulCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    moderatedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
    },
    moderatedAt: Date,
    moderationReason: {
      type: String,
      trim: true,
      maxlength: 500,
    },
  },
  {
    timestamps: true,
  }
);

// One review per customer, product, and order.
reviewSchema.index(
  {
    userId: 1,
    productId: 1,
    orderId: 1,
  },
  {
    unique: true,
  }
);

reviewSchema.index({
  productId: 1,
  status: 1,
  createdAt: -1,
});

reviewSchema.index({
  userId: 1,
  createdAt: -1,
});

const Review =
  mongoose.models.Review ||
  mongoose.model<IReview>("Review", reviewSchema);

export default Review;


import mongoose, { Document, Schema } from "mongoose";

export type ProductApprovalStatus =
  | "DRAFT"
  | "PENDING_APPROVAL"
  | "APPROVED"
  | "REJECTED"
  | "SUSPENDED"
  | "ARCHIVED";

export interface IProduct extends Document {
  sellerId: mongoose.Types.ObjectId;
  categoryId: mongoose.Types.ObjectId;

  name: string;
  slug: string;
  description: string;
  brand?: string;
  sku: string;

  mrp: number;
  sellingPrice: number;

  stockQuantity: number;

  images: mongoose.Types.ObjectId[];

  approvalStatus: ProductApprovalStatus;

  rejectionReason?: string;

  isActive: boolean;

  createdAt: Date;
  updatedAt: Date;
}

const productSchema = new Schema<IProduct>(
  {
    sellerId: {
      type: Schema.Types.ObjectId,
      ref: "SellerProfile",
      required: true,
    },

    categoryId: {
      type: Schema.Types.ObjectId,
      ref: "Category",
      required: true,
    },

    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 3,
      maxlength: 200,
    },

    slug: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
      unique: true,
    },

    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 10000,
    },

    brand: {
      type: String,
      trim: true,
      maxlength: 100,
    },

    sku: {
      type: String,
      required: true,
      uppercase: true,
      trim: true,
    },

    mrp: {
      type: Number,
      required: true,
      min: 0,
    },

    sellingPrice: {
      type: Number,
      required: true,
      min: 0,
    },

    stockQuantity: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
    },

    images: [
      {
        type: Schema.Types.ObjectId,
        ref: "MediaAsset",
      },
    ],

    approvalStatus: {
      type: String,
      enum: [
        "DRAFT",
        "PENDING_APPROVAL",
        "APPROVED",
        "REJECTED",
        "SUSPENDED",
        "ARCHIVED",
      ],
      default: "DRAFT",
    },

    rejectionReason: {
      type: String,
      trim: true,
    },

    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

// A seller cannot reuse their own SKU.
productSchema.index(
  { sellerId: 1, sku: 1 },
  { unique: true }
);

// Useful for category-based product browsing.
productSchema.index({
  categoryId: 1,
  approvalStatus: 1,
  isActive: 1,
});

// Useful for seller dashboard.
productSchema.index({
  sellerId: 1,
  createdAt: -1,  //newest to oldest
});

productSchema.index({
  approvalStatus: 1,
  isActive: 1,
  sellerId: 1,
  sellingPrice: 1,
  createdAt: -1,
});

productSchema.index({
  approvalStatus: 1,
  isActive: 1,
  categoryId: 1,
  sellingPrice: 1,
});

const Product = mongoose.model<IProduct>(
  "Product",
  productSchema
);

export default Product;

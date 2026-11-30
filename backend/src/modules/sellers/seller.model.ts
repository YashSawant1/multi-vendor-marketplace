
import mongoose, { Document, Schema } from "mongoose";

export type SellerApprovalStatus =
  | "PENDING"
  | "APPROVED"
  | "REJECTED"
  | "SUSPENDED";

interface IBusinessAddress {
  addressLine1: string;
  addressLine2?: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
}

export interface ISeller extends Document {
  userId: mongoose.Types.ObjectId;

  storeName: string;
  storeDescription?: string;

  businessEmail?: string;
  businessPhone?: string;
  gstin?: string;

  approvalStatus: SellerApprovalStatus;
  rejectionReason?: string;

  businessAddress: IBusinessAddress;

  approvedAt?: Date;
  approvedBy?: mongoose.Types.ObjectId;

  createdAt: Date;
  updatedAt: Date;
}

const sellerSchema = new Schema<ISeller>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },

    storeName: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 100,
    },

    storeDescription: {
      type: String,
      trim: true,
      maxlength: 1000,
    },

    businessEmail: {
      type: String,
      lowercase: true,
      trim: true,
    },

    businessPhone: {
      type: String,
      trim: true,
    },

    gstin: {
      type: String,
      uppercase: true,
      trim: true,
    },

    approvalStatus: {
      type: String,
      enum: ["PENDING", "APPROVED", "REJECTED", "SUSPENDED"],
      default: "PENDING",
    },

    rejectionReason: {
      type: String,
      trim: true,
    },

    businessAddress: {
      addressLine1: {
        type: String,
        required: true,
        trim: true,
      },

      addressLine2: {
        type: String,
        trim: true,
      },

      city: {
        type: String,
        required: true,
        trim: true,
      },

      state: {
        type: String,
        required: true,
        trim: true,
      },

      postalCode: {
        type: String,
        required: true,
        trim: true,
      },

      country: {
        type: String,
        required: true,
        trim: true,
      },
    },

    approvedAt: Date,

approvedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
    },
  },
  {
    timestamps: true,
  }
);

const Seller = mongoose.model<ISeller>(
  "SellerProfile",
  sellerSchema
);

export default Seller;
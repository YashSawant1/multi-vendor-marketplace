
import mongoose, { Document, Schema } from "mongoose";

export type MediaVisibility = "PUBLIC" | "PRIVATE";

export type MediaStatus =
  | "PENDING"
  | "READY"
  | "FAILED"
  | "DELETED";

export interface IMediaAsset extends Document {
  originalName: string;

  storageProvider: "S3";

  bucket: string;
  key: string;
  region: string;

  mimeType: string;
  sizeBytes: number;

  visibility: MediaVisibility;
  status: MediaStatus;

  uploadedBy: mongoose.Types.ObjectId;

  createdAt: Date;
  updatedAt: Date;
}

const mediaSchema = new Schema<IMediaAsset>(
  {
    originalName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 255,
    },

    storageProvider: {
      type: String,
      enum: ["S3"],
      default: "S3",
      required: true,
    },

    bucket: {
      type: String,
      required: true,
    },

    key: {
      type: String,
      required: true,
      unique: true,
    },

    region: {
      type: String,
      required: true,
    },

    mimeType: {
      type: String,
      required: true,
    },

    sizeBytes: {
      type: Number,
      required: true,
      min: 1,
    },

    visibility: {
      type: String,
      enum: ["PUBLIC", "PRIVATE"],
      default: "PUBLIC",
    },

    status: {
      type: String,
      enum: ["PENDING", "READY", "FAILED", "DELETED"],
      default: "PENDING",
    },

    uploadedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

// An S3 object key must be unique within its bucket.
mediaSchema.index(
  { bucket: 1, key: 1 },
  { unique: true }
);

// Useful for finding files uploaded by a particular user.
mediaSchema.index({
  uploadedBy: 1,
  createdAt: -1,
});

const MediaAsset = mongoose.model<IMediaAsset>(
  "MediaAsset",
  mediaSchema
);

export default MediaAsset;

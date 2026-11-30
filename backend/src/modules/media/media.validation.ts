
import mongoose from "mongoose";
import type { CreateMediaUploadInput } from "./media.types.js";

const ALLOWED_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
];

const ALLOWED_PRIVATE_TYPES = [
  ...ALLOWED_IMAGE_TYPES,
  "application/pdf",
];

export function validateCreateMediaUpload(
  input: unknown
): CreateMediaUploadInput {
  if (!input || typeof input !== "object") {
    throw new Error("Invalid upload request");
  }

  const data = input as Record<string, unknown>;

  if (
    typeof data.originalName !== "string" ||
    !data.originalName.trim() ||
    data.originalName.length > 255
  ) {
    throw new Error("A valid originalName is required");
  }

  if (typeof data.mimeType !== "string") {
    throw new Error("A valid mimeType is required");
  }

  if (
    typeof data.sizeBytes !== "number" ||
    !Number.isInteger(data.sizeBytes) ||
    data.sizeBytes < 1
  ) {
    throw new Error("A valid file size is required");
  }

  if (
    data.visibility !== "PUBLIC" &&
    data.visibility !== "PRIVATE"
  ) {
    throw new Error("Visibility must be PUBLIC or PRIVATE");
  }

  const allowedTypes =
    data.visibility === "PUBLIC"
      ? ALLOWED_IMAGE_TYPES
      : ALLOWED_PRIVATE_TYPES;

  if (!allowedTypes.includes(data.mimeType)) {
    throw new Error("This file type is not allowed");
  }

  const maxSize =
    data.mimeType === "application/pdf"
      ? 20 * 1024 * 1024
      : 10 * 1024 * 1024;

  if (data.sizeBytes > maxSize) {
    throw new Error(
      `File size exceeds the ${maxSize / (1024 * 1024)} MB limit`
    );
  }

  return {
    originalName: data.originalName.trim(),
    mimeType: data.mimeType,
    sizeBytes: data.sizeBytes,
    visibility: data.visibility,
  };
}

export function validateMediaId(mediaId: string): void {
  if (!mongoose.Types.ObjectId.isValid(mediaId)) {
    throw new Error("Invalid media ID");
  }
}

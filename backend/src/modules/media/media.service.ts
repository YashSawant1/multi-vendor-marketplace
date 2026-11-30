
import {
  DeleteObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";

import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { randomUUID } from "node:crypto";
import path from "node:path";
import mongoose from "mongoose";

import MediaAsset from "./media.model.js";
import type {
  CreateMediaUploadInput,
  MediaAccessResult,
  MediaActor,
  MediaUploadResult,
} from "./media.types.js";

let s3Client: S3Client | null = null;

function getS3Configuration() {
  const region = process.env.AWS_REGION;
  const bucket = process.env.AWS_S3_BUCKET;
  if (!region || !bucket) {
    throw new Error("AWS_REGION and AWS_S3_BUCKET must be configured for media operations.");
  }
  if (!s3Client) s3Client = new S3Client({ region });
  return { region, bucket, client: s3Client };
}

const UPLOAD_URL_EXPIRY = 300;
const PRIVATE_URL_EXPIRY = 300;

function sanitizeFileName(fileName: string): string {
  return path
    .basename(fileName)
    .replace(/[^a-zA-Z0-9._-]/g, "_")
    .slice(0, 200);
}

function getFileExtension(fileName: string): string {
  return path.extname(fileName).toLowerCase();
}

function canManageMedia(
  media: { uploadedBy: mongoose.Types.ObjectId },
  actor: MediaActor
): boolean {
  return (
    actor.role === "ADMIN" ||
    media.uploadedBy.toString() === actor.userId
  );
}

export async function createMediaUpload(
  input: CreateMediaUploadInput,
  actor: MediaActor
): Promise<MediaUploadResult> {
  const { region, bucket, client } = getS3Configuration();
  const safeName = sanitizeFileName(input.originalName);
  const extension = getFileExtension(safeName);

  const key = [
    input.visibility.toLowerCase(),
    actor.userId,
    `${randomUUID()}${extension}`,
  ].join("/");

  const media = await MediaAsset.create({
    originalName: input.originalName,
    storageProvider: "S3",
    bucket,
    key,
    region,
    mimeType: input.mimeType,
    sizeBytes: input.sizeBytes,
    visibility: input.visibility,
    status: "PENDING",
    uploadedBy: new mongoose.Types.ObjectId(actor.userId),
  });

  try {
    const command = new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      ContentType: input.mimeType,
      ContentLength: input.sizeBytes,
      Metadata: {
        mediaid: media._id.toString(),
      },
    });

    const uploadUrl = await getSignedUrl(client, command, {
      expiresIn: UPLOAD_URL_EXPIRY,
    });

    return {
      mediaId: media._id.toString(),
      uploadUrl,
      method: "PUT",
      headers: {
        "Content-Type": input.mimeType,
      },
      expiresIn: UPLOAD_URL_EXPIRY,
    };
  } catch (error) {
    media.status = "FAILED";
    await media.save();
    throw error;
  }
}

export async function completeMediaUpload(
  mediaId: string,
  actor: MediaActor
) {
  const media = await MediaAsset.findById(mediaId);

  if (!media || media.status !== "PENDING") {
    throw new Error("Pending media upload not found");
  }

  if (!canManageMedia(media, actor)) {
    throw new Error("You are not allowed to complete this upload");
  }

  try {
    const head = await getS3Configuration().client.send(
      new HeadObjectCommand({
        Bucket: media.bucket,
        Key: media.key,
      })
    );

    if (head.ContentLength !== media.sizeBytes) {
      throw new Error("Uploaded file size does not match");
    }

    if (head.ContentType !== media.mimeType) {
      throw new Error("Uploaded file type does not match");
    }

    if (head.Metadata?.mediaid !== media._id.toString()) {
      throw new Error("Uploaded object metadata does not match");
    }

    media.status = "READY";
    await media.save();

    return {
      mediaId: media._id.toString(),
      originalName: media.originalName,
      mimeType: media.mimeType,
      sizeBytes: media.sizeBytes,
      visibility: media.visibility,
      status: media.status,
    };
  } catch (error) {
    media.status = "FAILED";
    await media.save();
    throw error;
  }
}

export async function getMediaAccess(
  mediaId: string,
  actor?: MediaActor
): Promise<MediaAccessResult> {
  const media = await MediaAsset.findById(mediaId);

  if (!media || media.status !== "READY") {
    throw new Error("Media not found");
  }

  if (media.visibility === "PUBLIC") {
    const baseUrl = process.env.S3_PUBLIC_BASE_URL;

    if (!baseUrl) {
      throw new Error("S3_PUBLIC_BASE_URL is not configured");
    }

    return {
      url: `${baseUrl.replace(/\/$/, "")}/${media.key
        .split("/")
        .map(encodeURIComponent)
        .join("/")}`,
      expiresIn: null,
    };
  }

  if (!actor || !canManageMedia(media, actor)) {
    throw new Error("You are not allowed to access this media");
  }

  const command = new GetObjectCommand({
    Bucket: media.bucket,
    Key: media.key,
  });

  const url = await getSignedUrl(getS3Configuration().client, command, {
    expiresIn: PRIVATE_URL_EXPIRY,
  });

  return {
    url,
    expiresIn: PRIVATE_URL_EXPIRY,
  };
}

export async function deleteMedia(
  mediaId: string,
  actor: MediaActor
) {
  const media = await MediaAsset.findById(mediaId);

  if (!media || media.status === "DELETED") {
    throw new Error("Media not found");
  }

  if (!canManageMedia(media, actor)) {
    throw new Error("You are not allowed to delete this media");
  }

  await getS3Configuration().client.send(
    new DeleteObjectCommand({
      Bucket: media.bucket,
      Key: media.key,
    })
  );

  media.status = "DELETED";
  await media.save();

  return {
    mediaId: media._id.toString(),
    status: media.status,
  };
}

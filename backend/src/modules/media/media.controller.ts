
import type { Request, Response } from "express";

import {
  completeMediaUpload,
  createMediaUpload,
  deleteMedia,
  getMediaAccess,
} from "./media.service.js";

import {
  validateCreateMediaUpload,
  validateMediaId,
} from "./media.validation.js";

import type { MediaActor } from "./media.types.js";

function getActor(req: Request): MediaActor {
  if (!req.user) {
    throw new Error("Authentication required");
  }

  return {
    userId: req.user.userId,
    role: req.user.role,
  };
}

function sendError(res: Response, error: unknown) {
  const message =
    error instanceof Error ? error.message : "Something went wrong";

  let status = 500;

  if (message === "Authentication required") {
    status = 401;
  } else if (message.toLowerCase().includes("not allowed")) {
    status = 403;
  } else if (message.toLowerCase().includes("not found")) {
    status = 404;
  } else if (
    message.toLowerCase().includes("invalid") ||
    message.toLowerCase().includes("required") ||
    message.toLowerCase().includes("must") ||
    message.toLowerCase().includes("exceeds") ||
    message.toLowerCase().includes("not match")
  ) {
    status = 400;
  }

  return res.status(status).json({
    success: false,
    message,
  });
}

export async function createMediaUploadController(
  req: Request,
  res: Response
) {
  try {
    const input = validateCreateMediaUpload(req.body);
    const result = await createMediaUpload(input, getActor(req));

    return res.status(201).json({
      success: true,
      message: "Upload URL created",
      data: result,
    });
  } catch (error) {
    return sendError(res, error);
  }
}

export async function completeMediaUploadController(
  req: Request,
  res: Response
) {
  try {
    const mediaId = req.params.mediaId as string;
    validateMediaId(mediaId);

    const result = await completeMediaUpload(
      mediaId,
      getActor(req)
    );

    return res.status(200).json({
      success: true,
      message: "Media uploaded successfully",
      data: result,
    });
  } catch (error) {
    return sendError(res, error);
  }
}

export async function getMediaAccessController(
  req: Request,
  res: Response
) {
  try {
    const mediaId = req.params.mediaId as string;
    validateMediaId(mediaId);

    const actor = req.user ? getActor(req) : undefined;
    const result = await getMediaAccess(mediaId, actor);

    return res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    return sendError(res, error);
  }
}

export async function deleteMediaController(
  req: Request,
  res: Response
) {
  try {
    const mediaId = req.params.mediaId as string;
    validateMediaId(mediaId);

    const result = await deleteMedia(mediaId, getActor(req));

    return res.status(200).json({
      success: true,
      message: "Media deleted successfully",
      data: result,
    });
  } catch (error) {
    return sendError(res, error);
  }
}

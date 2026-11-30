
import type { Request, Response } from "express";

import {
  changeMyPassword,
  deactivateMyAccount,
  getMyProfile,
  updateMyProfile,
} from "./user.service.js";

import {
  validateChangePassword,
  validateUpdateProfile,
} from "./user.validation.js";

function getUserId(req: Request): string {
  if (!req.user?.userId) {
    throw new Error("Authentication required");
  }

  return req.user.userId;
}

function handleError(res: Response, error: unknown) {
  const message =
    error instanceof Error ? error.message : "Something went wrong";

  const status =
    message.includes("not found") ? 404 :
    message.includes("already registered") ||
    message.includes("incorrect") ? 409 :
    message.includes("Authentication") ? 401 :
    message.includes("required") ||
    message.includes("Invalid") ||
    message.includes("must") ||
    message.includes("characters") ||
    message.includes("cannot be updated") ||
    message.includes("does not have a password") ? 400 : 500;

  return res.status(status).json({
    success: false,
    message,
  });
}

export async function getMyProfileController(
  req: Request,
  res: Response
) {
  try {
    const result = await getMyProfile(getUserId(req));

    return res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    return handleError(res, error);
  }
}

export async function updateMyProfileController(
  req: Request,
  res: Response
) {
  try {
    const input = validateUpdateProfile(req.body);

    const result = await updateMyProfile(
      getUserId(req),
      input
    );

    return res.status(200).json({
      success: true,
      message: "Profile updated successfully",
      data: result,
    });
  } catch (error) {
    return handleError(res, error);
  }
}

export async function changeMyPasswordController(
  req: Request,
  res: Response
) {
  try {
    const input = validateChangePassword(req.body);

    const result = await changeMyPassword(
      getUserId(req),
      input
    );

    return res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    return handleError(res, error);
  }
}

export async function deactivateMyAccountController(
  req: Request,
  res: Response
) {
  try {
    const result = await deactivateMyAccount(getUserId(req));

    return res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    return handleError(res, error);
  }
}

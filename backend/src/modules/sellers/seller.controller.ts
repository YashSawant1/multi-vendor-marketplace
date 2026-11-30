
import type { Request, Response } from "express";

import {
  createSellerApplication,
  getMySellerApplication,
  updateSellerApplication,
  getApprovedSellerProfile,
} from "./seller.service.js";

import {
  validateCreateSeller,
  validateUpdateSeller,
} from "./seller.validation.js";

import type { SellerActor } from "./seller.types.js";

function getActor(req: Request): SellerActor {
  const user = req.user;

  if (!user) {
    throw new Error("Authentication required.");
  }

  return {
    userId: user.userId,
    role: user.role,
    sellerId: user.sellerId,
  };
}

function handleError(res: Response, error: unknown): void {
  const message =
    error instanceof Error
      ? error.message
      : "An unexpected error occurred.";

  let status = 400;

  if (message === "Authentication required.") {
    status = 401;
  } else if (
    message === "Seller application not found." ||
    message === "Approved seller profile not found."
  ) {
    status = 404;
  } else if (
    message === "Only customer accounts can apply to become sellers."
  ) {
    status = 403;
  } else if (
    message === "A seller application already exists for this account."
  ) {
    status = 409;
  }

  res.status(status).json({
    success: false,
    message,
  });
}

export async function createSellerApplicationController(
  req: Request,
  res: Response
): Promise<void> {
  try {
    const actor = getActor(req);

    validateCreateSeller(req.body);

    const seller = await createSellerApplication(
      actor,
      req.body
    );

    res.status(201).json({
      success: true,
      message: "Seller application submitted successfully.",
      data: seller,
    });
  } catch (error) {
    handleError(res, error);
  }
}

export async function mySellerApplicationController(
  req: Request,
  res: Response
): Promise<void> {
  try {
    const actor = getActor(req);

    const seller = await getMySellerApplication(actor);

    res.status(200).json({
      success: true,
      data: seller,
    });
  } catch (error) {
    handleError(res, error);
  }
}

export async function updateSellerApplicationController(
  req: Request,
  res: Response
): Promise<void> {
  try {
    const actor = getActor(req);

    validateUpdateSeller(req.body);

    const seller = await updateSellerApplication(
      actor,
      req.body
    );

    res.status(200).json({
      success: true,
      message: "Seller application updated successfully.",
      data: seller,
    });
  } catch (error) {
    handleError(res, error);
  }
}

export async function approvedSellerProfileController(
  req: Request,
  res: Response
): Promise<void> {
  try {
    const actor = getActor(req);

    const seller = await getApprovedSellerProfile(actor);

    res.status(200).json({
      success: true,
      data: seller,
    });
  } catch (error) {
    handleError(res, error);
  }
}

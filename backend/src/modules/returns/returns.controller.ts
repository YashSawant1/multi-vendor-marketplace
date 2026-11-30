
import type { Request, Response } from "express";

import {
  createReturnRequest,
  reviewReturnRequest,
  updateReturnReceipt,
  processReturnRefund,
  cancelReturnRequest,
  getCustomerReturns,
  getSellerReturns,
} from "./returns.service.js";

import type { ReturnActor } from "./returns.types.js";

function getActor(req: Request): ReturnActor {
  const user = req.user;

  if (!user?.userId || !user.role) {
    throw new Error("Authentication required.");
  }

  return {
    userId: user.userId,
    role: user.role,
    sellerId: user.sellerId,
  };
}

function handleControllerError(
  res: Response,
  error: unknown,
  fallbackMessage: string
): void {
  const message =
    error instanceof Error ? error.message : fallbackMessage;

  const status = message === "Authentication required." ? 401 : 400;

  res.status(status).json({
    success: false,
    message,
  });
}

export const createReturnController = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const actor = getActor(req);
    const result = await createReturnRequest(actor, req.body);

    res.status(201).json({
      success: true,
      message: "Return request submitted successfully.",
      data: result,
    });
  } catch (error) {
    handleControllerError(
      res,
      error,
      "Unable to create return."
    );
  }
};

export const reviewReturnController = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const actor = getActor(req);

    const result = await reviewReturnRequest(
      actor,
      String(req.params.returnId),
      req.body
    );

    res.status(200).json({
      success: true,
      message: "Return request reviewed successfully.",
      data: result,
    });
  } catch (error) {
    handleControllerError(
      res,
      error,
      "Unable to review return."
    );
  }
};

export const updateReturnReceiptController = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const actor = getActor(req);

    const { status, notes } = req.body as {
      status: "PICKUP_SCHEDULED" | "RECEIVED";
      notes?: string;
    };

    if (
      status !== "PICKUP_SCHEDULED" &&
      status !== "RECEIVED"
    ) {
      res.status(400).json({
        success: false,
        message: "Invalid return receipt status.",
      });
      return;
    }

    const result = await updateReturnReceipt(
      actor,
      String(req.params.returnId),
      status,
      notes
    );

    res.status(200).json({
      success: true,
      message: "Return status updated successfully.",
      data: result,
    });
  } catch (error) {
    handleControllerError(
      res,
      error,
      "Unable to update return."
    );
  }
};

export const processReturnRefundController = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const actor = getActor(req);

    const { adminNotes } = req.body as {
      adminNotes?: string;
    };

    const result = await processReturnRefund(
      actor,
      String(req.params.returnId),
      adminNotes
    );

    res.status(200).json({
      success: true,
      message: "Stripe refund submitted.",
      data: result,
    });
  } catch (error) {
    handleControllerError(
      res,
      error,
      "Unable to process refund."
    );
  }
};

export const cancelReturnController = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const actor = getActor(req);

    const result = await cancelReturnRequest(
      actor.userId,
      String(req.params.returnId)
    );

    res.status(200).json({
      success: true,
      message: "Return request cancelled.",
      data: result,
    });
  } catch (error) {
    handleControllerError(
      res,
      error,
      "Unable to cancel return."
    );
  }
};

export const customerReturnsController = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const actor = getActor(req);

    const result = await getCustomerReturns(actor.userId);

    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    handleControllerError(
      res,
      error,
      "Unable to get returns."
    );
  }
};

export const sellerReturnsController = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const actor = getActor(req);

    const result = await getSellerReturns(actor);

    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    handleControllerError(
      res,
      error,
      "Unable to get returns."
    );
  }
};


import type { Request, Response } from "express";

import {
  getUserNotifications,
  markNotificationAsRead,
  markAllNotificationsAsRead,
  deleteNotification,
  getNotificationPreferences,
  updateNotificationPreferences,
} from "./notification.service.js";

import type { UpdateNotificationPreferencesInput } from "./notification.types.js";

function getUserId(req: Request): string {
  const userId = req.user?.userId;

  if (!userId) {
    throw new Error("Authentication required.");
  }

  return userId;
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

export const listNotificationsController = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const userId = getUserId(req);

    const page = Number(req.query.page || 1);
    const limit = Number(req.query.limit || 20);

    if (
      !Number.isInteger(page) ||
      !Number.isInteger(limit) ||
      page < 1 ||
      limit < 1 ||
      limit > 100
    ) {
      res.status(400).json({
        success: false,
        message: "Invalid pagination parameters.",
      });
      return;
    }

    const unreadOnly = req.query.unreadOnly === "true";

    const result = await getUserNotifications(
      userId,
      page,
      limit,
      unreadOnly
    );

    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    handleControllerError(
      res,
      error,
      "Unable to get notifications."
    );
  }
};

export const markNotificationReadController = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const result = await markNotificationAsRead(
      getUserId(req),
      String(req.params.notificationId)
    );

    res.status(200).json({
      success: true,
      message: "Notification marked as read.",
      data: result,
    });
  } catch (error) {
    handleControllerError(
      res,
      error,
      "Unable to update notification."
    );
  }
};

export const markAllNotificationsReadController = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const result = await markAllNotificationsAsRead(
      getUserId(req)
    );

    res.status(200).json({
      success: true,
      message: "All notifications marked as read.",
      data: result,
    });
  } catch (error) {
    handleControllerError(
      res,
      error,
      "Unable to update notifications."
    );
  }
};

export const deleteNotificationController = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const result = await deleteNotification(
      getUserId(req),
      String(req.params.notificationId)
    );

    res.status(200).json({
      success: true,
      message: "Notification deleted.",
      data: result,
    });
  } catch (error) {
    handleControllerError(
      res,
      error,
      "Unable to delete notification."
    );
  }
};

export const getNotificationPreferencesController = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const result = await getNotificationPreferences(
      getUserId(req)
    );

    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    handleControllerError(
      res,
      error,
      "Unable to get notification preferences."
    );
  }
};

export const updateNotificationPreferencesController = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const result = await updateNotificationPreferences(
      getUserId(req),
      req.body as UpdateNotificationPreferencesInput
    );

    res.status(200).json({
      success: true,
      message: "Notification preferences updated.",
      data: result,
    });
  } catch (error) {
    handleControllerError(
      res,
      error,
      "Unable to update notification preferences."
    );
  }
};

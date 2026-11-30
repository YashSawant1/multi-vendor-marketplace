
import { Types } from "mongoose";

import Notification from "./notification.model.js";
import NotificationPreference from "./notification-preference.model.js";
import User from "../users/user.model.js";

import { sendNotificationEmail } from "./email.service.js";

import type {
  CreateNotificationInput,
  UpdateNotificationPreferencesInput,
} from "./notification.types.js";

const preferenceFieldByType: Record<string, string> = {
  ORDER: "orderUpdates",
  PAYMENT: "paymentUpdates",
  SHIPPING: "shippingUpdates",
  RETURN: "returnUpdates",
  REFUND: "returnUpdates",
};

export const createNotification = async (
  input: CreateNotificationInput
) => {
  if (!Types.ObjectId.isValid(input.userId)) {
    throw new Error("Invalid notification recipient");
  }

  const [user, preferences] = await Promise.all([
    User.findById(input.userId).select("email name status"),
    NotificationPreference.findOne({ userId: input.userId }),
  ]);

  if (!user || user.status !== "ACTIVE") {
    throw new Error("Notification recipient is unavailable");
  }

  const preferenceField = preferenceFieldByType[input.type];
  const categoryEnabled = preferenceField
    ? preferences?.get(preferenceField) !== false
    : true;

  let notification = null;

  if (preferences?.inAppEnabled !== false) {
    notification = await Notification.create({
      userId: input.userId,
      type: input.type,
      title: input.title,
      message: input.message,
      data: input.data,
    });
  }

  let emailResult: {
    sent: boolean;
    reason?: string;
  } = { sent: false, reason: "Email notifications disabled" };

  if (
    input.sendEmail !== false &&
    preferences?.emailEnabled !== false &&
    categoryEnabled &&
    user.email
  ) {
    try {
      emailResult = await sendNotificationEmail({
        to: user.email,
        title: input.title,
        message: input.message,
      });
    } catch (error) {
      console.error("Notification email failed:", error);

      emailResult = {
        sent: false,
        reason: "Email delivery failed",
      };
    }
  }

  return {
    notification,
    emailResult,
  };
};

export const getUserNotifications = async (
  userId: string,
  page = 1,
  limit = 20,
  unreadOnly = false
) => {
  const safePage = Math.max(1, Math.floor(page));
  const safeLimit = Math.min(50, Math.max(1, Math.floor(limit)));

  const filter: Record<string, unknown> = { userId };

  if (unreadOnly) {
    filter.isRead = false;
  }

  const [notifications, total, unreadCount] = await Promise.all([
    Notification.find(filter)
      .sort({ createdAt: -1 })
      .skip((safePage - 1) * safeLimit)
      .limit(safeLimit)
      .lean(),

    Notification.countDocuments(filter),

    Notification.countDocuments({
      userId,
      isRead: false,
    }),
  ]);

  return {
    notifications,
    pagination: {
      page: safePage,
      limit: safeLimit,
      total,
      totalPages: Math.ceil(total / safeLimit),
    },
    unreadCount,
  };
};

export const markNotificationAsRead = async (
  userId: string,
  notificationId: string
) => {
  if (!Types.ObjectId.isValid(notificationId)) {
    throw new Error("Invalid notification ID");
  }

  const notification = await Notification.findOneAndUpdate(
    {
      _id: notificationId,
      userId,
    },
    {
      $set: {
        isRead: true,
        readAt: new Date(),
      },
    },
    { returnDocument: "after" }
  );

  if (!notification) {
    throw new Error("Notification not found");
  }

  return notification;
};

export const markAllNotificationsAsRead = async (
  userId: string
) => {
  const result = await Notification.updateMany(
    {
      userId,
      isRead: false,
    },
    {
      $set: {
        isRead: true,
        readAt: new Date(),
      },
    }
  );

  return {
    modifiedCount: result.modifiedCount,
  };
};

export const deleteNotification = async (
  userId: string,
  notificationId: string
) => {
  if (!Types.ObjectId.isValid(notificationId)) {
    throw new Error("Invalid notification ID");
  }

  const result = await Notification.findOneAndDelete({
    _id: notificationId,
    userId,
  });

  if (!result) {
    throw new Error("Notification not found");
  }

  return { deleted: true };
};

export const getNotificationPreferences = async (
  userId: string
) => {
  return NotificationPreference.findOneAndUpdate(
    { userId },
    {
      $setOnInsert: { userId },
    },
    {
      upsert: true,
      returnDocument: "after",
      setDefaultsOnInsert: true,
    }
  );
};

export const updateNotificationPreferences = async (
  userId: string,
  input: UpdateNotificationPreferencesInput
) => {
  const allowedFields = [
    "inAppEnabled",
    "emailEnabled",
    "orderUpdates",
    "paymentUpdates",
    "shippingUpdates",
    "returnUpdates",
    "promotionalEmails",
  ] as const;

  const updates: Record<string, boolean> = {};

  for (const field of allowedFields) {
    const value = input[field];

    if (value !== undefined) {
      if (typeof value !== "boolean") {
        throw new Error(`${field} must be a boolean`);
      }

      updates[field] = value;
    }
  }

  if (Object.keys(updates).length === 0) {
    throw new Error("Provide at least one preference to update");
  }

  return NotificationPreference.findOneAndUpdate(
    { userId },
    {
      $set: updates,
      $setOnInsert: { userId },
    },
    {
      upsert: true,
      returnDocument: "after",
      runValidators: true,
      setDefaultsOnInsert: true,
    }
  );
};

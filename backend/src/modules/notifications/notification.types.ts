
import type { NotificationType } from "./notification.model.js";

export interface CreateNotificationInput {
  userId: string;
  type: NotificationType;
  title: string;
  message: string;
  data?: Record<string, unknown>;
  sendEmail?: boolean;
}

export interface NotificationActor {
  userId: string;
  role: "USER" | "SELLER" | "ADMIN";
}

export interface UpdateNotificationPreferencesInput {
  inAppEnabled?: boolean;
  emailEnabled?: boolean;
  orderUpdates?: boolean;
  paymentUpdates?: boolean;
  shippingUpdates?: boolean;
  returnUpdates?: boolean;
  promotionalEmails?: boolean;
}

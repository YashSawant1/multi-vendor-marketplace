
import { Router } from "express";

import {
  listNotificationsController,
  markNotificationReadController,
  markAllNotificationsReadController,
  deleteNotificationController,
  getNotificationPreferencesController,
  updateNotificationPreferencesController,
} from "./notification.controller.js";

import { authenticate } from "../auth/auth.middleware.js";

const router = Router();

// All notification operations require authentication.
router.use(authenticate);

router.get("/", listNotificationsController);

router.patch("/read-all", markAllNotificationsReadController);

router.patch(
  "/:notificationId/read",
  markNotificationReadController
);

router.delete(
  "/:notificationId",
  deleteNotificationController
);

router.get(
  "/preferences",
  getNotificationPreferencesController
);

router.patch(
  "/preferences",
  updateNotificationPreferencesController
);

export default router;


import cron, { ScheduledTask } from "node-cron";

import {
  releaseExpiredReservations,
} from "./inventory-expiry.service.js";

let expiryTask: ScheduledTask | null = null;
let isRunning = false;

export const startInventoryExpiryScheduler = () => {
  // Prevent duplicate scheduler registration.
  if (expiryTask) {
    console.log(
      "Inventory expiry scheduler is already running."
    );
    return;
  }

  expiryTask = cron.schedule("* * * * *", async () => {
    // Prevent overlapping executions.
    if (isRunning) {
      console.log(
        "Previous inventory expiry execution is still running. Skipping."
      );
      return;
    }

    isRunning = true;

    try {
      console.log(
        "[Inventory Expiry] Checking expired reservations..."
      );

      const result = await releaseExpiredReservations();

      console.log(
        "[Inventory Expiry] Processing completed:",
        result
      );
    } catch (error) {
      console.error(
        "[Inventory Expiry] Worker failed:",
        error
      );
    } finally {
      isRunning = false;
    }
  });

  console.log(
    "Inventory expiry scheduler started (every minute)."
  );
};

export const stopInventoryExpiryScheduler = async () => {
  if (!expiryTask) {
    return;
  }

  expiryTask.stop();
  expiryTask = null;

  // Wait for an active execution before shutting down.
  while (isRunning) {
    await new Promise((resolve) => setTimeout(resolve, 100));
  }

  console.log("Inventory expiry scheduler stopped.");
};


import InventoryReservation from "./inventory-reservation.model.js";
import {
  releaseInventoryReservation,
} from "./inventory-reservation.service.js";

const BATCH_SIZE = 100;
const MAX_BATCHES_PER_RUN = 10;

export const releaseExpiredReservations = async () => {
  let checkedCount = 0;
  let releasedCount = 0;
  let alreadyProcessedCount = 0;
  let failedCount = 0;

  for (
    let batchNumber = 0;
    batchNumber < MAX_BATCHES_PER_RUN;
    batchNumber++
  ) {
    const now = new Date();

    const expiredReservations = await InventoryReservation.find({
      status: "ACTIVE",
      expiresAt: { $lte: now },
    })
      .select("_id")
      .sort({ expiresAt: 1 })
      .limit(BATCH_SIZE)
      .lean();

    if (expiredReservations.length === 0) {
      break;
    }

    checkedCount += expiredReservations.length;

    for (const reservation of expiredReservations) {
      try {
        const result = await releaseInventoryReservation(
          reservation._id
        );

        if (result.status === "RELEASED") {
          releasedCount++;
        } else {
          // Another operation may have confirmed or released it.
          alreadyProcessedCount++;
        }
      } catch (error) {
        failedCount++;

        console.error(
          `[Inventory Expiry] Failed reservation ${reservation._id}:`,
          error
        );
      }
    }

    if (expiredReservations.length < BATCH_SIZE) {
      break;
    }
  }

  const remainingExpiredCount =
    await InventoryReservation.countDocuments({
      status: "ACTIVE",
      expiresAt: { $lte: new Date() },
    });

  return {
    checkedCount,
    releasedCount,
    alreadyProcessedCount,
    failedCount,
    remainingExpiredCount,
  };
};

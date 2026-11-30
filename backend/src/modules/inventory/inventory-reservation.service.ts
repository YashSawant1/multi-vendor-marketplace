
import mongoose, { Types } from "mongoose";

import Inventory from "./inventory.model.js";
import InventoryReservation from "./inventory-reservation.model.js";
import Product from "../products/product.model.js";

const RESERVATION_DURATION_MINUTES = 35;

interface ReserveInventoryInput {
  userId: Types.ObjectId;
  productId: Types.ObjectId;
  quantity: number;
}

export const reserveInventory = async ({
  userId,
  productId,
  quantity,
}: ReserveInventoryInput) => {
  if (
    !Number.isSafeInteger(quantity) ||
    quantity <= 0
  ) {
    throw new Error("Quantity must be a positive integer.");
  }

  const session = await mongoose.startSession();

  try {
    const reservation = await session.withTransaction(async () => {
      const inventory = await Inventory.findOneAndUpdate(
        {
          productId,
          $expr: {
            $gte: [
              {
                $subtract: [
                  "$totalQuantity",
                  "$reservedQuantity",
                ],
              },
              quantity,
            ],
          },
        },
        {
          $inc: {
            reservedQuantity: quantity,
          },
        },
        {
          session,
          returnDocument: "after",
        }
      );

      if (!inventory) {
        throw new Error("Insufficient stock available.");
      }

      const expiresAt = new Date(
        Date.now() +
          RESERVATION_DURATION_MINUTES * 60 * 1000
      );

      const [createdReservation] =
        await InventoryReservation.create(
          [
            {
              userId,
              productId,
              inventoryId: inventory._id,
              quantity,
              status: "ACTIVE",
              expiresAt,
            },
          ],
          { session }
        );

      return createdReservation;
    });

    if (!reservation) {
      throw new Error("Reservation could not be created.");
    }

    return reservation;
  } finally {
    await session.endSession();
  }
};

export const confirmInventoryReservation = async (
  reservationId: Types.ObjectId
) => {
  const session = await mongoose.startSession();

  try {
    const reservation = await session.withTransaction(async () => {
      const now = new Date();

      const updatedReservation =
        await InventoryReservation.findOneAndUpdate(
          {
            _id: reservationId,
            status: "ACTIVE",
            expiresAt: { $gt: now },
          },
          {
            $set: {
              status: "CONFIRMED",
              confirmedAt: now,
            },
          },
          {
            session,
            returnDocument: "after",
          }
        );

      if (!updatedReservation) {
        const existingReservation =
          await InventoryReservation.findById(
            reservationId
          ).session(session);

        if (!existingReservation) {
          throw new Error("Reservation not found.");
        }

        // A repeated confirmation must not deduct stock again.
        if (existingReservation.status === "CONFIRMED") {
          return existingReservation;
        }

        if (existingReservation.status === "RELEASED") {
          throw new Error(
            "Released reservation cannot be confirmed."
          );
        }

        throw new Error(
          "Reservation is inactive or has expired."
        );
      }

      // Deduct reserved and total inventory quantities.
      const inventory = await Inventory.findOneAndUpdate(
        {
          _id: updatedReservation.inventoryId,
          reservedQuantity: {
            $gte: updatedReservation.quantity,
          },
          totalQuantity: {
            $gte: updatedReservation.quantity,
          },
        },
        {
          $inc: {
            reservedQuantity: -updatedReservation.quantity,
            totalQuantity: -updatedReservation.quantity,
          },
        },
        {
          session,
          returnDocument: "after",
        }
      );

      if (!inventory) {
        throw new Error("Inventory confirmation failed.");
      }

      // Keep Product.stockQuantity synchronized with inventory.
      const product = await Product.findOneAndUpdate(
        {
          _id: updatedReservation.productId,
          stockQuantity: {
            $gte: updatedReservation.quantity,
          },
        },
        {
          $inc: {
            stockQuantity: -updatedReservation.quantity,
          },
        },
        {
          session,
          returnDocument: "after",
        }
      );

      if (!product) {
        throw new Error(
          "Product stock synchronization failed. Check product and inventory stock quantities."
        );
      }

      return updatedReservation;
    });

    if (!reservation) {
      throw new Error("Reservation confirmation failed.");
    }

    return reservation;
  } finally {
    await session.endSession();
  }
};

export const releaseInventoryReservation = async (
  reservationId: Types.ObjectId
) => {
  const session = await mongoose.startSession();

  try {
    const reservation = await session.withTransaction(async () => {
      const updatedReservation =
        await InventoryReservation.findOneAndUpdate(
          {
            _id: reservationId,
            status: "ACTIVE",
          },
          {
            $set: {
              status: "RELEASED",
              releasedAt: new Date(),
            },
          },
          {
            session,
            returnDocument: "after",
          }
        );

      if (!updatedReservation) {
        const existingReservation =
          await InventoryReservation.findById(
            reservationId
          ).session(session);

        if (!existingReservation) {
          throw new Error("Reservation not found.");
        }

        // A repeated release must not decrement stock again.
        if (existingReservation.status === "RELEASED") {
          return existingReservation;
        }

        if (existingReservation.status === "CONFIRMED") {
          throw new Error(
            "Confirmed reservation cannot be released."
          );
        }

        throw new Error(
          "Reservation could not be released."
        );
      }

      // Return reserved stock to available inventory.
      const inventory = await Inventory.findOneAndUpdate(
        {
          _id: updatedReservation.inventoryId,
          reservedQuantity: {
            $gte: updatedReservation.quantity,
          },
        },
        {
          $inc: {
            reservedQuantity: -updatedReservation.quantity,
          },
        },
        {
          session,
          returnDocument: "after",
        }
      );

      if (!inventory) {
        throw new Error("Inventory release failed.");
      }

      return updatedReservation;
    });

    if (!reservation) {
      throw new Error("Reservation release failed.");
    }

    return reservation;
  } finally {
    await session.endSession();
  }
};


import mongoose, { Document, Schema } from "mongoose";

// Reservation lifecycle states
export type ReservationStatus =
  | "ACTIVE"
  | "CONFIRMED"
  | "RELEASED";

// Individual product reservation
export interface IInventoryReservation extends Document {
  userId: mongoose.Types.ObjectId;
  productId: mongoose.Types.ObjectId;
  inventoryId: mongoose.Types.ObjectId;

  orderId?: mongoose.Types.ObjectId;

  quantity: number;

  status: ReservationStatus;

  expiresAt: Date;
  confirmedAt?: Date;
  releasedAt?: Date;

  createdAt: Date;
  updatedAt: Date;
}

// Reservation schema
const inventoryReservationSchema =
  new Schema<IInventoryReservation>(
    {
      userId: {
        type: Schema.Types.ObjectId,
        ref: "User",
        required: true,
      },

      productId: {
        type: Schema.Types.ObjectId,
        ref: "Product",
        required: true,
      },

      inventoryId: {
        type: Schema.Types.ObjectId,
        ref: "Inventory",
        required: true,
      },

      orderId: {
        type: Schema.Types.ObjectId,
        ref: "Order",
      },

      quantity: {
        type: Number,
        required: true,
        min: 1,
        validate: {
          validator: Number.isInteger,
          message: "Reservation quantity must be a whole number.",
        },
      },

      status: {
        type: String,
        enum: ["ACTIVE", "CONFIRMED", "RELEASED"],
        default: "ACTIVE",
        required: true,
      },

      expiresAt: {
        type: Date,
        required: true,
      },

      confirmedAt: {
        type: Date,
      },

      releasedAt: {
        type: Date,
      },
    },
    {
      timestamps: true,
    }
  );

// Find active reservations for an inventory record
inventoryReservationSchema.index({
  inventoryId: 1,
  status: 1,
  expiresAt: 1,
});

// Retrieve a customer's reservation history
inventoryReservationSchema.index({
  userId: 1,
  createdAt: -1,
});

// Find reservations associated with an order
inventoryReservationSchema.index({
  orderId: 1,
});

const InventoryReservation =
  mongoose.model<IInventoryReservation>(
    "InventoryReservation",
    inventoryReservationSchema
  );

export default InventoryReservation;


import mongoose, { Document, Schema } from "mongoose";

// Inventory information for a product
export interface IInventory extends Document {
  productId: mongoose.Types.ObjectId;
  sellerId: mongoose.Types.ObjectId;

  totalQuantity: number;
  reservedQuantity: number;

  lowStockThreshold: number;

  createdAt: Date;
  updatedAt: Date;
}

const inventorySchema = new Schema<IInventory>(
  {
    productId: {
      type: Schema.Types.ObjectId,
      ref: "Product",
      required: true,
    },

    sellerId: {
      type: Schema.Types.ObjectId,
      ref: "SellerProfile",
      required: true,
    },

    totalQuantity: {
      type: Number,
      required: true,
      min: 0,
      default: 0,
      validate: {
        validator: Number.isSafeInteger,
        message: "Total quantity must be a valid whole number.",
      },
    },

    reservedQuantity: {
      type: Number,
      required: true,
      min: 0,
      default: 0,
      validate: {
        validator: Number.isSafeInteger,
        message: "Reserved quantity must be a valid whole number.",
      },
    },

    lowStockThreshold: {
      type: Number,
      required: true,
      min: 0,
      default: 5,
      validate: {
        validator: Number.isSafeInteger,
        message: "Low stock threshold must be a valid whole number.",
      },
    },
  },
  {
    timestamps: true,
  }
);

// Prevent reserved stock from exceeding total stock.
inventorySchema.pre("validate", function () {
  if (this.reservedQuantity > this.totalQuantity) {
    this.invalidate(
      "reservedQuantity",
      "Reserved quantity cannot exceed total quantity."
    );
  }
});

// One inventory record per product.
inventorySchema.index(
  { productId: 1 },
  { unique: true }
);

// Seller inventory lookup.
inventorySchema.index({
  sellerId: 1,
  updatedAt: -1,
});

const Inventory = mongoose.model<IInventory>(
  "Inventory",
  inventorySchema
);

export default Inventory;


import mongoose, { Document, Schema } from "mongoose";

// One individual product inside the cart
export interface ICartItem {
  productId: mongoose.Types.ObjectId;
  quantity: number;
  addedAt: Date;
}

// Complete cart belonging to a customer
export interface ICart extends Document {
  userId: mongoose.Types.ObjectId;
  items: ICartItem[];

  createdAt: Date;
  updatedAt: Date;
}

// Schema for individual cart items
const cartItemSchema = new Schema<ICartItem>(
  {
    productId: {
      type: Schema.Types.ObjectId,
      ref: "Product",
      required: true,
    },

    quantity: {
      type: Number,
      required: true,
      min: 1,
      default: 1,
      validate: {
        validator: Number.isInteger,
        message: "Quantity must be a whole number.",
      },
    },

    addedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    _id: false,
  }
);

// Main cart schema
const cartSchema = new Schema<ICart>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    items: {
      type: [cartItemSchema],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

// One cart per customer
cartSchema.index(
  { userId: 1 },
  { unique: true }
);

const Cart = mongoose.model<ICart>("Cart", cartSchema);

export default Cart;

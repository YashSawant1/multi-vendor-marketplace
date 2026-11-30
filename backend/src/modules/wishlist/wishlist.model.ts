
import mongoose, { Document, Schema } from "mongoose";

// One product saved in the wishlist
export interface IWishlistItem {
  productId: mongoose.Types.ObjectId;
  addedAt: Date;
}

// Complete wishlist belonging to one customer
export interface IWishlist extends Document {
  userId: mongoose.Types.ObjectId;
  products: IWishlistItem[];

  createdAt: Date;
  updatedAt: Date;
}

// Schema for individual wishlist products
const wishlistItemSchema = new Schema<IWishlistItem>(
  {
    productId: {
      type: Schema.Types.ObjectId,
      ref: "Product",
      required: true,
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

// Main wishlist schema
const wishlistSchema = new Schema<IWishlist>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    products: {
      type: [wishlistItemSchema],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

// One wishlist per customer
wishlistSchema.index(
  { userId: 1 },
  { unique: true }
);

const Wishlist = mongoose.model<IWishlist>(
  "Wishlist",
  wishlistSchema
);

export default Wishlist;

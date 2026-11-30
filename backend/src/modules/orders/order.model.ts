
import mongoose, { Schema, Types } from "mongoose";

// 1. Product information saved at purchase time
interface IOrderItem {
  productId: Types.ObjectId;
  sellerId: Types.ObjectId;

  productName: string;
  sku: string;
  productImage?: string;

  sellerStoreName: string;

  unitPrice: number;
  mrp: number;
  quantity: number;

  lineSubtotal: number;
  discount: number;
}

// 2. Address snapshot
interface IOrderAddress {
  fullName: string;
  phone: string;

  addressLine1: string;
  addressLine2?: string;

  city: string;
  state: string;
  postalCode: string;
  country: string;
}

// 3. Order pricing
interface IOrderPricing {
  subtotal: number;
  discount: number;
  shippingFee: number;
  tax: number;
  grandTotal: number;
}

// 4. Complete order
export interface IOrder extends mongoose.Document {
  orderNumber: string;

  userId: Types.ObjectId;

  items: IOrderItem[];

  shippingAddress: IOrderAddress;
  billingAddress: IOrderAddress;

  pricing: IOrderPricing;

  reservationIds: Types.ObjectId[];

  status:
    | "PENDING_PAYMENT"
    | "CONFIRMED"
    | "PROCESSING"
    | "SHIPPED"
    | "DELIVERED"
    | "CANCELLED";

  paymentStatus:
    | "PENDING"
    | "PAID"
    | "FAILED"
    | "PARTIALLY_REFUNDED"
    | "REFUNDED";

  currency: string;

  createdAt: Date;
  updatedAt: Date;
}

// 5. Product snapshot schema
const orderItemSchema = new Schema<IOrderItem>(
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

    productName: {
      type: String,
      required: true,
      trim: true,
    },

    sku: {
      type: String,
      required: true,
    },

    productImage: {
      type: String,
    },

    sellerStoreName: {
      type: String,
      required: true,
    },

    unitPrice: {
      type: Number,
      required: true,
      min: 0,
    },

    mrp: {
      type: Number,
      required: true,
      min: 0,
    },

    quantity: {
      type: Number,
      required: true,
      min: 1,
    },

    lineSubtotal: {
      type: Number,
      required: true,
      min: 0,
    },

    discount: {
      type: Number,
      required: true,
      min: 0,
    },
  },
  { _id: false }
);

// 6. Address schema
const orderAddressSchema = new Schema<IOrderAddress>(
  {
    fullName: { type: String, required: true },
    phone: { type: String, required: true },

    addressLine1: { type: String, required: true },
    addressLine2: { type: String },

    city: { type: String, required: true },
    state: { type: String, required: true },
    postalCode: { type: String, required: true },
    country: { type: String, required: true },
  },
  { _id: false }
);

// 7. Pricing schema
const orderPricingSchema = new Schema<IOrderPricing>(
  {
    subtotal: { type: Number, required: true, min: 0 },
    discount: { type: Number, required: true, min: 0 },
    shippingFee: { type: Number, required: true, min: 0 },
    tax: { type: Number, required: true, min: 0 },
    grandTotal: { type: Number, required: true, min: 0 },
  },
  { _id: false }
);

// 8. Main order schema
const orderSchema = new Schema<IOrder>(
  {
    orderNumber: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },

    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    items: {
      type: [orderItemSchema],
      required: true,
      validate: {
        validator: (items: IOrderItem[]) => items.length > 0,
        message: "An order must contain at least one item.",
      },
    },

    shippingAddress: {
      type: orderAddressSchema,
      required: true,
    },

    billingAddress: {
      type: orderAddressSchema,
      required: true,
    },

    pricing: {
      type: orderPricingSchema,
      required: true,
    },

    reservationIds: [
      {
        type: Schema.Types.ObjectId,
        ref: "InventoryReservation",
      },
    ],

    status: {
      type: String,
      enum: [
        "PENDING_PAYMENT",
        "CONFIRMED",
        "PROCESSING",
        "SHIPPED",
        "DELIVERED",
        "CANCELLED",
      ],
      default: "PENDING_PAYMENT",
    },

    paymentStatus: {
      type: String,
      enum: [
        "PENDING",
        "PAID",
        "FAILED",
        "PARTIALLY_REFUNDED",
        "REFUNDED",
      ],
      default: "PENDING",
    },

    currency: {
      type: String,
      default: "INR",
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

// 9. Query indexes
orderSchema.index({ userId: 1, createdAt: -1 });
orderSchema.index({ status: 1, createdAt: -1 });
orderSchema.index({ "items.sellerId": 1, createdAt: -1 });

const Order = mongoose.model<IOrder>("Order", orderSchema);

export default Order;

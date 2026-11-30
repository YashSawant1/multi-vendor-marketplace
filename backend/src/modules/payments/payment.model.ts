
import mongoose, {
  Document,
  Schema,
  Types,
} from "mongoose";

export type PaymentStatus =
  | "CREATED"
  | "PROCESSING"
  | "SUCCEEDED"
  | "FAILED"
  | "REFUNDED";

export interface IPayment extends Document {
  orderId: Types.ObjectId;
  userId: Types.ObjectId;
  provider: "STRIPE";
  stripeCheckoutSessionId?: string;
  stripePaymentIntentId?: string;
  amountPaise: number;
  currency: string;
  status: PaymentStatus;
  paidAt?: Date;
  failureReason?: string;
  createdAt: Date;
  updatedAt: Date;
}

const paymentSchema = new Schema<IPayment>(
  {
    orderId: {
      type: Schema.Types.ObjectId,
      ref: "Order",
      required: true,
    },
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    provider: {
      type: String,
      enum: ["STRIPE"],
      default: "STRIPE",
      required: true,
    },
    stripeCheckoutSessionId: {
      type: String,
      trim: true,
    },
    stripePaymentIntentId: {
      type: String,
      trim: true,
    },
    amountPaise: {
      type: Number,
      required: true,
      min: 1,
      validate: {
        validator: Number.isSafeInteger,
        message: "Payment amount must be a safe integer in paise.",
      },
    },
    currency: {
      type: String,
      default: "inr",
      lowercase: true,
      trim: true,
      required: true,
      enum: ["inr"],
    },
    status: {
      type: String,
      enum: [
        "CREATED",
        "PROCESSING",
        "SUCCEEDED",
        "FAILED",
        "REFUNDED",
      ],
      default: "CREATED",
      required: true,
    },
    paidAt: Date,
    failureReason: {
      type: String,
      maxlength: 2000,
    },
  },
  {
    timestamps: true,
  }
);

// Payment history for an order.
paymentSchema.index({
  orderId: 1,
  createdAt: -1,
});

// Unique Stripe Checkout Session.
paymentSchema.index(
  { stripeCheckoutSessionId: 1 },
  { unique: true, sparse: true }
);

// Unique Stripe Payment Intent.
paymentSchema.index(
  { stripePaymentIntentId: 1 },
  { unique: true, sparse: true }
);

// Customer payment history.
paymentSchema.index({
  userId: 1,
  createdAt: -1,
});

// Payment reconciliation.
paymentSchema.index({
  status: 1,
  createdAt: -1,
});

export default mongoose.model<IPayment>(
  "Payment",
  paymentSchema
);

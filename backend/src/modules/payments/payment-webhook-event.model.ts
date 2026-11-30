
import mongoose, {
  Document,
  Schema,
  Types,
} from "mongoose";

export type PaymentWebhookEventStatus =
  | "PROCESSING"
  | "PROCESSED"
  | "FAILED";

export interface IPaymentWebhookEvent extends Document {
  provider: "STRIPE";
  eventId: string;
  eventType: string;
  status: PaymentWebhookEventStatus;
  error?: string;
  processedAt?: Date;
  processingStartedAt?: Date;
  attempts: number;
  createdAt: Date;
  updatedAt: Date;
}

const paymentWebhookEventSchema =
  new Schema<IPaymentWebhookEvent>(
    {
      provider: {
        type: String,
        enum: ["STRIPE"],
        default: "STRIPE",
        required: true,
      },

      eventId: {
        type: String,
        required: true,
        trim: true,
      },

      eventType: {
        type: String,
        required: true,
        trim: true,
      },

      status: {
        type: String,
        enum: ["PROCESSING", "PROCESSED", "FAILED"],
        default: "PROCESSING",
        required: true,
      },

      error: {
        type: String,
        maxlength: 2000,
      },

      processedAt: Date,

      processingStartedAt: Date,

      attempts: {
        type: Number,
        default: 1,
        min: 1,
      },
    },
    {
      timestamps: true,
    }
  );

paymentWebhookEventSchema.index(
  {
    provider: 1,
    eventId: 1,
  },
  {
    unique: true,
  }
);

paymentWebhookEventSchema.index({
  status: 1,
  processingStartedAt: 1,
});

paymentWebhookEventSchema.index({
  createdAt: -1,
});

export default mongoose.model<IPaymentWebhookEvent>(
  "PaymentWebhookEvent",
  paymentWebhookEventSchema
);

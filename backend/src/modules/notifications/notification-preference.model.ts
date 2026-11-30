
import mongoose, { Schema, Types, Document } from "mongoose";

export interface INotificationPreference extends Document {
  userId: Types.ObjectId;
  inAppEnabled: boolean;
  emailEnabled: boolean;
  orderUpdates: boolean;
  paymentUpdates: boolean;
  shippingUpdates: boolean;
  returnUpdates: boolean;
  promotionalEmails: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const notificationPreferenceSchema =
  new Schema<INotificationPreference>(
    {
      userId: {
        type: Schema.Types.ObjectId,
        ref: "User",
        required: true,
      },
      inAppEnabled: { type: Boolean, default: true },
      emailEnabled: { type: Boolean, default: true },
      orderUpdates: { type: Boolean, default: true },
      paymentUpdates: { type: Boolean, default: true },
      shippingUpdates: { type: Boolean, default: true },
      returnUpdates: { type: Boolean, default: true },
      promotionalEmails: { type: Boolean, default: false },
    },
    { timestamps: true }
  );

notificationPreferenceSchema.index({ userId: 1 }, { unique: true });

export default mongoose.model<INotificationPreference>(
  "NotificationPreference",
  notificationPreferenceSchema
);

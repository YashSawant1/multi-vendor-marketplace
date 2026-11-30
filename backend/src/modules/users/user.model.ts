
import mongoose, { Document, Schema } from "mongoose";

export type UserRole = "USER" | "SELLER" | "ADMIN";

export type UserStatus =
  | "ACTIVE"
  | "BLOCKED"
  | "SUSPENDED";

export interface IUser extends Document {
  name: string;

  email?: string;
  emailVerified: boolean;

  phone?: string;
  phoneVerified: boolean;

  passwordHash?: string;

  googleId?: string;

  role: UserRole;
  status: UserStatus;

  profileImage?: mongoose.Types.ObjectId;

  createdAt: Date;
  updatedAt: Date;
}

const userSchema = new Schema<IUser>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 100,
    },

    email: {
      type: String,
      lowercase: true,
      trim: true,
    },

    emailVerified: {
      type: Boolean,
      default: false,
    },

    phone: {
      type: String,
      trim: true,
    },

    phoneVerified: {
      type: Boolean,
      default: false,
    },

    passwordHash: {
      type: String,
      select: false,
    },

    googleId: {
      type: String,
      select: false,
    },

    role: {
      type: String,
      enum: ["USER", "SELLER", "ADMIN"],
      default: "USER",
    },

    status: {
      type: String,
      enum: ["ACTIVE", "BLOCKED", "SUSPENDED"],
      default: "ACTIVE",
    },

    profileImage: {
      type: Schema.Types.ObjectId,
      ref: "MediaAsset",
    },
  },
  {
    timestamps: true,
  }
);

userSchema.index(
  { email: 1 },
  {
    unique: true,
    partialFilterExpression: {
      email: { $type: "string" },
    },
  }
);

userSchema.index(
  { phone: 1 },
  {
    unique: true,
    partialFilterExpression: {
      phone: { $type: "string" },
    },
  }
);

userSchema.index(
  { googleId: 1 },
  {
    unique: true,
    partialFilterExpression: {
      googleId: { $type: "string" },
    },
  }
);

const User = mongoose.model<IUser>("User", userSchema);

export default User;
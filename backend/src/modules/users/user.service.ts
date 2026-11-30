
import bcrypt from "bcryptjs";
import mongoose from "mongoose";

import User from "./user.model.js";
import MediaAsset from "../media/media.model.js";

import type {
  ChangePasswordInput,
  UpdateUserProfileInput,
} from "./user.types.js";

export async function getMyProfile(userId: string) {
  const user = await User.findById(userId)
    .select(
      "name email emailVerified phone phoneVerified role status profileImage createdAt updatedAt"
    )
    .populate({
      path: "profileImage",
      select: "originalName mimeType visibility status",
    });

  if (!user) {
    throw new Error("User not found");
  }

  return user;
}

export async function updateMyProfile(
  userId: string,
  input: UpdateUserProfileInput
) {
  const user = await User.findById(userId);

  if (!user) {
    throw new Error("User not found");
  }

  if (input.name !== undefined) {
    user.name = input.name;
  }

  if (input.phone !== undefined) {
    if (input.phone !== user.phone) {
      const existingPhone = await User.findOne({
        phone: input.phone,
        _id: { $ne: user._id },
      });

      if (existingPhone) {
        throw new Error("Phone number is already registered");
      }

      user.phone = input.phone;
      user.phoneVerified = false;
    }
  }

  if (input.profileImage !== undefined) {
    if (input.profileImage === null) {
      user.profileImage = undefined;
    } else {
      const media = await MediaAsset.findOne({
        _id: new mongoose.Types.ObjectId(input.profileImage),
        uploadedBy: user._id,
        visibility: "PUBLIC",
        status: "READY",
        mimeType: { $in: ["image/jpeg", "image/png", "image/webp"] },
      });

      if (!media) {
        throw new Error("Valid uploaded profile image not found");
      }

      user.profileImage = media._id;
    }
  }

  await user.save();

  return getMyProfile(userId);
}

export async function changeMyPassword(
  userId: string,
  input: ChangePasswordInput
) {
  const user = await User.findById(userId).select("+passwordHash");

  if (!user) {
    throw new Error("User not found");
  }

  if (!user.passwordHash) {
    throw new Error(
      "This account does not have a password. Use the account recovery flow."
    );
  }

  const isValid = await bcrypt.compare(
    input.currentPassword,
    user.passwordHash
  );

  if (!isValid) {
    throw new Error("Current password is incorrect");
  }

  user.passwordHash = await bcrypt.hash(input.newPassword, 12);
  await user.save();

  return {
    message: "Password changed successfully",
  };
}

export async function deactivateMyAccount(userId: string) {
  const user = await User.findById(userId);

  if (!user) {
    throw new Error("User not found");
  }

  if (user.status !== "ACTIVE") {
    throw new Error("Account is not active");
  }

  user.status = "SUSPENDED";
  await user.save();

  return {
    message: "Account deactivated successfully",
  };
}

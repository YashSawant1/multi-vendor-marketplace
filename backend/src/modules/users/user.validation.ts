
import mongoose from "mongoose";
import type {
  ChangePasswordInput,
  UpdateUserProfileInput,
} from "./user.types.js";

export function validateUpdateProfile(
  input: unknown
): UpdateUserProfileInput {
  if (!input || typeof input !== "object") {
    throw new Error("Invalid profile data");
  }

  const data = input as Record<string, unknown>;
  const allowedFields = ["name", "phone", "profileImage"];

  for (const key of Object.keys(data)) {
    if (!allowedFields.includes(key)) {
      throw new Error(`Field ${key} cannot be updated`);
    }
  }

  const result: UpdateUserProfileInput = {};

  if (data.name !== undefined) {
    if (
      typeof data.name !== "string" ||
      data.name.trim().length < 2 ||
      data.name.trim().length > 100
    ) {
      throw new Error("Name must contain 2 to 100 characters");
    }

    result.name = data.name.trim();
  }

  if (data.phone !== undefined) {
    if (
      typeof data.phone !== "string" ||
      !/^\+?[1-9]\d{7,14}$/.test(data.phone.trim())
    ) {
      throw new Error("Enter a valid phone number with country code");
    }

    result.phone = data.phone.trim();
  }

  if (data.profileImage !== undefined) {
    if (data.profileImage === null) {
      result.profileImage = null;
    } else if (
      typeof data.profileImage === "string" &&
      mongoose.Types.ObjectId.isValid(data.profileImage)
    ) {
      result.profileImage = data.profileImage;
    } else {
      throw new Error("Invalid profile image ID");
    }
  }

  if (Object.keys(result).length === 0) {
    throw new Error("No valid profile fields provided");
  }

  return result;
}

export function validateChangePassword(
  input: unknown
): ChangePasswordInput {
  if (!input || typeof input !== "object") {
    throw new Error("Invalid password data");
  }

  const data = input as Record<string, unknown>;

  if (
    typeof data.currentPassword !== "string" ||
    !data.currentPassword
  ) {
    throw new Error("Current password is required");
  }

  if (
    typeof data.newPassword !== "string" ||
    data.newPassword.length < 8 ||
    data.newPassword.length > 128
  ) {
    throw new Error("New password must contain 8 to 128 characters");
  }

  if (data.currentPassword === data.newPassword) {
    throw new Error("New password must differ from current password");
  }

  return {
    currentPassword: data.currentPassword,
    newPassword: data.newPassword,
  };
}

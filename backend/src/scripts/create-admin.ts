
import "dotenv/config";

import mongoose from "mongoose";
import bcrypt from "bcryptjs";

import User from "../modules/users/user.model.js";

const createAdmin = async (): Promise<void> => {
  try {
    const mongoUri = process.env.MONGODB_URI;
    const adminName = process.env.ADMIN_NAME;
    const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
    const adminPassword = process.env.ADMIN_PASSWORD;

    if (!mongoUri) {
      throw new Error("MONGODB_URI is missing.");
    }

    if (!adminName || !adminEmail || !adminPassword) {
      throw new Error(
        "ADMIN_NAME, ADMIN_EMAIL and ADMIN_PASSWORD must be configured."
      );
    }

    if (adminPassword.length < 12) {
      throw new Error("Admin password must contain at least 12 characters.");
    }

    await mongoose.connect(mongoUri);

    console.log("MongoDB connected.");

    const existingAdmin = await User.findOne({
      email: adminEmail,
    });

    if (existingAdmin) {
      if (existingAdmin.role === "ADMIN") {
        console.log("An admin account with this email already exists.");
        return;
      }

      throw new Error(
        "This email already belongs to a non-admin account. No changes made."
      );
    }

    const passwordHash = await bcrypt.hash(adminPassword, 12);

    await User.create({
      name: adminName,
      email: adminEmail,
      passwordHash,
      role: "ADMIN",
      status: "ACTIVE",
      emailVerified: true,
    });

    console.log("Admin account created successfully.");
    console.log(`Admin email: ${adminEmail}`);
  } catch (error) {
    console.error("Admin creation failed:", error);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

await createAdmin();

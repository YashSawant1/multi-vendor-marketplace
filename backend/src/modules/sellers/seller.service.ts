
import { Types } from "mongoose";

import Seller from "./seller.model.js";

import type {
  CreateSellerInput,
  UpdateSellerInput,
  SellerActor,
} from "./seller.types.js";

export async function createSellerApplication(
  actor: SellerActor,
  input: CreateSellerInput
) {
  if (actor.role !== "USER") {
    throw new Error("Only customer accounts can apply to become sellers.");
  }

  const existingApplication = await Seller.findOne({
    userId: new Types.ObjectId(actor.userId),
  });

  if (existingApplication) {
    throw new Error("A seller application already exists for this account.");
  }

  const seller = await Seller.create({
    userId: new Types.ObjectId(actor.userId),
    storeName: input.storeName.trim(),
    storeDescription: input.storeDescription?.trim(),
    businessEmail: input.businessEmail?.trim().toLowerCase(),
    businessPhone: input.businessPhone?.trim(),
    gstin: input.gstin?.trim().toUpperCase(),
    businessAddress: {
      addressLine1: input.businessAddress.addressLine1.trim(),
      addressLine2: input.businessAddress.addressLine2?.trim(),
      city: input.businessAddress.city.trim(),
      state: input.businessAddress.state.trim(),
      postalCode: input.businessAddress.postalCode.trim(),
      country: input.businessAddress.country.trim(),
    },
    approvalStatus: "PENDING",
  });

  return seller;
}

export async function getMySellerApplication(actor: SellerActor) {
  const seller = await Seller.findOne({
    userId: new Types.ObjectId(actor.userId),
  }).populate("userId", "name email phone role");

  if (!seller) {
    throw new Error("Seller application not found.");
  }

  return seller;
}

export async function updateSellerApplication(
  actor: SellerActor,
  input: UpdateSellerInput
) {
  const seller = await Seller.findOne({
    userId: new Types.ObjectId(actor.userId),
  });

  if (!seller) {
    throw new Error("Seller application not found.");
  }

  if (!["PENDING", "REJECTED"].includes(seller.approvalStatus)) {
    throw new Error(
      "Only pending or rejected applications can be edited."
    );
  }

  if (input.storeName !== undefined) {
    seller.storeName = input.storeName.trim();
  }

  if (input.storeDescription !== undefined) {
    seller.storeDescription = input.storeDescription.trim();
  }

  if (input.businessEmail !== undefined) {
    seller.businessEmail = input.businessEmail.trim().toLowerCase();
  }

  if (input.businessPhone !== undefined) {
    seller.businessPhone = input.businessPhone.trim();
  }

  if (input.gstin !== undefined) {
    seller.gstin = input.gstin.trim().toUpperCase();
  }

  if (input.businessAddress !== undefined) {
    const address = input.businessAddress;

    if (address.addressLine1 !== undefined) {
      seller.businessAddress.addressLine1 = address.addressLine1.trim();
    }

    if (address.addressLine2 !== undefined) {
      seller.businessAddress.addressLine2 = address.addressLine2.trim();
    }

    if (address.city !== undefined) {
      seller.businessAddress.city = address.city.trim();
    }

    if (address.state !== undefined) {
      seller.businessAddress.state = address.state.trim();
    }

    if (address.postalCode !== undefined) {
      seller.businessAddress.postalCode = address.postalCode.trim();
    }

    if (address.country !== undefined) {
      seller.businessAddress.country = address.country.trim();
    }
  }

  // A corrected rejected application must be resubmitted for review.
  if (seller.approvalStatus === "REJECTED") {
    seller.approvalStatus = "PENDING";
    seller.rejectionReason = undefined;
  }

  await seller.save();

  return seller;
}

export async function getApprovedSellerProfile(actor: SellerActor) {
  const seller = await Seller.findOne({
    userId: new Types.ObjectId(actor.userId),
    approvalStatus: "APPROVED",
  }).populate("userId", "name email phone profileImage");

  if (!seller) {
    throw new Error("Approved seller profile not found.");
  }

  return seller;
}

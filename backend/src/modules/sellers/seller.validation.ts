
import type {
  CreateSellerInput,
  UpdateSellerInput,
} from "./seller.types.js";

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function validateAddress(address: unknown): void {
  if (!isObject(address)) {
    throw new Error("Business address is required.");
  }

  const requiredFields = [
    "addressLine1",
    "city",
    "state",
    "postalCode",
    "country",
  ];

  for (const field of requiredFields) {
    if (!isNonEmptyString(address[field])) {
      throw new Error(`${field} is required in business address.`);
    }
  }

  if (
    address.addressLine2 !== undefined &&
    typeof address.addressLine2 !== "string"
  ) {
    throw new Error("Invalid addressLine2.");
  }
}

function validateOptionalString(
  value: unknown,
  field: string,
  maxLength: number
): void {
  if (
    value !== undefined &&
    (typeof value !== "string" || value.length > maxLength)
  ) {
    throw new Error(`${field} must be a string with at most ${maxLength} characters.`);
  }
}

function validateEmail(value: unknown): void {
  if (value === undefined) return;

  if (
    typeof value !== "string" ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim())
  ) {
    throw new Error("A valid business email is required.");
  }
}

function validatePhone(value: unknown): void {
  if (value === undefined) return;

  if (
    typeof value !== "string" ||
    !/^\+?[0-9\s()-]{7,20}$/.test(value.trim())
  ) {
    throw new Error("A valid business phone number is required.");
  }
}

function validateGSTIN(value: unknown): void {
  if (value === undefined || value === "") return;

  if (
    typeof value !== "string" ||
    !/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(
      value.trim().toUpperCase()
    )
  ) {
    throw new Error("Invalid GSTIN format.");
  }
}

export function validateCreateSeller(
  input: unknown
): asserts input is CreateSellerInput {
  if (!isObject(input)) {
    throw new Error("Invalid seller application.");
  }

  if (
    !isNonEmptyString(input.storeName) ||
    input.storeName.trim().length < 2 ||
    input.storeName.trim().length > 100
  ) {
    throw new Error("Store name must contain 2 to 100 characters.");
  }

  validateOptionalString(input.storeDescription, "Store description", 1000);
  validateOptionalString(input.businessEmail, "Business email", 254);
  validateOptionalString(input.businessPhone, "Business phone", 20);
  validateOptionalString(input.gstin, "GSTIN", 15);

  validateEmail(input.businessEmail);
  validatePhone(input.businessPhone);
  validateGSTIN(input.gstin);
  validateAddress(input.businessAddress);
}

export function validateUpdateSeller(
  input: unknown
): asserts input is UpdateSellerInput {
  if (!isObject(input)) {
    throw new Error("Invalid seller update.");
  }

  const allowedFields = [
    "storeName",
    "storeDescription",
    "businessEmail",
    "businessPhone",
    "gstin",
    "businessAddress",
  ];

  for (const key of Object.keys(input)) {
    if (!allowedFields.includes(key)) {
      throw new Error(`Field '${key}' cannot be updated.`);
    }
  }

  if (
    input.storeName !== undefined &&
    (!isNonEmptyString(input.storeName) ||
      input.storeName.trim().length < 2 ||
      input.storeName.trim().length > 100)
  ) {
    throw new Error("Store name must contain 2 to 100 characters.");
  }

  validateOptionalString(input.storeDescription, "Store description", 1000);
  validateOptionalString(input.businessEmail, "Business email", 254);
  validateOptionalString(input.businessPhone, "Business phone", 20);
  validateOptionalString(input.gstin, "GSTIN", 15);

  validateEmail(input.businessEmail);
  validatePhone(input.businessPhone);
  validateGSTIN(input.gstin);

  if (input.businessAddress !== undefined) {
    if (!isObject(input.businessAddress)) {
      throw new Error("Invalid business address.");
    }

    const allowedAddressFields = [
      "addressLine1",
      "addressLine2",
      "city",
      "state",
      "postalCode",
      "country",
    ];

    for (const key of Object.keys(input.businessAddress)) {
      if (!allowedAddressFields.includes(key)) {
        throw new Error(`Address field '${key}' cannot be updated.`);
      }
    }

    for (const [key, value] of Object.entries(input.businessAddress)) {
      if (typeof value !== "string" || value.trim().length === 0) {
        throw new Error(`${key} must be a non-empty string.`);
      }
    }
  }
}

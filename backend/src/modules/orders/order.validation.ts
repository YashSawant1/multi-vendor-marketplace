
import { CreateOrderInput, OrderAddress } from "./order.types.js";

const validateAddress = (address: OrderAddress): void => {
  const requiredFields: (keyof OrderAddress)[] = [
    "fullName",
    "phone",
    "addressLine1",
    "city",
    "state",
    "postalCode",
    "country",
  ];

  for (const field of requiredFields) {
    if (
      typeof address[field] !== "string" ||
      !address[field].trim()
    ) {
      throw new Error(`Address field '${field}' is required.`);
    }
  }

  if (!/^[0-9+\-\s()]{8,20}$/.test(address.phone)) {
    throw new Error("Invalid phone number.");
  }
};

export const validateCreateOrder = (
  input: CreateOrderInput
): void => {
  if (!input || !input.shippingAddress) {
    throw new Error("Shipping address is required.");
  }

  validateAddress(input.shippingAddress);

  if (input.billingAddress) {
    validateAddress(input.billingAddress);
  }
};

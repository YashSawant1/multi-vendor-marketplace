
import type { LoginInput, RegisterInput } from "./auth.types.js";

export function validateRegisterInput(
  input: RegisterInput
): RegisterInput {
  const name = String(input.name ?? "").trim();
  const email = String(input.email ?? "").trim().toLowerCase();
  const password = String(input.password ?? "");

  if (name.length < 2 || name.length > 100) {
    throw new Error("Name must contain between 2 and 100 characters.");
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error("A valid email address is required.");
  }

  if (password.length < 8 || password.length > 128) {
    throw new Error("Password must contain between 8 and 128 characters.");
  }

  if (!/[A-Z]/.test(password) || !/[a-z]/.test(password) ||
      !/[0-9]/.test(password)) {
    throw new Error(
      "Password must contain uppercase, lowercase and numeric characters."
    );
  }

  return { name, email, password };
}

export function validateLoginInput(input: LoginInput): LoginInput {
  const email = String(input.email ?? "").trim().toLowerCase();
  const password = String(input.password ?? "");

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error("A valid email address is required.");
  }

  if (!password) {
    throw new Error("Password is required.");
  }

  return { email, password };
}

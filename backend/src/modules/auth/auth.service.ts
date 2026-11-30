
import bcrypt from "bcryptjs";
import jwt, { type JwtPayload, type SignOptions } from "jsonwebtoken";
import { createHash, randomUUID } from "node:crypto";
import { Types } from "mongoose";

import User from "../users/user.model.js";
import RefreshToken from "./refresh-token.model.js";

import type {
  AuthResult,
  AuthRole,
  AuthTokenPayload,
  LoginInput,
  RegisterInput,
} from "./auth.types.js";

import {
  validateLoginInput,
  validateRegisterInput,
} from "./auth.validation.js";

const ACCESS_TOKEN_EXPIRY: SignOptions["expiresIn"] = "15m";
const REFRESH_TOKEN_EXPIRY: SignOptions["expiresIn"] = "7d";
const REFRESH_TOKEN_DAYS = 7;

function getSecret(name: string): string {
  const secret = process.env[name];

  if (!secret || secret.length < 32) {
    throw new Error(`${name} must be configured with at least 32 characters.`);
  }

  return secret;
}

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

function createAccessToken(
  userId: string,
  role: AuthRole
): string {
  return jwt.sign(
    { sub: userId, role, type: "access" },
    getSecret("JWT_ACCESS_SECRET"),
    { expiresIn: ACCESS_TOKEN_EXPIRY }
  );
}

function createRefreshToken(
  userId: string,
  role: AuthRole
): { token: string; tokenId: string } {
  const tokenId = randomUUID();

  const token = jwt.sign(
    { sub: userId, role, type: "refresh", jti: tokenId },
    getSecret("JWT_REFRESH_SECRET"),
    { expiresIn: REFRESH_TOKEN_EXPIRY }
  );

  return { token, tokenId };
}

function getPublicUser(user: {
  _id: Types.ObjectId;
  name: string;
  email?: string;
  phone?: string;
  role: string;
}) {
  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    phone: user.phone,
    role: user.role as AuthRole,
  };
}

async function issueTokens(
  user: {
    _id: Types.ObjectId;
    name: string;
    email?: string;
    phone?: string;
    role: string;
  },
  metadata?: { userAgent?: string; ipAddress?: string }
): Promise<AuthResult> {
  const userId = user._id.toString();
  const role = user.role as AuthRole;

  const accessToken = createAccessToken(userId, role);
  const refresh = createRefreshToken(userId, role);

  const expiresAt = new Date(
    Date.now() + REFRESH_TOKEN_DAYS * 24 * 60 * 60 * 1000
  );

  await RefreshToken.create({
    userId: user._id,
    tokenHash: hashToken(refresh.token),
    expiresAt,
    userAgent: metadata?.userAgent,
    ipAddress: metadata?.ipAddress,
  });

  return {
    accessToken,
    refreshToken: refresh.token,
    user: getPublicUser(user),
  };
}

export async function registerUser(
  input: RegisterInput,
  metadata?: { userAgent?: string; ipAddress?: string }
): Promise<AuthResult> {
  const validated = validateRegisterInput(input);

  const existingUser = await User.findOne({
    email: validated.email,
  });

  if (existingUser) {
    throw new Error("An account with this email already exists.");
  }

  const passwordHash = await bcrypt.hash(validated.password, 12);

  const user = await User.create({
    name: validated.name,
    email: validated.email,
    passwordHash,
    role: "USER",
    status: "ACTIVE",
    emailVerified: false,
  });

  return issueTokens(user, metadata);
}

export async function loginUser(
  input: LoginInput,
  metadata?: { userAgent?: string; ipAddress?: string }
): Promise<AuthResult> {
  const validated = validateLoginInput(input);

  const user = await User.findOne({
    email: validated.email,
  }).select("+passwordHash");

  if (!user || !user.passwordHash) {
    throw new Error("Invalid email or password.");
  }

  const passwordMatches = await bcrypt.compare(
    validated.password,
    user.passwordHash
  );

  if (!passwordMatches) {
    throw new Error("Invalid email or password.");
  }

  if (user.status !== "ACTIVE") {
    throw new Error("Your account is not active.");
  }

  return issueTokens(user, metadata);
}

export async function refreshUserTokens(
  refreshToken: string,
  metadata?: { userAgent?: string; ipAddress?: string }
): Promise<AuthResult> {
  if (!refreshToken) {
    throw new Error("Refresh token is required.");
  }

  let payload: AuthTokenPayload;

  try {
    const decoded = jwt.verify(
      refreshToken,
      getSecret("JWT_REFRESH_SECRET")
    ) as JwtPayload & AuthTokenPayload;

    if (
      decoded.type !== "refresh" ||
      !decoded.sub ||
      !decoded.jti
    ) {
      throw new Error("Invalid refresh token.");
    }

    payload = decoded;
  } catch {
    throw new Error("Invalid or expired refresh token.");
  }

  const existingToken = await RefreshToken.findOneAndUpdate(
    {
      userId: payload.sub,
      tokenHash: hashToken(refreshToken),
      revokedAt: null,
      expiresAt: { $gt: new Date() },
    },
    {
      $set: { revokedAt: new Date() },
    },
    { new: true }
  );

  if (!existingToken) {
    throw new Error("Refresh token has already been used or revoked.");
  }

  const user = await User.findById(payload.sub);

  if (!user || user.status !== "ACTIVE") {
    throw new Error("User account is unavailable.");
  }

  const result = await issueTokens(user, metadata);

  const replacement = await RefreshToken.findOne({
    tokenHash: hashToken(result.refreshToken),
  }).select("_id");

  if (replacement) {
    existingToken.replacedByTokenId = replacement._id;
    await existingToken.save();
  }

  return result;
}

export async function logoutUser(refreshToken?: string): Promise<void> {
  if (!refreshToken) {
    return;
  }

  await RefreshToken.updateOne(
    {
      tokenHash: hashToken(refreshToken),
      revokedAt: null,
    },
    {
      $set: { revokedAt: new Date() },
    }
  );
}

export function verifyAccessToken(token: string): AuthTokenPayload {
  const decoded = jwt.verify(
    token,
    getSecret("JWT_ACCESS_SECRET")
  ) as JwtPayload & AuthTokenPayload;

  if (
    decoded.type !== "access" ||
    !decoded.sub ||
    !["USER", "SELLER", "ADMIN"].includes(decoded.role)
  ) {
    throw new Error("Invalid access token.");
  }

  return decoded;
}

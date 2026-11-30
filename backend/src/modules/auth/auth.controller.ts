
import type { Request, Response } from "express";
import {
  loginUser,
  logoutUser,
  refreshUserTokens,
  registerUser,
} from "./auth.service.js";

const COOKIE_NAME = "refreshToken";
const COOKIE_MAX_AGE = 7 * 24 * 60 * 60 * 1000;

function cookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/api/auth",
    maxAge: COOKIE_MAX_AGE,
  };
}

function setRefreshCookie(res: Response, token: string) {
  res.cookie(COOKIE_NAME, token, cookieOptions());
}

function clearRefreshCookie(res: Response) {
  res.clearCookie(COOKIE_NAME, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/api/auth",
  });
}

function getMetadata(req: Request) {
  return {
    userAgent: req.headers["user-agent"],
    ipAddress: req.ip,
  };
}

function getErrorMessage(error: unknown): string {
  return error instanceof Error
    ? error.message
    : "An unexpected error occurred.";
}

export async function registerController(
  req: Request,
  res: Response
): Promise<void> {
  try {
    const result = await registerUser(req.body, getMetadata(req));

    setRefreshCookie(res, result.refreshToken);

    res.status(201).json({
      message: "Account created successfully.",
      accessToken: result.accessToken,
      user: result.user,
    });
  } catch (error) {
    res.status(400).json({ message: getErrorMessage(error) });
  }
}

export async function loginController(
  req: Request,
  res: Response
): Promise<void> {
  try {
    const result = await loginUser(req.body, getMetadata(req));

    setRefreshCookie(res, result.refreshToken);

    res.status(200).json({
      message: "Login successful.",
      accessToken: result.accessToken,
      user: result.user,
    });
  } catch (error) {
    res.status(401).json({ message: getErrorMessage(error) });
  }
}

export async function refreshController(
  req: Request,
  res: Response
): Promise<void> {
  try {
    const refreshToken = req.cookies?.[COOKIE_NAME];

    const result = await refreshUserTokens(
      refreshToken,
      getMetadata(req)
    );

    setRefreshCookie(res, result.refreshToken);

    res.status(200).json({
      message: "Token refreshed successfully.",
      accessToken: result.accessToken,
      user: result.user,
    });
  } catch (error) {
    clearRefreshCookie(res);
    res.status(401).json({ message: getErrorMessage(error) });
  }
}

export async function logoutController(
  req: Request,
  res: Response
): Promise<void> {
  try {
    await logoutUser(req.cookies?.[COOKIE_NAME]);
    clearRefreshCookie(res);

    res.status(200).json({ message: "Logged out successfully." });
  } catch {
    clearRefreshCookie(res);
    res.status(200).json({ message: "Logged out successfully." });
  }
}

export async function currentUserController(
  req: Request,
  res: Response
): Promise<void> {
  if (!req.user) {
    res.status(401).json({ message: "Authentication required." });
    return;
  }

  res.status(200).json({
    user: req.user,
  });
}

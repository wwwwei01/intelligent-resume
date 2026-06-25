import { NextRequest } from "next/server";
import { verifyToken } from "./config";

/**
 * Verify the auth token from the request cookie.
 * Uses timing-safe comparison via PBKDF2 hashing.
 * Throws an error if the token is missing or invalid.
 */
export function requireAuth(request: NextRequest): void {
  const token = request.cookies.get("auth-token")?.value;

  if (!token) {
    throw new AuthError("Unauthorized", 401);
  }

  // Validate token format first (must be 64-char hex string)
  const hexRegex = /^[a-f0-9]{64}$/;
  if (!hexRegex.test(token)) {
    throw new AuthError("Invalid token format", 401);
  }

  if (!verifyToken(token)) {
    throw new AuthError("Invalid token", 401);
  }
}

export class AuthError extends Error {
  status: number;

  constructor(message: string, status: number = 401) {
    super(message);
    this.name = "AuthError";
    this.status = status;
  }
}

import { NextRequest, NextResponse } from "next/server";
import { verifyToken } from "@/lib/config";

// Cookie configuration
const COOKIE_NAME = "auth-token";
const COOKIE_MAX_AGE = 8 * 60 * 60; // 8 hours (reduced from 30 days)

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { token } = body;

    if (!token || typeof token !== "string") {
      return NextResponse.json(
        { error: "Token is required" },
        { status: 400 }
      );
    }

    // Validate token length to prevent abuse
    if (token.length > 128) {
      return NextResponse.json(
        { error: "Invalid token" },
        { status: 401 }
      );
    }

    const valid = verifyToken(token);

    if (!valid) {
      return NextResponse.json(
        { error: "Invalid token" },
        { status: 401 }
      );
    }

    // Set cookie server-side with security flags
    const response = NextResponse.json({ success: true });

    response.cookies.set(COOKIE_NAME, token, {
      httpOnly: true,       // Not accessible via JavaScript (XSS protection)
      secure: process.env.NODE_ENV === "production", // HTTPS only in production
      sameSite: "strict",   // CSRF protection
      path: "/",
      maxAge: COOKIE_MAX_AGE,
    });

    return response;
  } catch (error: any) {
    console.error("Auth verify error:", error);
    return NextResponse.json(
      { error: "Verification failed" },
      { status: 500 }
    );
  }
}

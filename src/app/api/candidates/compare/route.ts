import { NextRequest, NextResponse } from "next/server";
import { getCandidatesForCompare } from "@/lib/db/queries";
import { requireAuth, AuthError } from "@/lib/auth";

export async function POST(request: NextRequest) {
  try {
    requireAuth(request);
    const body = await request.json();
    const { ids } = body;

    if (!ids || !Array.isArray(ids) || ids.length < 2) {
      return NextResponse.json(
        { error: "At least 2 candidate IDs are required" },
        { status: 400 }
      );
    }

    if (ids.length > 3) {
      return NextResponse.json(
        { error: "Maximum 3 candidates can be compared" },
        { status: 400 }
      );
    }

    const candidates = await getCandidatesForCompare(ids);

    return NextResponse.json(candidates);
  } catch (error: any) {
    console.error("Compare error:", error);
    if (error instanceof AuthError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

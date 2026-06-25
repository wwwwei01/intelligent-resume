import { NextRequest, NextResponse } from "next/server";
import { getCandidates } from "@/lib/db/queries";
import { requireAuth, AuthError } from "@/lib/auth";

export async function GET(request: NextRequest) {
  try {
    requireAuth(request);
    const { searchParams } = new URL(request.url);

    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "20");
    const status = searchParams.get("status") || undefined;
    const search = searchParams.get("search") || undefined;
    const sort = searchParams.get("sort") || "createdAt";
    const order = (searchParams.get("order") as "asc" | "desc") || "desc";
    const skill = searchParams.get("skill") || undefined;

    const result = await getCandidates({
      page,
      limit,
      status,
      search,
      sort,
      order,
      skill,
    });

    return NextResponse.json(result);
  } catch (error: any) {
    console.error("Get candidates error:", error);
    if (error instanceof AuthError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db/client";
import { candidates, scores } from "@/lib/db/schema";
import { requireAuth, AuthError } from "@/lib/auth";
import { sql } from "drizzle-orm";

export async function GET(request: NextRequest) {
  try {
    requireAuth(request);

    // Get status counts in a single query
    const statusCounts = await db
      .select({
        status: candidates.status,
        count: sql<number>`count(*)`,
      })
      .from(candidates)
      .groupBy(candidates.status);

    // Get total candidate count
    const [{ total }] = await db
      .select({ total: sql<number>`count(*)` })
      .from(candidates);

    // Get score statistics
    const scoreStats = await db
      .select({
        withScore: sql<number>`count(distinct ${scores.candidateId})`,
        avgScore: sql<number>`coalesce(avg(${scores.overallScore}), 0)`,
      })
      .from(scores);

    // Build status map
    const statusMap: Record<string, number> = {};
    for (const row of statusCounts) {
      statusMap[row.status || "pending"] = row.count;
    }

    return NextResponse.json({
      total: total || 0,
      pending: statusMap["pending"] || 0,
      screening: statusMap["screening"] || 0,
      interviewing: statusMap["interviewing"] || 0,
      hired: statusMap["hired"] || 0,
      rejected: statusMap["rejected"] || 0,
      withScore: scoreStats[0]?.withScore || 0,
      avgScore: Math.round(scoreStats[0]?.avgScore || 0),
    });
  } catch (error: unknown) {
    console.error("Stats error:", error);
    if (error instanceof AuthError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

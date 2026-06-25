import { NextRequest, NextResponse } from "next/server";
import { createJob, getJobs } from "@/lib/db/queries";
import { requireAuth, AuthError } from "@/lib/auth";
import { z } from "zod";

// Zod schema for job creation validation
const CreateJobSchema = z.object({
  title: z.string().min(1, "Title is required").max(200),
  description: z.string().max(10000).optional().default(""),
  requiredSkills: z.array(z.string().max(100)).max(50).optional().default([]),
  preferredSkills: z.array(z.string().max(100)).max(50).optional().default([]),
});

export async function GET(request: NextRequest) {
  try {
    requireAuth(request);
    const jobs = await getJobs();
    return NextResponse.json(jobs);
  } catch (error: any) {
    console.error("Get jobs error:", error);
    if (error instanceof AuthError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    requireAuth(request);
    const body = await request.json();

    // Validate input using Zod schema
    const parsed = CreateJobSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid input", details: parsed.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    const { title, description, requiredSkills, preferredSkills } = parsed.data;

    const jobId = await createJob({
      title,
      description,
      requiredSkills: JSON.stringify(requiredSkills),
      preferredSkills: JSON.stringify(preferredSkills),
      isActive: true,
    });

    return NextResponse.json({ id: jobId });
  } catch (error: any) {
    console.error("Create job error:", error);
    if (error instanceof AuthError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

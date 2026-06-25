import { NextRequest, NextResponse } from "next/server";
import {
  getCandidateById,
  updateCandidate,
  deleteCandidate,
  replaceEducations,
  replaceExperiences,
  replaceProjects,
  updateSkills,
} from "@/lib/db/queries";
import { requireAuth, AuthError } from "@/lib/auth";
import { sanitizeString } from "@/lib/db/queries";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    requireAuth(request);
    const { id } = await params;
    const candidate = await getCandidateById(id);

    if (!candidate) {
      return NextResponse.json(
        { error: "Candidate not found" },
        { status: 404 }
      );
    }

    return NextResponse.json(candidate);
  } catch (error: any) {
    console.error("Get candidate error:", error);
    if (error instanceof AuthError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    requireAuth(request);
    const { id } = await params;
    const body = await request.json();

    // Handle basic info updates - sanitize string inputs
    const { educations, experiences, projects, skills: skillList, ...basicFields } = body;

    // Sanitize string fields to prevent XSS
    const sanitizedFields: Record<string, any> = {};
    for (const [key, value] of Object.entries(basicFields)) {
      if (typeof value === "string") {
        sanitizedFields[key] = sanitizeString(value);
      } else {
        sanitizedFields[key] = value;
      }
    }

    // Update basic candidate fields (name, email, phone, city, etc.)
    // updateCandidate already uses an allowlist internally
    if (Object.keys(sanitizedFields).length > 0) {
      await updateCandidate(id, sanitizedFields);
    }

    // Replace educations if provided
    if (Array.isArray(educations)) {
      await replaceEducations(id, educations);
    }

    // Replace experiences if provided
    if (Array.isArray(experiences)) {
      await replaceExperiences(id, experiences);
    }

    // Replace projects if provided
    if (Array.isArray(projects)) {
      await replaceProjects(id, projects);
    }

    // Replace skills if provided
    if (Array.isArray(skillList)) {
      await updateSkills(id, skillList);
    }

    // Return updated candidate
    const updated = await getCandidateById(id);
    return NextResponse.json(updated);
  } catch (error: any) {
    console.error("Update candidate error:", error);
    if (error instanceof AuthError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    requireAuth(request);
    const { id } = await params;
    await deleteCandidate(id);

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error("Delete candidate error:", error);
    if (error instanceof AuthError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

import { NextRequest, NextResponse } from "next/server";
import { getCandidateById } from "@/lib/db/queries";
import { requireAuth, AuthError } from "@/lib/auth";
import fs from "fs";
import path from "path";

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

    if (!candidate.pdfPath) {
      return NextResponse.json(
        { error: "No PDF file associated with this candidate" },
        { status: 404 }
      );
    }

    // Verify the file exists
    const filePath = candidate.pdfPath;
    if (!fs.existsSync(filePath)) {
      return NextResponse.json(
        { error: "PDF file not found on disk" },
        { status: 404 }
      );
    }

    // Read and serve the file
    const fileBuffer = fs.readFileSync(filePath);
    const fileName = path.basename(filePath);

    return new NextResponse(fileBuffer, {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `inline; filename="${fileName}"`,
        "Cache-Control": "private, max-age=3600",
      },
    });
  } catch (error: any) {
    console.error("File serve error:", error);
    if (error instanceof AuthError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status }
      );
    }
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

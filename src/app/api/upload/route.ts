import { NextRequest, NextResponse } from "next/server";
import { createCandidate } from "@/lib/db/queries";
import { requireAuth, AuthError } from "@/lib/auth";
import { v4 as uuidv4 } from "uuid";
import path from "path";
import fs from "fs";

const UPLOAD_DIR = path.join(process.cwd(), "uploads");

// Ensure upload directory exists
if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

/** Validate PDF magic bytes (%PDF at offset 0) */
function validatePdfMagicBytes(buffer: Buffer): boolean {
  if (buffer.length < 4) return false;
  // PDF files start with %PDF (hex: 25 50 44 46)
  return buffer[0] === 0x25 && buffer[1] === 0x50 && buffer[2] === 0x44 && buffer[3] === 0x46;
}

export async function POST(request: NextRequest) {
  try {
    requireAuth(request);
    const formData = await request.formData();
    const file = formData.get("file") as File;

    if (!file) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }

    // Validate file type (MIME type check)
    if (file.type !== "application/pdf") {
      return NextResponse.json(
        { error: "Only PDF files are allowed" },
        { status: 400 }
      );
    }

    // Validate file size (10MB)
    if (file.size > 10 * 1024 * 1024) {
      return NextResponse.json(
        { error: "File size must be less than 10MB" },
        { status: 400 }
      );
    }

    // Read file buffer
    const buffer = Buffer.from(await file.arrayBuffer());

    // Validate PDF magic bytes (%PDF header) to prevent MIME type spoofing
    if (!validatePdfMagicBytes(buffer)) {
      return NextResponse.json(
        { error: "Invalid PDF file: missing PDF header" },
        { status: 400 }
      );
    }

    // Generate unique filename
    const fileId = uuidv4();
    const fileName = `${fileId}.pdf`;
    const filePath = path.join(UPLOAD_DIR, fileName);

    // Save file
    fs.writeFileSync(filePath, buffer);

    // Extract text from PDF
    const pdfParse = (await import("pdf-parse")).default;
    const pdfData = await pdfParse(buffer);
    const rawText = pdfData.text;

    // Create candidate record
    const candidateId = await createCandidate({
      name: file.name.replace(".pdf", ""),
      pdfPath: filePath,
      rawText: rawText,
      status: "pending",
    });

    return NextResponse.json({
      id: candidateId,
      filename: file.name,
      textLength: rawText.length,
    });
  } catch (error: any) {
    console.error("Upload error:", error);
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

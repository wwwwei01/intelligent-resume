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

const MAX_FILES = 10;
const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB

/** Validate PDF magic bytes (%PDF at offset 0) */
function validatePdfMagicBytes(buffer: Buffer): boolean {
  if (buffer.length < 4) return false;
  return buffer[0] === 0x25 && buffer[1] === 0x50 && buffer[2] === 0x44 && buffer[3] === 0x46;
}

export async function POST(request: NextRequest) {
  try {
    requireAuth(request);
    const formData = await request.formData();

    // Get all files from formData
    const files: File[] = [];
    for (const [key, value] of formData.entries()) {
      if (key === "files" && value instanceof File) {
        files.push(value);
      }
    }

    if (files.length === 0) {
      return NextResponse.json(
        { error: "No files provided" },
        { status: 400 }
      );
    }

    if (files.length > MAX_FILES) {
      return NextResponse.json(
        { error: `Maximum ${MAX_FILES} files allowed` },
        { status: 400 }
      );
    }

    // Process files in parallel
    const pdfParse = (await import("pdf-parse")).default;

    const processFile = async (file: File) => {
      try {
        // Validate file type (MIME type check)
        if (file.type !== "application/pdf") {
          return {
            id: "",
            filename: file.name,
            status: "error" as const,
            error: "Only PDF files are allowed",
          };
        }

        // Validate file size
        if (file.size > MAX_FILE_SIZE) {
          return {
            id: "",
            filename: file.name,
            status: "error" as const,
            error: "File size must be less than 10MB",
          };
        }

        // Read file buffer
        const buffer = Buffer.from(await file.arrayBuffer());

        // Validate PDF magic bytes (%PDF header) to prevent MIME type spoofing
        if (!validatePdfMagicBytes(buffer)) {
          return {
            id: "",
            filename: file.name,
            status: "error" as const,
            error: "Invalid PDF file: missing PDF header",
          };
        }

        // Generate unique filename
        const fileId = uuidv4();
        const fileName = `${fileId}.pdf`;
        const filePath = path.join(UPLOAD_DIR, fileName);

        // Save file to disk
        fs.writeFileSync(filePath, buffer);

        // Extract text from PDF
        const pdfData = await pdfParse(buffer);
        const rawText = pdfData.text;

        // Create candidate record
        const candidateId = await createCandidate({
          name: file.name.replace(".pdf", ""),
          pdfPath: filePath,
          rawText: rawText,
          status: "pending",
        });

        return {
          id: candidateId,
          filename: file.name,
          status: "success" as const,
        };
      } catch (fileError: unknown) {
        console.error(`Error processing file ${file.name}:`, fileError);
        return {
          id: "",
          filename: file.name,
          status: "error" as const,
          error: fileError instanceof Error ? fileError.message : "Failed to process file",
        };
      }
    };

    const results = await Promise.all(files.map(processFile));

    const successCount = results.filter((r) => r.status === "success").length;
    const errorCount = results.filter((r) => r.status === "error").length;

    return NextResponse.json({
      results,
      summary: {
        total: files.length,
        success: successCount,
        error: errorCount,
      },
    });
  } catch (error: any) {
    console.error("Batch upload error:", error);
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

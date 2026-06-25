import { parseJsonArray } from "@/lib/utils";

/**
 * Prepare candidate information for AI scoring
 * Extracts and formats candidate data from database relations
 */
export function prepareCandidateInfo(candidate: {
  name: string | null;
  email: string | null;
  city: string | null;
  educations: Array<{
    school: string | null;
    major: string | null;
    degree: string | null;
    graduationDate: string | null;
  }>;
  experiences: Array<{
    company: string | null;
    position: string | null;
    startDate: string | null;
    endDate: string | null;
    description: string | null;
  }>;
  skills: Array<{ skills: string | null }>;
  projects: Array<{
    name: string | null;
    techStack: string | null;
    role: string | null;
    highlights: string | null;
  }>;
}) {
  return {
    name: candidate.name || "",
    email: candidate.email || "",
    city: candidate.city || "",
    educations: candidate.educations.map((e) => ({
      school: e.school || "",
      major: e.major || "",
      degree: e.degree || "",
      graduationDate: e.graduationDate || "",
    })),
    experiences: candidate.experiences.map((e) => ({
      company: e.company || "",
      position: e.position || "",
      startDate: e.startDate || "",
      endDate: e.endDate || "",
      description: e.description || "",
    })),
    skills: candidate.skills.flatMap((s) => parseJsonArray(s.skills || "[]")),
    projects: candidate.projects.map((p) => ({
      name: p.name || "",
      techStack: parseJsonArray(p.techStack || "[]"),
      role: p.role || "",
      highlights: p.highlights || "",
    })),
  };
}

/**
 * Prepare job information for AI scoring
 * Extracts and formats job data from database
 */
export function prepareJobInfo(job: {
  title: string;
  description: string | null;
  requiredSkills: string | null;
  preferredSkills: string | null;
}) {
  return {
    title: job.title,
    description: job.description || "",
    requiredSkills: parseJsonArray(job.requiredSkills || "[]"),
    preferredSkills: parseJsonArray(job.preferredSkills || "[]"),
  };
}

/**
 * Create an SSE response from a stream function
 * Handles encoding and proper headers
 */
export function createSSEResponse(
  streamFn: (controller: ReadableStreamDefaultController) => Promise<void>
) {
  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      try {
        await streamFn(controller);
      } catch (error) {
        console.error("SSE stream error:", error);
        try {
          controller.enqueue(
            encoder.encode(
              `data: ${JSON.stringify({ type: "error", message: "Stream error" })}\n\n`
            )
          );
        } catch {
          // Controller may already be closed
        }
      } finally {
        try {
          controller.close();
        } catch {
          // Controller may already be closed
        }
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}

/**
 * Helper to encode and enqueue SSE data
 */
export function sendSSE(
  controller: ReadableStreamDefaultController,
  data: Record<string, unknown>,
  event?: string
) {
  const encoder = new TextEncoder();
  const prefix = event ? `event: ${event}\n` : "";
  controller.enqueue(
    encoder.encode(`${prefix}data: ${JSON.stringify(data)}\n\n`)
  );
}

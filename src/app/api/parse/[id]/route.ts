import { NextRequest } from "next/server";
import { streamText } from "ai";
import { openai, MODEL } from "@/lib/ai/client";
import { RESUME_PARSE_SYSTEM_PROMPT } from "@/lib/ai/prompts";
import { createParseTools } from "@/lib/ai/tools";
import { getCandidateById } from "@/lib/db/queries";
import { requireAuth, AuthError } from "@/lib/auth";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  try {
    requireAuth(request);
    // Get candidate and raw text
    const candidate = await getCandidateById(id);
    if (!candidate) {
      return new Response(JSON.stringify({ error: "Candidate not found" }), {
        status: 404,
        headers: { "Content-Type": "application/json" },
      });
    }

    if (!candidate.rawText) {
      return new Response(
        JSON.stringify({ error: "No text content to parse" }),
        { status: 400, headers: { "Content-Type": "application/json" } }
      );
    }

    // Create tools for this candidate
    const tools = createParseTools(id);

    // Stream AI parsing
    const result = await streamText({
      model: openai(MODEL),
      system: RESUME_PARSE_SYSTEM_PROMPT,
      messages: [
        {
          role: "user",
          content: `请解析以下简历内容并提取结构化信息：\n\n${candidate.rawText}`,
        },
      ],
      tools,
      maxSteps: 10,
    });

    // Convert to SSE format compatible with frontend EventSource
    const encoder = new TextEncoder();
    const toolCallCounts: Record<string, number> = {};
    const toolSteps = ["saveBasicInfo", "saveEducation", "saveExperience", "saveSkills", "saveProjects"];
    let completedSteps = 0;

    const stream = new ReadableStream({
      async start(controller) {
        try {
          // Send initial progress
          controller.enqueue(
            encoder.encode(`data: ${JSON.stringify({ type: "progress", progress: 10, message: "开始解析简历..." })}\n\n`)
          );

          for await (const chunk of result.fullStream) {
            if (chunk.type === "tool-call") {
              // Track tool calls
              const toolName = chunk.toolName;
              toolCallCounts[toolName] = (toolCallCounts[toolName] || 0) + 1;

              // Calculate progress based on tool calls
              const stepIndex = toolSteps.indexOf(toolName);
              if (stepIndex >= 0) {
                completedSteps = Math.max(completedSteps, stepIndex + 1);
              }
              const progress = Math.min(10 + completedSteps * 16, 90);

              controller.enqueue(
                encoder.encode(`data: ${JSON.stringify({ type: "progress", progress, message: `正在提取: ${getToolLabel(toolName)}` })}\n\n`)
              );
            } else if (chunk.type === "tool-result") {
              // Tool result confirms data was saved
              const toolName = chunk.toolName;
              const progress = Math.min(10 + completedSteps * 16, 90);
              controller.enqueue(
                encoder.encode(`data: ${JSON.stringify({ type: "progress", progress, message: `已完成: ${getToolLabel(toolName)}` })}\n\n`)
              );
            } else if (chunk.type === "error") {
              controller.enqueue(
                encoder.encode(`data: ${JSON.stringify({ type: "error", message: chunk.error?.toString() || "解析出错" })}\n\n`)
              );
            }
          }

          // Send completion event
          controller.enqueue(
            encoder.encode(`data: ${JSON.stringify({ type: "progress", progress: 100, message: "解析完成" })}\n\n`)
          );
          controller.enqueue(
            encoder.encode(`event: complete\ndata: ${JSON.stringify({ type: "complete", message: "简历解析完成" })}\n\n`)
          );

          controller.close();
        } catch (error: any) {
          console.error("SSE stream error:", error);
          controller.enqueue(
            encoder.encode(`data: ${JSON.stringify({ type: "error", message: "解析过程出错" })}\n\n`)
          );
          controller.close();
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
  } catch (error: any) {
    console.error("Parse error:", error);
    if (error instanceof AuthError) {
      return new Response(
        JSON.stringify({ error: error.message }),
        { status: error.status, headers: { "Content-Type": "application/json" } }
      );
    }
    return new Response(
      JSON.stringify({ error: "Internal server error" }),
      { status: 500, headers: { "Content-Type": "application/json" } }
    );
  }
}

function getToolLabel(toolName: string): string {
  const labels: Record<string, string> = {
    saveBasicInfo: "基本信息",
    saveEducation: "教育背景",
    saveExperience: "工作经历",
    saveSkills: "技能标签",
    saveProjects: "项目经历",
  };
  return labels[toolName] || toolName;
}

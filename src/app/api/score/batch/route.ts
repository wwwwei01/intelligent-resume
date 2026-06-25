import { NextRequest, NextResponse } from "next/server";
import { streamText } from "ai";
import { openai, MODEL } from "@/lib/ai/client";
import { SCORING_SYSTEM_PROMPT } from "@/lib/ai/prompts";
import { createScoringTools } from "@/lib/ai/tools";
import { prepareCandidateInfo, prepareJobInfo, createSSEResponse, sendSSE } from "@/lib/ai/utils";
import { getCandidateById, getJobById } from "@/lib/db/queries";
import { requireAuth, AuthError } from "@/lib/auth";

export async function POST(request: NextRequest) {
  try {
    requireAuth(request);
    const body = await request.json();
    const { candidateIds, jobId } = body;

    if (!candidateIds || !Array.isArray(candidateIds) || candidateIds.length === 0) {
      return NextResponse.json(
        { error: "candidateIds array is required" },
        { status: 400 }
      );
    }

    if (!jobId) {
      return NextResponse.json(
        { error: "jobId is required" },
        { status: 400 }
      );
    }

    if (candidateIds.length > 20) {
      return NextResponse.json(
        { error: "Maximum 20 candidates can be scored at once" },
        { status: 400 }
      );
    }

    // Get job data
    const job = await getJobById(jobId);
    if (!job) {
      return NextResponse.json(
        { error: "Job not found" },
        { status: 404 }
      );
    }

    const jobInfo = prepareJobInfo(job);

    // Create SSE response using shared utility
    return createSSEResponse(async (controller) => {
      sendSSE(controller, { type: "start", total: candidateIds.length });

      const results: Array<{ candidateId: string; status: string; error?: string }> = [];

      for (let i = 0; i < candidateIds.length; i++) {
        const candidateId = candidateIds[i];

        try {
          // Send progress
          sendSSE(controller, {
            type: "progress",
            current: i + 1,
            total: candidateIds.length,
            candidateId,
            message: `正在评分第 ${i + 1}/${candidateIds.length} 位候选人...`,
          });

          const candidate = await getCandidateById(candidateId);
          if (!candidate) {
            results.push({ candidateId, status: "error", error: "Candidate not found" });
            continue;
          }

          const candidateInfo = prepareCandidateInfo(candidate);
          const tools = createScoringTools(candidateId, jobId);

          const result = await streamText({
            model: openai(MODEL),
            system: SCORING_SYSTEM_PROMPT,
            messages: [
              {
                role: "user",
                content: `请对以下候选人进行岗位匹配评分：

候选人信息：
${JSON.stringify(candidateInfo, null, 2)}

岗位要求：
${JSON.stringify(jobInfo, null, 2)}

请从技能匹配度、经验相关性、教育背景契合度三个维度进行评分，并给出综合评分和评语。`,
              },
            ],
            tools,
            maxSteps: 5,
          });

          // Consume the stream to trigger tool execution
          for await (const chunk of result.fullStream) {
            if (chunk.type === "tool-result") {
              const scoreData = chunk.result as Record<string, unknown>;
              sendSSE(controller, {
                type: "scored",
                candidateId,
                index: i + 1,
                data: scoreData?.data,
              });
            }
          }

          results.push({ candidateId, status: "success" });
        } catch (candidateError: unknown) {
          console.error(`Error scoring candidate ${candidateId}:`, candidateError);
          results.push({
            candidateId,
            status: "error",
            error: "Scoring failed",
          });
        }
      }

      // Send final summary
      sendSSE(controller, {
        type: "complete",
        results,
        summary: {
          total: candidateIds.length,
          success: results.filter((r) => r.status === "success").length,
          error: results.filter((r) => r.status === "error").length,
        },
      });
    });
  } catch (error: unknown) {
    console.error("Batch score error:", error);
    if (error instanceof AuthError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

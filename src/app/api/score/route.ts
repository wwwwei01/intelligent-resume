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
    const { candidateId, jobId } = body;

    if (!candidateId || !jobId) {
      return NextResponse.json(
        { error: "candidateId and jobId are required" },
        { status: 400 }
      );
    }

    // Get candidate and job data
    const candidate = await getCandidateById(candidateId);
    const job = await getJobById(jobId);

    if (!candidate || !job) {
      return NextResponse.json(
        { error: "Candidate or job not found" },
        { status: 404 }
      );
    }

    // Prepare candidate and job info using shared utilities
    const candidateInfo = prepareCandidateInfo(candidate);
    const jobInfo = prepareJobInfo(job);

    // Create scoring tools
    const tools = createScoringTools(candidateId, jobId);

    // Stream AI scoring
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

    // Create SSE response using shared utility
    return createSSEResponse(async (controller) => {
      sendSSE(controller, { type: "progress", message: "开始评分分析..." });

      for await (const chunk of result.fullStream) {
        if (chunk.type === "tool-call") {
          sendSSE(controller, { type: "progress", message: "正在计算评分..." });
        } else if (chunk.type === "tool-result") {
          const scoreData = chunk.result as Record<string, unknown>;
          sendSSE(controller, { type: "score", data: scoreData?.data });
        } else if (chunk.type === "text-delta") {
          sendSSE(controller, { type: "text", text: chunk.textDelta });
        } else if (chunk.type === "error") {
          sendSSE(controller, { type: "error", message: chunk.error?.toString() || "评分出错" });
        }
      }

      sendSSE(controller, { type: "complete", message: "评分完成" }, "complete");
    });
  } catch (error: unknown) {
    console.error("Score error:", error);
    if (error instanceof AuthError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

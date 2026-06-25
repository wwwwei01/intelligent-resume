import { createOpenAI } from "@ai-sdk/openai";

// Support OpenAI API protocol compatible services
export const openai = createOpenAI({
  apiKey: process.env.OPENAI_API_KEY || "",
  baseURL: process.env.OPENAI_BASE_URL || "https://api.openai.com/v1",
});

export const MODEL = process.env.OPENAI_MODEL || "gpt-4o-mini";

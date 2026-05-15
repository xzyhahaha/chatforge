import OpenAI from "openai";
import { getAiProviderApiKey, getAiProviderBaseUrl, getOpenAITimeout } from "@/lib/env";
import { ApiError } from "@/lib/http";

export function getOpenAIClient() {
  const apiKey = getAiProviderApiKey();
  if (!apiKey) {
    throw new ApiError(500, "服务端未配置 Sub2API 或 OpenAI API Key。");
  }

  // Provider credentials only stay on the server; the browser never receives them.
  return new OpenAI({
    apiKey,
    baseURL: getAiProviderBaseUrl(),
    timeout: getOpenAITimeout()
  });
}

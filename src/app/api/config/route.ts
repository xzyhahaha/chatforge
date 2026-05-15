import { getChatEndpointMode, getChatModel, getImageModel, getRateLimitConfig, hasAiProviderApiKey } from "@/lib/env";
import { jsonError, jsonOk } from "@/lib/http";
import { getModelCatalog } from "@/lib/models";

export const runtime = "nodejs";

export async function GET() {
  try {
    const catalog = await getModelCatalog();

    return jsonOk({
      chatModel: getChatModel(),
      chatModels: catalog.chatModels,
      chatEndpoint: getChatEndpointMode(),
      imageModel: getImageModel(),
      imageModels: catalog.imageModels,
      hasOpenAIKey: hasAiProviderApiKey(),
      rateLimit: getRateLimitConfig()
    });
  } catch (error) {
    return jsonError(error);
  }
}

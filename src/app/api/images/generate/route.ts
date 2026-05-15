import { z } from "zod";
import { getAuthUser } from "@/lib/auth";
import { getImageModel } from "@/lib/env";
import { ApiError, getOpenAIErrorMessage, jsonError, jsonOk } from "@/lib/http";
import { getModelCatalog } from "@/lib/models";
import { getOpenAIClient } from "@/lib/openai";
import { prisma } from "@/lib/prisma";
import { consumeGuestOpenAIRateLimit, consumeOpenAIRateLimit } from "@/lib/rate-limit";
import { consumeShareToken } from "@/lib/share-links";

export const runtime = "nodejs";

const imageSchema = z.object({
  prompt: z.string().trim().min(1).max(4000),
  size: z.enum(["1024x1024", "1024x1536", "1536x1024"]).default("1024x1024"),
  model: z.string().trim().max(120).regex(/^[a-zA-Z0-9._:-]+$/).optional(),
  shareToken: z.string().trim().max(160).optional()
});

function getGuestRateLimitKey(request: Request) {
  const forwardedFor = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwardedFor || request.headers.get("x-real-ip")?.trim() || "guest-local";
}

export async function POST(request: Request) {
  try {
    const user = await getAuthUser();
    const body = imageSchema.parse(await request.json());
    const shareAccess = await consumeShareToken(body.shareToken || request.headers.get("x-chatforge-share-token"));
    const model = body.model || getImageModel();
    const catalog = await getModelCatalog();
    if (!catalog.imageModels.includes(model)) {
      throw new ApiError(400, "请选择服务端允许的图片模型。");
    }

    const client = getOpenAIClient();
    if (shareAccess) {
      // Admin-created share links are intentionally unlimited and do not consume guest quotas.
    } else if (user) {
      await consumeOpenAIRateLimit(user.id);
    } else {
      consumeGuestOpenAIRateLimit(getGuestRateLimitKey(request));
    }

    let imageUrl = "";

    try {
      const result = await client.images.generate({
        model,
        prompt: body.prompt,
        size: body.size,
        n: 1
      });

      const image = result.data?.[0];
      imageUrl = image?.url ?? (image?.b64_json ? `data:image/png;base64,${image.b64_json}` : "");
    } catch (error) {
      console.error(error);
      throw new ApiError(502, getOpenAIErrorMessage(error));
    }

    if (!imageUrl) {
      throw new ApiError(502, "图片生成失败，请稍后重试。");
    }

    const record = user
      ? await prisma.imageGeneration.create({
          data: {
            userId: user.id,
            prompt: body.prompt,
            imageUrl,
            model,
            size: body.size
          }
        })
      : {
          id: `guest-${Date.now()}`,
          userId: "guest",
          prompt: body.prompt,
          imageUrl,
          model,
          size: body.size,
          createdAt: new Date()
        };

    return jsonOk({ image: record }, 201);
  } catch (error) {
    return jsonError(error);
  }
}

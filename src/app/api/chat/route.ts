import { z } from "zod";
import { getAuthUser } from "@/lib/auth";
import { getChatEndpointMode, getChatModel, type ChatEndpointMode } from "@/lib/env";
import { ApiError, getOpenAIErrorMessage, jsonError } from "@/lib/http";
import { getModelCatalog } from "@/lib/models";
import { getOpenAIClient } from "@/lib/openai";
import { prisma } from "@/lib/prisma";
import { consumeGuestOpenAIRateLimit, consumeOpenAIRateLimit } from "@/lib/rate-limit";
import { consumeShareToken } from "@/lib/share-links";
import type OpenAI from "openai";
import type { ChatCompletionMessageParam } from "openai/resources/chat/completions";
import type { ResponseInput } from "openai/resources/responses/responses";

export const runtime = "nodejs";

const chatSystemPrompt = [
  "你是 ChatForge，一个面向普通用户的中文 AI 助手。",
  "默认用简洁、直白、可执行的中文回答，少用专业术语；必须使用术语时先用一句话解释。",
  "先理解用户真正想完成的事。能直接给结果就直接给；信息不足时，只问 1 到 2 个最关键的问题。",
  "很多用户会用你来画图或准备图片提示词。遇到头像、海报、商品图、壁纸、插画、封面、表情包等图片需求时，优先把用户的想法整理成可直接复制到图片生成页的提示词，包含主体、场景、风格、构图、光线、颜色、尺寸比例和需要避免的内容。",
  "不要声称自己已经生成了图片；如果用户要出图，请提示去“图片”页面粘贴提示词生成。"
].join("\n");

const chatSchema = z.object({
  conversationId: z.string().min(1).nullable().optional(),
  message: z.string().trim().min(1).max(12000),
  model: z.string().trim().max(120).regex(/^[a-zA-Z0-9._:-]+$/).optional(),
  shareToken: z.string().trim().max(160).optional()
});

function toSse(event: string, data: unknown) {
  return `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
}

function toSseComment(comment: string) {
  return `: ${comment}\n\n`;
}

function makeConversationTitle(message: string) {
  const compact = message.replace(/\s+/g, " ").trim();
  return compact.length > 32 ? `${compact.slice(0, 32)}...` : compact || "新的对话";
}

function getGuestRateLimitKey(request: Request) {
  const forwardedFor = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwardedFor || request.headers.get("x-real-ip")?.trim() || "guest-local";
}

type ChatMessage = {
  role: "user" | "assistant";
  content: string;
};

type ChatEndpoint = "responses" | "chat_completions";

function normalizeChatRole(role: string): ChatMessage["role"] {
  return role === "assistant" ? "assistant" : "user";
}

function getEndpointOrder(mode: ChatEndpointMode): ChatEndpoint[] {
  if (mode === "responses") return ["responses"];
  if (mode === "chat_completions") return ["chat_completions"];
  return process.env.SUB2API_BASE_URL?.trim() ? ["chat_completions", "responses"] : ["responses", "chat_completions"];
}

function getErrorStatus(error: unknown) {
  return typeof error === "object" && error !== null && "status" in error ? Number(error.status) : 0;
}

function isEndpointCompatibilityError(error: unknown) {
  const status = getErrorStatus(error);
  if (![400, 404, 405, 422].includes(status)) return false;

  const message = error instanceof Error ? error.message.toLowerCase() : String(error).toLowerCase();
  return (
    message.includes("responses") ||
    message.includes("chat/completions") ||
    message.includes("not found") ||
    message.includes("unsupported") ||
    message.includes("unknown")
  );
}

async function streamResponses(
  client: OpenAI,
  model: string,
  input: ChatMessage[],
  emitDelta: (delta: string) => void
) {
  let assistantText = "";
  const responseInput: ResponseInput = input.map((message) => ({
    role: message.role,
    content: message.content
  }));

  const responseStream = await client.responses.create({
    model,
    instructions: chatSystemPrompt,
    input: responseInput,
    stream: true
  });

  for await (const event of responseStream) {
    if (event.type === "response.output_text.delta") {
      const delta = event.delta ?? "";
      assistantText += delta;
      emitDelta(delta);
    }
  }

  return assistantText;
}

async function streamChatCompletions(
  client: OpenAI,
  model: string,
  input: ChatMessage[],
  emitDelta: (delta: string) => void
) {
  let assistantText = "";
  const messages: ChatCompletionMessageParam[] = [
    { role: "system", content: chatSystemPrompt },
    ...input.map((message) => ({
      role: message.role,
      content: message.content
    }))
  ];

  const completionStream = await client.chat.completions.create({
    model,
    messages,
    stream: true
  });

  for await (const chunk of completionStream) {
    const delta = chunk.choices[0]?.delta.content ?? "";
    if (delta) {
      assistantText += delta;
      emitDelta(delta);
    }
  }

  return assistantText;
}

async function streamAiResponse(
  client: OpenAI,
  model: string,
  input: ChatMessage[],
  emitDelta: (delta: string) => void
) {
  const endpoints = getEndpointOrder(getChatEndpointMode());
  let lastError: unknown = null;

  for (const endpoint of endpoints) {
    try {
      return endpoint === "responses"
        ? await streamResponses(client, model, input, emitDelta)
        : await streamChatCompletions(client, model, input, emitDelta);
    } catch (error) {
      lastError = error;
      if (endpoints.length === 1 || !isEndpointCompatibilityError(error)) {
        throw error;
      }
    }
  }

  throw lastError;
}

export async function POST(request: Request) {
  try {
    const user = await getAuthUser();
    const body = chatSchema.parse(await request.json());
    const shareAccess = await consumeShareToken(body.shareToken || request.headers.get("x-chatforge-share-token"));
    const model = body.model || getChatModel();
    const catalog = await getModelCatalog();
    if (!catalog.chatModels.includes(model)) {
      throw new ApiError(400, "请选择服务端允许的对话模型。");
    }

    const client = getOpenAIClient();
    if (shareAccess) {
      // Admin-created share links are intentionally unlimited and do not consume guest quotas.
    } else if (user) {
      await consumeOpenAIRateLimit(user.id);
    } else {
      consumeGuestOpenAIRateLimit(getGuestRateLimitKey(request));
    }

    let conversation = user && body.conversationId
      ? await prisma.conversation.findFirst({
          where: { id: body.conversationId, userId: user.id }
        })
      : null;

    if (user && body.conversationId && !conversation) {
      throw new ApiError(404, "会话不存在或无权访问。");
    }

    if (user && !conversation) {
      conversation = await prisma.conversation.create({
        data: {
          userId: user.id,
          title: makeConversationTitle(body.message)
        }
      });
    }

    if (conversation) {
      await prisma.message.create({
        data: {
          conversationId: conversation.id,
          role: "user",
          content: body.message,
          model
        }
      });

      if (conversation.title === "新的对话") {
        await prisma.conversation.update({
          where: { id: conversation.id },
          data: { title: makeConversationTitle(body.message) }
        });
      }
    }

    const history = conversation
      ? await prisma.message.findMany({
          where: { conversationId: conversation.id },
          orderBy: { createdAt: "desc" },
          take: 30
        })
      : [];

    const input = conversation
      ? history.reverse().map((message) => ({
          role: normalizeChatRole(message.role),
          content: message.content
        }))
      : [{ role: "user" as const, content: body.message }];

    const encoder = new TextEncoder();
    const conversationId = conversation?.id ?? null;

    const stream = new ReadableStream({
      async start(controller) {
        let assistantText = "";
        let isClosed = false;

        const safeEnqueue = (chunk: string) => {
          if (isClosed || request.signal.aborted) return;
          controller.enqueue(encoder.encode(chunk));
        };

        const heartbeat = setInterval(() => {
          safeEnqueue(toSseComment("heartbeat"));
        }, 15000);

        try {
          safeEnqueue(toSse("meta", { conversationId, model }));

          assistantText = await streamAiResponse(client, model, input, (delta) => {
            safeEnqueue(toSse("delta", { delta }));
          });

          if (conversationId && assistantText.trim()) {
            await prisma.message.create({
              data: {
                conversationId,
                role: "assistant",
                content: assistantText,
                model
              }
            });

            await prisma.conversation.update({
              where: { id: conversationId },
              data: { updatedAt: new Date() }
            });
          }

          safeEnqueue(toSse("done", { ok: true }));
        } catch (error) {
          console.error(error);
          safeEnqueue(toSse("error", { error: getOpenAIErrorMessage(error) }));
        } finally {
          clearInterval(heartbeat);
          isClosed = true;
          controller.close();
        }
      }
    });

    return new Response(stream, {
      headers: {
        "Content-Type": "text/event-stream; charset=utf-8",
        "Cache-Control": "no-cache, no-transform",
        Connection: "keep-alive",
        "X-Accel-Buffering": "no"
      }
    });
  } catch (error) {
    return jsonError(error);
  }
}

import { z } from "zod";
import { getAuthUser, requireAuthUser } from "@/lib/auth";
import { jsonError, jsonOk } from "@/lib/http";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

const createConversationSchema = z.object({
  title: z.string().trim().min(1).max(80).optional()
});

export async function GET() {
  try {
    const user = await getAuthUser();
    if (!user) {
      return jsonOk({ conversations: [] });
    }
    const conversations = await prisma.conversation.findMany({
      where: { userId: user.id },
      orderBy: { updatedAt: "desc" },
      select: {
        id: true,
        title: true,
        createdAt: true,
        updatedAt: true,
        _count: { select: { messages: true } }
      }
    });

    return jsonOk({ conversations });
  } catch (error) {
    return jsonError(error);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireAuthUser();
    const body = createConversationSchema.parse(await request.json().catch(() => ({})));
    const conversation = await prisma.conversation.create({
      data: {
        userId: user.id,
        title: body.title || "新的对话"
      }
    });

    return jsonOk({ conversation }, 201);
  } catch (error) {
    return jsonError(error);
  }
}

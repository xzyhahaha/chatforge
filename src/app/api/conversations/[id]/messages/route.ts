import { requireAuthUser } from "@/lib/auth";
import { ApiError, jsonError, jsonOk } from "@/lib/http";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(_request: Request, context: RouteContext) {
  try {
    const user = await requireAuthUser();
    const { id } = await context.params;

    const conversation = await prisma.conversation.findFirst({
      where: { id, userId: user.id },
      select: { id: true, title: true }
    });

    if (!conversation) {
      throw new ApiError(404, "会话不存在或无权访问。");
    }

    const messages = await prisma.message.findMany({
      where: { conversationId: id },
      orderBy: { createdAt: "asc" }
    });

    return jsonOk({ conversation, messages });
  } catch (error) {
    return jsonError(error);
  }
}

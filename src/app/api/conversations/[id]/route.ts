import { z } from "zod";
import { requireAuthUser } from "@/lib/auth";
import { ApiError, jsonError, jsonOk } from "@/lib/http";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

type RouteContext = {
  params: Promise<{ id: string }>;
};

const updateConversationSchema = z.object({
  title: z.string().trim().min(1).max(80)
});

export async function PATCH(request: Request, context: RouteContext) {
  try {
    const user = await requireAuthUser();
    const { id } = await context.params;
    const body = updateConversationSchema.parse(await request.json());

    const existing = await prisma.conversation.findFirst({
      where: { id, userId: user.id },
      select: { id: true }
    });

    if (!existing) {
      throw new ApiError(404, "会话不存在或无权访问。");
    }

    const conversation = await prisma.conversation.update({
      where: { id },
      data: { title: body.title }
    });

    return jsonOk({ conversation });
  } catch (error) {
    return jsonError(error);
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  try {
    const user = await requireAuthUser();
    const { id } = await context.params;

    // 删除时必须同时带 userId 条件，防止越权删除别人的会话。
    const result = await prisma.conversation.deleteMany({
      where: { id, userId: user.id }
    });

    if (result.count === 0) {
      throw new ApiError(404, "会话不存在或无权访问。");
    }

    return jsonOk({ ok: true });
  } catch (error) {
    return jsonError(error);
  }
}

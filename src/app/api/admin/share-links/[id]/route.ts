import { requireAdminUser } from "@/lib/auth";
import { ApiError, jsonError, jsonOk } from "@/lib/http";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function DELETE(_request: Request, context: RouteContext) {
  try {
    const user = await requireAdminUser();
    const { id } = await context.params;
    const result = await prisma.shareLink.updateMany({
      where: { id, createdById: user.id, revokedAt: null },
      data: { revokedAt: new Date() }
    });

    if (result.count === 0) {
      throw new ApiError(404, "分享链接不存在或已停用。");
    }

    return jsonOk({ ok: true });
  } catch (error) {
    return jsonError(error);
  }
}

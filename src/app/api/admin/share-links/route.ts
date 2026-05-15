import { z } from "zod";
import { requireAdminUser } from "@/lib/auth";
import { ApiError, jsonError, jsonOk } from "@/lib/http";
import { prisma } from "@/lib/prisma";
import { createShareLink, shareLinkSelect } from "@/lib/share-links";

export const runtime = "nodejs";

const createShareLinkSchema = z.object({
  label: z.string().trim().max(80).optional()
});

function buildShareUrl(request: Request, token: string) {
  const url = new URL("/chat", request.url);
  url.searchParams.set("share", token);
  return url.toString();
}

export async function GET() {
  try {
    const user = await requireAdminUser();
    const shareLinks = await prisma.shareLink.findMany({
      where: { createdById: user.id },
      orderBy: { createdAt: "desc" },
      take: 50,
      select: shareLinkSelect
    });

    return jsonOk({ shareLinks });
  } catch (error) {
    return jsonError(error);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireAdminUser();
    const body = createShareLinkSchema.parse(await request.json().catch(() => ({})));
    const label = body.label || null;
    const { token, shareLink } = await createShareLink(user.id, label);

    return jsonOk({ shareLink: { ...shareLink, token, shareUrl: buildShareUrl(request, token) } }, 201);
  } catch (error) {
    if (error instanceof SyntaxError) {
      return jsonError(new ApiError(400, "请求参数不正确，请检查后重试。"));
    }
    return jsonError(error);
  }
}

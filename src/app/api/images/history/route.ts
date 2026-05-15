import { getAuthUser } from "@/lib/auth";
import { jsonError, jsonOk } from "@/lib/http";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

export async function GET() {
  try {
    const user = await getAuthUser();
    if (!user) {
      return jsonOk({ images: [] });
    }
    const images = await prisma.imageGeneration.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      take: 60
    });

    return jsonOk({ images });
  } catch (error) {
    return jsonError(error);
  }
}

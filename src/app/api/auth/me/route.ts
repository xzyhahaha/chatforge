import { getAuthUser } from "@/lib/auth";
import { jsonError, jsonOk } from "@/lib/http";

export const runtime = "nodejs";

export async function GET() {
  try {
    const user = await getAuthUser();
    return jsonOk({ user });
  } catch (error) {
    return jsonError(error);
  }
}

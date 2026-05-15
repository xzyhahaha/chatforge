import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { AUTH_COOKIE_NAME, isAdminEmail } from "@/lib/env";
import { ApiError } from "@/lib/http";
import { prisma } from "@/lib/prisma";
import { verifyAuthToken } from "@/lib/jwt";

export type AuthUser = {
  id: string;
  email: string;
  name: string | null;
  isAdmin: boolean;
};

export async function getAuthUser(): Promise<AuthUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(AUTH_COOKIE_NAME)?.value;
  if (!token) return null;

  const payload = await verifyAuthToken(token);
  if (!payload) return null;

  // 每次请求都从数据库确认用户仍存在，避免已删除账号继续访问。
  const user = await prisma.user.findUnique({
    where: { id: payload.userId },
    select: { id: true, email: true, name: true }
  });

  return user ? { ...user, isAdmin: isAdminEmail(user.email) } : null;
}

export async function requireAuthUser() {
  const user = await getAuthUser();
  if (!user) {
    throw new ApiError(401, "请先登录后再访问。");
  }

  return user;
}

export async function requireAdminUser() {
  const user = await requireAuthUser();
  if (!user.isAdmin) {
    throw new ApiError(403, "当前账号没有管理员权限。");
  }

  return user;
}

export function setAuthCookie(response: NextResponse, token: string) {
  response.cookies.set(AUTH_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7
  });
}

export function clearAuthCookie(response: NextResponse) {
  response.cookies.set(AUTH_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0
  });
}

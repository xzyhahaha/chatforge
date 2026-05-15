import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { z } from "zod";
import { setAuthCookie } from "@/lib/auth";
import { isAdminEmail } from "@/lib/env";
import { ApiError, jsonError } from "@/lib/http";
import { signAuthToken } from "@/lib/jwt";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

const registerSchema = z.object({
  email: z.string().trim().email().max(320).transform((value) => value.toLowerCase()),
  password: z.string().min(8).max(72),
  name: z.string().trim().max(60).optional()
});

export async function POST(request: Request) {
  try {
    const body = registerSchema.parse(await request.json());

    const existing = await prisma.user.findUnique({
      where: { email: body.email },
      select: { id: true }
    });

    if (existing) {
      throw new ApiError(409, "该邮箱已注册，请直接登录。");
    }

    // 密码使用 bcrypt 算法加盐哈希，数据库永远不保存明文密码。
    const passwordHash = await bcrypt.hash(body.password, 12);
    const user = await prisma.user.create({
      data: {
        email: body.email,
        passwordHash,
        name: body.name || body.email.split("@")[0]
      },
      select: { id: true, email: true, name: true }
    });

    const token = await signAuthToken({ userId: user.id, email: user.email });
    const response = NextResponse.json({ user: { ...user, isAdmin: isAdminEmail(user.email) } }, { status: 201 });
    setAuthCookie(response, token);

    return response;
  } catch (error) {
    return jsonError(error);
  }
}

import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { z } from "zod";
import { setAuthCookie } from "@/lib/auth";
import { isAdminEmail } from "@/lib/env";
import { ApiError, jsonError } from "@/lib/http";
import { signAuthToken } from "@/lib/jwt";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

const loginSchema = z.object({
  email: z.string().trim().email().max(320).transform((value) => value.toLowerCase()),
  password: z.string().min(1).max(72)
});

export async function POST(request: Request) {
  try {
    const body = loginSchema.parse(await request.json());
    const user = await prisma.user.findUnique({
      where: { email: body.email }
    });

    const isValid = user ? await bcrypt.compare(body.password, user.passwordHash) : false;
    if (!user || !isValid) {
      // 不区分邮箱是否存在，避免账号枚举。
      throw new ApiError(401, "邮箱或密码不正确。");
    }

    const token = await signAuthToken({ userId: user.id, email: user.email });
    const response = NextResponse.json({
      user: { id: user.id, email: user.email, name: user.name, isAdmin: isAdminEmail(user.email) }
    });
    setAuthCookie(response, token);

    return response;
  } catch (error) {
    return jsonError(error);
  }
}

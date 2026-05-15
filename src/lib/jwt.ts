import { jwtVerify, SignJWT } from "jose";
import { getJwtSecret } from "@/lib/env";

export type AuthPayload = {
  userId: string;
  email: string;
};

function getSecretKey() {
  const secret = getJwtSecret();
  if (!secret) {
    throw new Error("JWT_SECRET is not configured");
  }

  return new TextEncoder().encode(secret);
}

export async function signAuthToken(payload: AuthPayload) {
  // JWT 只保存最小身份信息，业务数据始终从数据库读取。
  return new SignJWT({ email: payload.email })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(payload.userId)
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(getSecretKey());
}

export async function verifyAuthToken(token: string): Promise<AuthPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getSecretKey());
    const userId = payload.sub;
    const email = payload.email;

    if (!userId || typeof email !== "string") return null;
    return { userId, email };
  } catch {
    return null;
  }
}

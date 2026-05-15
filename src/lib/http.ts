import { NextResponse } from "next/server";
import { ZodError } from "zod";

export class ApiError extends Error {
  status: number;
  publicMessage: string;

  constructor(status: number, publicMessage: string) {
    super(publicMessage);
    this.status = status;
    this.publicMessage = publicMessage;
  }
}

export function jsonOk<T>(data: T, status = 200) {
  return NextResponse.json(data, { status });
}

export function jsonError(error: unknown) {
  if (error instanceof ApiError) {
    return NextResponse.json({ error: error.publicMessage }, { status: error.status });
  }

  if (error instanceof ZodError) {
    return NextResponse.json({ error: "请求参数不正确，请检查后重试。" }, { status: 400 });
  }

  console.error(error);
  const message = error instanceof Error ? error.message : String(error);
  if (message.includes("DATABASE_URL") || message.includes("Can't reach database server")) {
    return NextResponse.json(
      { error: "数据库连接未配置或不可用，请检查 DATABASE_URL 和 PostgreSQL 连接。" },
      { status: 500 }
    );
  }

  return NextResponse.json({ error: "服务暂时不可用，请稍后重试。" }, { status: 500 });
}

export function getOpenAIErrorMessage(error: unknown) {
  const status = typeof error === "object" && error !== null && "status" in error ? Number(error.status) : 0;
  const code = typeof error === "object" && error !== null && "code" in error ? String(error.code) : "";

  if (status === 401) return "Sub2API 或 OpenAI API Key 无效，请检查服务端环境变量。";
  if (status === 402) return "OpenAI 账户额度不足，请检查账单状态。";
  if (status === 408 || code === "ETIMEDOUT") return "OpenAI 请求超时，请稍后重试。";
  if (status === 429) return "OpenAI 请求过于频繁或额度不足，请稍后重试。";
  if (status >= 500) return "OpenAI 服务暂时不可用，请稍后重试。";

  return "AI 请求失败，请稍后重试。";
}

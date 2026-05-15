import { createHash, randomBytes } from "node:crypto";
import { ApiError } from "@/lib/http";
import { prisma } from "@/lib/prisma";

const SHARE_TOKEN_BYTES = 32;
const SHARE_TOKEN_PREFIX_LENGTH = 10;
const SHARE_TOKEN_PATTERN = /^[A-Za-z0-9_-]{32,160}$/;

export type ShareAccess = {
  id: string;
};

export const shareLinkSelect = {
  id: true,
  tokenPrefix: true,
  label: true,
  createdAt: true,
  revokedAt: true,
  lastUsedAt: true,
  useCount: true
} as const;

function normalizeShareToken(token: string | null | undefined) {
  const normalized = token?.trim();
  if (!normalized) return "";
  if (!SHARE_TOKEN_PATTERN.test(normalized)) {
    throw new ApiError(403, "分享链接无效或已停用。");
  }
  return normalized;
}

function hashShareToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export function createRawShareToken() {
  return randomBytes(SHARE_TOKEN_BYTES).toString("base64url");
}

export async function createShareLink(createdById: string, label: string | null) {
  const token = createRawShareToken();
  const shareLink = await prisma.shareLink.create({
    data: {
      tokenHash: hashShareToken(token),
      tokenPrefix: token.slice(0, SHARE_TOKEN_PREFIX_LENGTH),
      label,
      createdById
    },
    select: shareLinkSelect
  });

  return { token, shareLink };
}

export async function consumeShareToken(token: string | null | undefined): Promise<ShareAccess | null> {
  const normalized = normalizeShareToken(token);
  if (!normalized) return null;

  const tokenHash = hashShareToken(normalized);
  const shareLink = await prisma.shareLink.findFirst({
    where: { tokenHash, revokedAt: null },
    select: { id: true }
  });

  if (!shareLink) {
    throw new ApiError(403, "分享链接无效或已停用。");
  }

  const result = await prisma.shareLink.updateMany({
    where: { id: shareLink.id, revokedAt: null },
    data: {
      lastUsedAt: new Date(),
      useCount: { increment: 1 }
    }
  });

  if (result.count === 0) {
    throw new ApiError(403, "分享链接无效或已停用。");
  }

  return { id: shareLink.id };
}

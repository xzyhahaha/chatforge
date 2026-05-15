import { ApiError } from "@/lib/http";
import { getRateLimitConfig } from "@/lib/env";
import { prisma } from "@/lib/prisma";

type GuestRateLimitBucket = {
  minuteEvents: number[];
  dayEvents: number[];
};

const guestRateLimitBuckets = new Map<string, GuestRateLimitBucket>();

export async function consumeOpenAIRateLimit(userId: string) {
  const { perMinute, perDay } = getRateLimitConfig();
  const now = Date.now();
  const minuteStart = new Date(now - 60 * 1000);
  const dayStart = new Date(now - 24 * 60 * 60 * 1000);

  // 第一版使用数据库事件表限流，不依赖 Redis；后续可在这里替换为 Redis 计数器。
  const [minuteCount, dayCount] = await prisma.$transaction([
    prisma.rateLimitEvent.count({
      where: { userId, route: "openai", createdAt: { gte: minuteStart } }
    }),
    prisma.rateLimitEvent.count({
      where: { userId, route: "openai", createdAt: { gte: dayStart } }
    })
  ]);

  if (minuteCount >= perMinute) {
    throw new ApiError(429, `请求过于频繁，每分钟最多 ${perMinute} 次。`);
  }

  if (dayCount >= perDay) {
    throw new ApiError(429, `今日 AI 请求次数已达上限（${perDay} 次）。`);
  }

  await prisma.rateLimitEvent.create({
    data: { userId, route: "openai" }
  });

  if (Math.random() < 0.03) {
    await prisma.rateLimitEvent.deleteMany({
      where: {
        createdAt: { lt: new Date(now - 2 * 24 * 60 * 60 * 1000) }
      }
    });
  }
}

export function consumeGuestOpenAIRateLimit(guestKey: string) {
  const { perMinute, perDay } = getRateLimitConfig();
  const now = Date.now();
  const minuteFloor = now - 60 * 1000;
  const dayFloor = now - 24 * 60 * 60 * 1000;
  const bucket = guestRateLimitBuckets.get(guestKey) ?? {
    minuteEvents: [],
    dayEvents: []
  };

  bucket.minuteEvents = bucket.minuteEvents.filter((timestamp) => timestamp >= minuteFloor);
  bucket.dayEvents = bucket.dayEvents.filter((timestamp) => timestamp >= dayFloor);

  if (bucket.minuteEvents.length >= perMinute) {
    throw new ApiError(429, `游客体验请求过于频繁，每分钟最多 ${perMinute} 次。`);
  }

  if (bucket.dayEvents.length >= perDay) {
    throw new ApiError(429, `游客体验今日 AI 请求次数已达上限（${perDay} 次）。`);
  }

  bucket.minuteEvents.push(now);
  bucket.dayEvents.push(now);
  guestRateLimitBuckets.set(guestKey, bucket);
}

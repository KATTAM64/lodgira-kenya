import { headers } from "next/headers";
import { db } from "./store";

const WINDOW_MS = 15 * 60 * 1000;

export async function clientIp() {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "unknown";
}

export async function rateLimit(bucket: string, limit = 10) {
  const key = `${bucket}:${await clientIp()}`;
  const now = Date.now();
  const entry = db.rateLimits.get(key);
  if (!entry || entry.resetAt < now) {
    db.rateLimits.set(key, { count: 1, resetAt: now + WINDOW_MS });
    return true;
  }
  entry.count += 1;
  return entry.count <= limit;
}

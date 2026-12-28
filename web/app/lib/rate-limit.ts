import { headers } from "next/headers";

type Bucket = { count: number; reset: number };
const buckets = new Map<string, Bucket>();

// shortcut: process-local limiter; use a shared store when running multiple instances.
function hit(key: string, limit: number, windowMs: number) {
  const now = Date.now();
  const bucket = buckets.get(key);
  if (!bucket || bucket.reset <= now) {
    if (buckets.size > 5000) {
      for (const [name, entry] of buckets)
        if (entry.reset <= now) buckets.delete(name);
    }
    buckets.set(key, { count: 1, reset: now + windowMs });
    return true;
  }
  if (bucket.count >= limit) return false;
  bucket.count += 1;
  return true;
}

export async function allowAddress(
  scope: string,
  limit: number,
  windowMs = 60_000,
) {
  const requestHeaders = await headers();
  const address =
    requestHeaders.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    requestHeaders.get("x-real-ip") ||
    "local";
  return hit(scope + ":ip:" + address, limit, windowMs);
}

export function allowActor(scope: string, id: string, limit: number) {
  return hit(scope + ":user:" + id, limit, 60_000);
}

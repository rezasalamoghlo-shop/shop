import { createHash } from "node:crypto";

type SecuritySeverity = "info" | "warning" | "critical";
type WindowEntry = { count: number; resetAt: number };

const windows = new Map<string, WindowEntry>();

function fingerprint(request: Request) {
  const ip = request.headers.get("x-real-ip")?.trim() || "unknown";
  return createHash("sha256").update(ip).digest("hex").slice(0, 20);
}

/**
 * Emits structured, PII-minimized events to the platform's server logs.
 * Do not pass passwords, tokens, request bodies, phone numbers, or addresses.
 */
export function recordSecurityEvent(
  request: Request,
  event: string,
  severity: SecuritySeverity = "warning",
  metadata: Record<string, string | number | boolean> = {},
) {
  const requestId = (request.headers.get("x-vercel-id") || "").slice(0, 120);
  console.warn(JSON.stringify({
    type: "galaxy_security_event",
    event,
    severity,
    route: new URL(request.url).pathname,
    method: request.method,
    client_fingerprint: fingerprint(request),
    request_id: requestId || undefined,
    timestamp: new Date().toISOString(),
    metadata,
  }));
}

/**
 * Best-effort per-function-instance limiter. It is not a distributed counter;
 * production-wide enforcement should be staged in Vercel Firewall.
 */
export function checkLocalRateLimit(
  request: Request,
  bucket: string,
  limit: number,
  windowMs: number,
) {
  const key = bucket + ":" + fingerprint(request);
  const now = Date.now();
  const current = windows.get(key);
  if (!current || current.resetAt <= now) {
    windows.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, remaining: limit - 1 };
  }
  if (current.count >= limit) {
    recordSecurityEvent(request, "rate_limit_exceeded", "warning", { bucket, limit });
    return { allowed: false, remaining: 0 };
  }
  current.count += 1;
  if (windows.size > 5_000) {
    for (const [entryKey, entry] of windows) if (entry.resetAt <= now) windows.delete(entryKey);
  }
  return { allowed: true, remaining: Math.max(0, limit - current.count) };
}

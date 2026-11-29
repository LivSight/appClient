import { getAnalyticsClient } from "@/lib/analytics/client";
import { logger } from "@/lib/logger";

const MAX_LEN = 200;

/** Scrub URLs, tokens, emails, and UUIDs from exception text before analytics. */
export function scrubExceptionMessage(raw: string): string {
  return raw
    .replace(/https?:\/\/\S+/gi, "[url]")
    .replace(/Bearer\s+\S+/gi, "Bearer [redacted]")
    .replace(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g, "[email]")
    .replace(
      /\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/gi,
      "[id]",
    )
    .slice(0, MAX_LEN);
}

/** Fire-and-forget scrubbed `$exception` to PostHog; no-op when analytics disabled. */
export function captureScrubbedException(error: unknown): void {
  const client = getAnalyticsClient();
  if (!client) return;

  const message =
    error instanceof Error
      ? scrubExceptionMessage(error.message || error.name || "Error")
      : scrubExceptionMessage(String(error ?? "unknown"));
  const type = error instanceof Error ? error.name || "Error" : "unknown";

  try {
    client.capture("$exception", {
      $exception_message: message,
      $exception_type: type.slice(0, 80),
    });
  } catch (e) {
    logger.warn("analytics", "captureScrubbedException failed", e);
  }
}

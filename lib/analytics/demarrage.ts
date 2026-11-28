import { elapsedSeconds } from "@/lib/analytics/performance";

let bootstrapAtMs: number | null = null;
let captured = false;

/** Call once as early as possible (e.g. root layout module load). */
export function markAppBootstrap(nowMs: number = Date.now()): void {
  if (bootstrapAtMs == null) bootstrapAtMs = nowMs;
}

/**
 * Returns `duree_s` the first time interactive UI is ready; later calls return null.
 * Requires a prior `markAppBootstrap`.
 */
export function tryCaptureDemarrageSeconds(nowMs: number = Date.now()): number | null {
  if (captured || bootstrapAtMs == null) return null;
  captured = true;
  return elapsedSeconds(bootstrapAtMs, nowMs);
}

export function resetDemarrageForTesting(): void {
  bootstrapAtMs = null;
  captured = false;
}

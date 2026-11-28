/** Slow-API threshold for `api_latence_lente` (seconds). */
export const API_SLOW_THRESHOLD_S = 3;

/** Elapsed wall time in seconds between two `Date.now()`-style marks. */
export function elapsedSeconds(startedAtMs: number, nowMs: number = Date.now()): number {
  return Math.max(0, (nowMs - startedAtMs) / 1000);
}

export function isSlowApi(duree_s: number, thresholdSec: number = API_SLOW_THRESHOLD_S): boolean {
  return duree_s >= thresholdSec;
}

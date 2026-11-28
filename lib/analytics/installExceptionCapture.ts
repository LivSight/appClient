import { captureScrubbedException } from "@/lib/analytics/scrubException";
import { logger } from "@/lib/logger";

let installed = false;

/**
 * Chains a scrubbed PostHog `$exception` capture onto RN's global handler.
 * Does not replace Sentry — previous handler (if any) is still invoked.
 */
export function installScrubbedExceptionCapture(): void {
  if (installed) return;
  installed = true;

  try {
    // ErrorUtils is a RN global; avoid hard dependency for web/jest without it.
    const errorUtils = (globalThis as { ErrorUtils?: {
      getGlobalHandler?: () => ((error: Error, isFatal?: boolean) => void) | undefined;
      setGlobalHandler?: (handler: (error: Error, isFatal?: boolean) => void) => void;
    } }).ErrorUtils;

    if (!errorUtils?.getGlobalHandler || !errorUtils?.setGlobalHandler) return;

    const previous = errorUtils.getGlobalHandler();
    errorUtils.setGlobalHandler((error, isFatal) => {
      captureScrubbedException(error);
      previous?.(error, isFatal);
    });
  } catch (e) {
    logger.warn("analytics", "installScrubbedExceptionCapture failed", e);
  }
}

export function resetExceptionCaptureForTesting(): void {
  installed = false;
}

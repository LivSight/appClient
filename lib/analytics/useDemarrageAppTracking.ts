import { useEffect } from "react";
import { tryCaptureDemarrageSeconds } from "@/lib/analytics/demarrage";
import { track } from "@/lib/analytics/events";

/** Fires `demarrage_app` once when `interactive` becomes true. */
export function useDemarrageAppTracking(interactive: boolean): void {
  useEffect(() => {
    if (!interactive) return;
    const duree_s = tryCaptureDemarrageSeconds();
    if (duree_s == null) return;
    track("demarrage_app", { duree_s });
  }, [interactive]);
}

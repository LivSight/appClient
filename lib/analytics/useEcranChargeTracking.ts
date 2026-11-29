import { useEffect, useRef } from "react";
import { shouldEmitEcranCharge } from "@/lib/analytics/ecranCharge";
import { track } from "@/lib/analytics/events";
import { elapsedSeconds } from "@/lib/analytics/performance";

/**
 * Fires `ecran_charge` once per screen mount when `ready` becomes true.
 * Uses stable `$screen` names for `ecran`. Independent of `$screen` navigation events.
 */
export function useEcranChargeTracking(input: { ecran: string; ready: boolean }): void {
  const startedAtRef = useRef<number | null>(null);
  const emittedRef = useRef(false);

  useEffect(() => {
    startedAtRef.current = Date.now();
    emittedRef.current = false;
  }, [input.ecran]);

  useEffect(() => {
    if (startedAtRef.current == null) {
      startedAtRef.current = Date.now();
    }
    if (!shouldEmitEcranCharge({ ready: input.ready, alreadyEmitted: emittedRef.current })) {
      return;
    }
    emittedRef.current = true;
    track("ecran_charge", {
      ecran: input.ecran,
      duree_s: elapsedSeconds(startedAtRef.current),
    });
  }, [input.ecran, input.ready]);
}

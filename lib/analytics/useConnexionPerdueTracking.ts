import { useEffect, useRef } from "react";
import {
  nextConnexionPerdueState,
  normalizeReseauType,
} from "@/lib/analytics/connexionPerdue";
import { track } from "@/lib/analytics/events";
import { loadNetInfo } from "@/lib/analytics/netInfoGate";
import { logger } from "@/lib/logger";

/** Listens for online→offline and fires `connexion_perdue` with flap debounce. */
export function useConnexionPerdueTracking(): void {
  const wasOnlineRef = useRef<boolean | null>(null);
  const lastEmitAtRef = useRef(0);

  useEffect(() => {
    const NetInfo = loadNetInfo();
    if (!NetInfo) return;

    const unsubscribe = NetInfo.addEventListener((state) => {
      try {
        const isOnline = state.isConnected === true && state.isInternetReachable !== false;
        const { emit, lastEmitAtMs } = nextConnexionPerdueState({
          wasOnline: wasOnlineRef.current,
          isOnline,
          lastEmitAtMs: lastEmitAtRef.current,
          nowMs: Date.now(),
        });
        wasOnlineRef.current = isOnline;
        lastEmitAtRef.current = lastEmitAtMs;
        if (!emit) return;
        track("connexion_perdue", {
          type_reseau: normalizeReseauType(state.type) ?? "unknown",
        });
      } catch (e) {
        logger.warn("analytics", "connexion_perdue listener failed", e);
      }
    });
    return unsubscribe;
  }, []);
}

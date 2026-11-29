import { useEffect, useRef } from "react";
import { produitRechercheDecision } from "@/lib/analytics/inventoryEngagement";
import { track } from "@/lib/analytics/events";

const PRODUCT_SEARCH_TRACK_DELAY_MS = 400;

/**
 * Fires `produit_recherche` once per settled stock query (debounced) with the
 * result count only. Clearing the field resets dedupe so the same text can
 * emit again later. No-op while the list is not ready.
 */
export function useProduitRechercheTracking(input: {
  ready: boolean;
  query: string;
  nbResultats: number;
}): void {
  const lastKeyRef = useRef<string | null>(null);

  useEffect(() => {
    if (input.query.trim().length === 0) {
      lastKeyRef.current = null;
      return;
    }
    if (!input.ready) return;

    const handle = setTimeout(() => {
      const decision = produitRechercheDecision({
        ready: true,
        query: input.query,
        nbResultats: input.nbResultats,
        lastKey: lastKeyRef.current,
      });
      lastKeyRef.current = decision.nextKey;
      if (decision.props) track("produit_recherche", decision.props);
    }, PRODUCT_SEARCH_TRACK_DELAY_MS);

    return () => clearTimeout(handle);
  }, [input.ready, input.query, input.nbResultats]);
}

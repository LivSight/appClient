export const CONNEXION_PERDUE_DEBOUNCE_MS = 2_000;

export function nextConnexionPerdueState(input: {
  wasOnline: boolean | null;
  isOnline: boolean;
  lastEmitAtMs: number;
  nowMs: number;
  debounceMs?: number;
}): { emit: boolean; lastEmitAtMs: number } {
  const debounceMs = input.debounceMs ?? CONNEXION_PERDUE_DEBOUNCE_MS;
  if (input.wasOnline === true && input.isOnline === false) {
    if (input.nowMs - input.lastEmitAtMs < debounceMs) {
      return { emit: false, lastEmitAtMs: input.lastEmitAtMs };
    }
    return { emit: true, lastEmitAtMs: input.nowMs };
  }
  return { emit: false, lastEmitAtMs: input.lastEmitAtMs };
}

/** Map NetInfo-ish type strings to a short safe label (no PII). */
export function normalizeReseauType(type: string | null | undefined): string | undefined {
  if (!type) return undefined;
  const t = type.toLowerCase();
  if (t === "wifi" || t === "cellular" || t === "none" || t === "unknown" || t === "bluetooth" || t === "ethernet" || t === "wimax" || t === "vpn" || t === "other") {
    return t;
  }
  return "other";
}

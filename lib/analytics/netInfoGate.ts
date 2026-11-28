import { logger } from "@/lib/logger";

export type NetInfoLike = {
  addEventListener: (
    listener: (state: {
      isConnected: boolean | null;
      isInternetReachable: boolean | null;
      type: string;
    }) => void,
  ) => () => void;
};

/**
 * Load NetInfo only when the native module is present.
 * Existing Expo dev clients built before this dependency was added throw on import —
 * catch that so the rest of the app still boots; `connexion_perdue` stays off until rebuild.
 */
export function loadNetInfo(): NetInfoLike | null {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const mod = require("@react-native-community/netinfo");
    const NetInfo = (mod?.default ?? mod) as NetInfoLike | undefined;
    if (!NetInfo || typeof NetInfo.addEventListener !== "function") return null;
    return NetInfo;
  } catch (e) {
    logger.warn("analytics", "NetInfo native module unavailable; connexion_perdue disabled", e);
    return null;
  }
}

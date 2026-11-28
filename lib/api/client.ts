import { track } from "@/lib/analytics/events";
import { normalizeEndpoint } from "@/lib/analytics/mappers";
import { elapsedSeconds, isSlowApi } from "@/lib/analytics/performance";
import { authSession } from "@/lib/auth/session";

export type ApiFetchDeps = {
  getAccessToken: () => Promise<string | null>;
  /** Called after a 401; returns a new access token or null if refresh failed. */
  forceRefreshAccessToken: () => Promise<string | null>;
  fetchFn?: typeof fetch;
  /** Injectable clock for tests (ms). Defaults to `Date.now`. */
  now?: () => number;
};

function buildHeaders(init?: RequestInit): Headers {
  const headers = new Headers(init?.headers ?? undefined);
  if (!headers.has("accept")) {
    headers.set("accept", "application/json");
  }
  return headers;
}

export function createApiFetch(deps: ApiFetchDeps) {
  const fetchFn = deps.fetchFn ?? fetch;
  const now = deps.now ?? Date.now;

  async function send(url: string, init: RequestInit | undefined, token: string | null): Promise<Response> {
    const headers = buildHeaders(init);
    if (token) {
      headers.set("Authorization", `Bearer ${token}`);
    }
    return fetchFn(url, {
      ...init,
      headers,
    });
  }

  function reportOutcome(res: Response, url: string, startedAtMs: number): Response {
    const duree_s = elapsedSeconds(startedAtMs, now());
    const endpoint = normalizeEndpoint(url);
    if (isSlowApi(duree_s)) {
      track("api_latence_lente", { endpoint, statut: res.status, duree_s });
    }
    if (res.status >= 500) {
      track("erreur_api", { endpoint, statut: res.status, duree_s });
    }
    return res;
  }

  function reportNetworkFailure(url: string, startedAtMs: number): void {
    const duree_s = elapsedSeconds(startedAtMs, now());
    const endpoint = normalizeEndpoint(url);
    if (isSlowApi(duree_s)) {
      track("api_latence_lente", { endpoint, statut: 0, duree_s });
    }
    track("erreur_api", { endpoint, statut: 0, duree_s });
  }

  return async function apiFetch(url: string, init?: RequestInit): Promise<Response> {
    const token = await deps.getAccessToken();
    const startedAtMs = now();

    try {
      const res = await send(url, init, token);
      if (res.status !== 401) return reportOutcome(res, url, startedAtMs);

      // Refresh once and retry once. If the refresh token itself is rejected,
      // the session layer clears storage and emits the invalidation event.
      const newToken = await deps.forceRefreshAccessToken();
      if (!newToken) return reportOutcome(res, url, startedAtMs);

      track("requete_reessayee", {
        endpoint: normalizeEndpoint(url),
        motif: "auth_refresh",
      });

      return reportOutcome(await send(url, init, newToken), url, startedAtMs);
    } catch (e) {
      reportNetworkFailure(url, startedAtMs);
      throw e;
    }
  };
}

export const apiFetch = createApiFetch({
  getAccessToken: () => authSession.getAccessToken(),
  forceRefreshAccessToken: () => authSession.forceRefreshAccessToken(),
});

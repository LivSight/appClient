import { createApiFetch } from "@/lib/api/client";
import { track } from "@/lib/analytics/events";

jest.mock("@/lib/analytics/events", () => ({
  track: jest.fn(),
}));

const trackMock = track as jest.MockedFunction<typeof track>;

function mockResponse(status: number, body = "") {
  return {
    ok: status >= 200 && status < 300,
    status,
    text: async () => body,
  } as Response;
}

describe("apiFetch", () => {
  let mockFetch: jest.Mock;
  let getAccessToken: jest.Mock;
  let forceRefreshAccessToken: jest.Mock;
  let now: jest.Mock;
  let apiFetch: ReturnType<typeof createApiFetch>;

  beforeEach(() => {
    mockFetch = jest.fn();
    getAccessToken = jest.fn();
    forceRefreshAccessToken = jest.fn(async () => null);
    now = jest.fn(() => 1_000);
    trackMock.mockClear();
    apiFetch = createApiFetch({
      getAccessToken,
      forceRefreshAccessToken,
      fetchFn: mockFetch,
      now,
    });
  });

  it("adds Authorization Bearer header when a token is present", async () => {
    getAccessToken.mockResolvedValue("access-token-abc");
    mockFetch.mockResolvedValue(mockResponse(200, "{}"));

    await apiFetch("http://localhost:4040/api/transactions", { method: "GET" });

    expect(mockFetch).toHaveBeenCalledWith(
      "http://localhost:4040/api/transactions",
      expect.objectContaining({
        method: "GET",
        headers: expect.any(Headers),
      }),
    );

    const headers = mockFetch.mock.calls[0][1].headers as Headers;
    expect(headers.get("Authorization")).toBe("Bearer access-token-abc");
  });

  it("does not add Authorization when logged out", async () => {
    getAccessToken.mockResolvedValue(null);
    mockFetch.mockResolvedValue(mockResponse(200, "{}"));

    await apiFetch("http://localhost:4040/api/transactions");

    const headers = mockFetch.mock.calls[0][1].headers as Headers;
    expect(headers.get("Authorization")).toBeNull();
  });

  it("merges accept application/json by default", async () => {
    getAccessToken.mockResolvedValue(null);
    mockFetch.mockResolvedValue(mockResponse(200, "{}"));

    await apiFetch("http://localhost:4040/api/transactions");

    const headers = mockFetch.mock.calls[0][1].headers as Headers;
    expect(headers.get("accept")).toBe("application/json");
  });

  it("preserves a custom accept header", async () => {
    getAccessToken.mockResolvedValue(null);
    mockFetch.mockResolvedValue(mockResponse(200, "{}"));

    await apiFetch("http://localhost:4040/api/transactions", {
      headers: { accept: "text/plain" },
    });

    const headers = mockFetch.mock.calls[0][1].headers as Headers;
    expect(headers.get("accept")).toBe("text/plain");
  });

  it("refreshes and retries once on 401", async () => {
    getAccessToken.mockResolvedValue("expired-token");
    forceRefreshAccessToken.mockResolvedValue("fresh-token");
    mockFetch
      .mockResolvedValueOnce(mockResponse(401, "Unauthorized"))
      .mockResolvedValueOnce(mockResponse(200, "{}"));

    const res = await apiFetch("http://localhost:4040/api/transactions");

    expect(res.status).toBe(200);
    expect(forceRefreshAccessToken).toHaveBeenCalledTimes(1);
    expect(mockFetch).toHaveBeenCalledTimes(2);
    const retryHeaders = mockFetch.mock.calls[1][1].headers as Headers;
    expect(retryHeaders.get("Authorization")).toBe("Bearer fresh-token");
  });

  it("returns the original 401 when refresh fails", async () => {
    getAccessToken.mockResolvedValue("expired-token");
    forceRefreshAccessToken.mockResolvedValue(null);
    mockFetch.mockResolvedValue(mockResponse(401, "Unauthorized"));

    const res = await apiFetch("http://localhost:4040/api/transactions");

    expect(res.status).toBe(401);
    expect(mockFetch).toHaveBeenCalledTimes(1);
  });

  it("does not retry more than once when the retry also gets 401", async () => {
    getAccessToken.mockResolvedValue("expired-token");
    forceRefreshAccessToken.mockResolvedValue("fresh-token");
    mockFetch.mockResolvedValue(mockResponse(401, "Unauthorized"));

    const res = await apiFetch("http://localhost:4040/api/transactions");

    expect(res.status).toBe(401);
    expect(forceRefreshAccessToken).toHaveBeenCalledTimes(1);
    expect(mockFetch).toHaveBeenCalledTimes(2);
  });

  it("does not refresh on non-401 errors", async () => {
    getAccessToken.mockResolvedValue("access-token-abc");
    mockFetch.mockResolvedValue(mockResponse(500, "Server error"));

    const res = await apiFetch("http://localhost:4040/api/transactions");

    expect(res.status).toBe(500);
    expect(forceRefreshAccessToken).not.toHaveBeenCalled();
  });

  it("forwards method and body unchanged", async () => {
    getAccessToken.mockResolvedValue("access-token-abc");
    mockFetch.mockResolvedValue(mockResponse(200, "{}"));
    const body = new FormData();

    await apiFetch("http://localhost:4040/api/transactions", {
      method: "POST",
      body,
    });

    expect(mockFetch).toHaveBeenCalledWith(
      "http://localhost:4040/api/transactions",
      expect.objectContaining({
        method: "POST",
        body,
      }),
    );
  });

  describe("performance / reliability analytics", () => {
    it("does not track analytics on a fast successful response", async () => {
      getAccessToken.mockResolvedValue("tok");
      now.mockReturnValueOnce(1_000).mockReturnValueOnce(1_500);
      mockFetch.mockResolvedValue(mockResponse(200, "{}"));

      await apiFetch("http://localhost:4040/api/transactions");

      expect(trackMock).not.toHaveBeenCalled();
    });

    it("tracks api_latence_lente when a successful call takes >= 3s", async () => {
      getAccessToken.mockResolvedValue("tok");
      now.mockReturnValueOnce(1_000).mockReturnValueOnce(4_200);
      mockFetch.mockResolvedValue(mockResponse(200, "{}"));

      await apiFetch("http://localhost:4040/api/packages");

      expect(trackMock).toHaveBeenCalledTimes(1);
      expect(trackMock).toHaveBeenCalledWith("api_latence_lente", {
        endpoint: "/api/packages",
        statut: 200,
        duree_s: 3.2,
      });
    });

    it("tracks erreur_api with duree_s on 5xx", async () => {
      getAccessToken.mockResolvedValue("tok");
      now.mockReturnValueOnce(1_000).mockReturnValueOnce(1_800);
      mockFetch.mockResolvedValue(mockResponse(503, "oops"));

      await apiFetch("http://localhost:4040/api/users/42/transactions");

      expect(trackMock).toHaveBeenCalledWith("erreur_api", {
        endpoint: "/api/users/:id/transactions",
        statut: 503,
        duree_s: 0.8,
      });
    });

    it("tracks both erreur_api and api_latence_lente on a slow 5xx", async () => {
      getAccessToken.mockResolvedValue("tok");
      now.mockReturnValueOnce(1_000).mockReturnValueOnce(5_000);
      mockFetch.mockResolvedValue(mockResponse(500, "fail"));

      await apiFetch("http://localhost:4040/api/transactions");

      expect(trackMock).toHaveBeenCalledWith("api_latence_lente", {
        endpoint: "/api/transactions",
        statut: 500,
        duree_s: 4,
      });
      expect(trackMock).toHaveBeenCalledWith("erreur_api", {
        endpoint: "/api/transactions",
        statut: 500,
        duree_s: 4,
      });
    });

    it("tracks erreur_api with statut 0 on network failure and rethrows", async () => {
      getAccessToken.mockResolvedValue("tok");
      now.mockReturnValueOnce(1_000).mockReturnValueOnce(1_250);
      mockFetch.mockRejectedValue(new TypeError("Network request failed"));

      await expect(apiFetch("http://localhost:4040/api/transactions")).rejects.toThrow(
        "Network request failed",
      );

      expect(trackMock).toHaveBeenCalledWith("erreur_api", {
        endpoint: "/api/transactions",
        statut: 0,
        duree_s: 0.25,
      });
    });

    it("tracks requete_reessayee once when refreshing after 401", async () => {
      getAccessToken.mockResolvedValue("expired");
      forceRefreshAccessToken.mockResolvedValue("fresh");
      now.mockReturnValue(1_000);
      mockFetch
        .mockResolvedValueOnce(mockResponse(401, "Unauthorized"))
        .mockResolvedValueOnce(mockResponse(200, "{}"));

      await apiFetch("http://localhost:4040/api/transactions");

      expect(trackMock).toHaveBeenCalledWith("requete_reessayee", {
        endpoint: "/api/transactions",
        motif: "auth_refresh",
      });
      expect(trackMock).toHaveBeenCalledTimes(1);
    });

    it("does not track requete_reessayee when refresh fails", async () => {
      getAccessToken.mockResolvedValue("expired");
      forceRefreshAccessToken.mockResolvedValue(null);
      now.mockReturnValue(1_000);
      mockFetch.mockResolvedValue(mockResponse(401, "Unauthorized"));

      await apiFetch("http://localhost:4040/api/transactions");

      expect(trackMock).not.toHaveBeenCalled();
    });
  });
});

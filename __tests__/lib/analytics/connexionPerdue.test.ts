import { nextConnexionPerdueState } from "@/lib/analytics/connexionPerdue";

describe("nextConnexionPerdueState", () => {
  it("emits when transitioning online → offline outside debounce", () => {
    const r = nextConnexionPerdueState({
      wasOnline: true,
      isOnline: false,
      lastEmitAtMs: 0,
      nowMs: 5_000,
      debounceMs: 2_000,
    });
    expect(r.emit).toBe(true);
    expect(r.lastEmitAtMs).toBe(5_000);
  });

  it("suppresses flaps inside debounce window", () => {
    const r = nextConnexionPerdueState({
      wasOnline: true,
      isOnline: false,
      lastEmitAtMs: 4_500,
      nowMs: 5_000,
      debounceMs: 2_000,
    });
    expect(r.emit).toBe(false);
    expect(r.lastEmitAtMs).toBe(4_500);
  });

  it("does not emit offline → online or unknown → offline", () => {
    expect(
      nextConnexionPerdueState({
        wasOnline: false,
        isOnline: true,
        lastEmitAtMs: 0,
        nowMs: 10_000,
      }).emit,
    ).toBe(false);
    expect(
      nextConnexionPerdueState({
        wasOnline: null,
        isOnline: false,
        lastEmitAtMs: 0,
        nowMs: 10_000,
      }).emit,
    ).toBe(false);
  });
});

import {
  API_SLOW_THRESHOLD_S,
  elapsedSeconds,
  isSlowApi,
} from "@/lib/analytics/performance";

describe("elapsedSeconds", () => {
  it("returns fractional seconds between marks", () => {
    expect(elapsedSeconds(1_000, 2_500)).toBe(1.5);
  });

  it("floors at zero when clock goes backwards", () => {
    expect(elapsedSeconds(5_000, 4_000)).toBe(0);
  });
});

describe("isSlowApi", () => {
  it("uses the 3s default threshold", () => {
    expect(API_SLOW_THRESHOLD_S).toBe(3);
    expect(isSlowApi(2.99)).toBe(false);
    expect(isSlowApi(3)).toBe(true);
    expect(isSlowApi(4.2)).toBe(true);
  });

  it("accepts an override threshold", () => {
    expect(isSlowApi(1.5, 1)).toBe(true);
    expect(isSlowApi(0.5, 1)).toBe(false);
  });
});

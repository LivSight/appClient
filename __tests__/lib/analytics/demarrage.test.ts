import {
  markAppBootstrap,
  resetDemarrageForTesting,
  tryCaptureDemarrageSeconds,
} from "@/lib/analytics/demarrage";

describe("demarrage_app helpers", () => {
  beforeEach(() => {
    resetDemarrageForTesting();
  });

  it("returns duree_s once from bootstrap to interactive", () => {
    markAppBootstrap(1_000);
    expect(tryCaptureDemarrageSeconds(2_500)).toBe(1.5);
    expect(tryCaptureDemarrageSeconds(3_000)).toBeNull();
  });

  it("returns null if bootstrap was never marked", () => {
    expect(tryCaptureDemarrageSeconds(2_000)).toBeNull();
  });
});

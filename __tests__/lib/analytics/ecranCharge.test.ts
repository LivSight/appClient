import { shouldEmitEcranCharge } from "@/lib/analytics/ecranCharge";

describe("shouldEmitEcranCharge", () => {
  it("emits once when ready becomes true", () => {
    expect(shouldEmitEcranCharge({ ready: false, alreadyEmitted: false })).toBe(false);
    expect(shouldEmitEcranCharge({ ready: true, alreadyEmitted: false })).toBe(true);
    expect(shouldEmitEcranCharge({ ready: true, alreadyEmitted: true })).toBe(false);
  });
});

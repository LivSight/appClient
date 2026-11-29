describe("loadNetInfo", () => {
  beforeEach(() => {
    jest.resetModules();
  });

  it("returns null when the native module throws on require", () => {
    jest.doMock("@react-native-community/netinfo", () => {
      throw new Error("NativeModule.RNCNetInfo is null");
    });
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { loadNetInfo } = require("@/lib/analytics/netInfoGate");
    expect(loadNetInfo()).toBeNull();
  });

  it("returns the module when addEventListener is available", () => {
    const addEventListener = jest.fn(() => jest.fn());
    jest.doMock("@react-native-community/netinfo", () => ({
      __esModule: true,
      default: { addEventListener },
    }));
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { loadNetInfo } = require("@/lib/analytics/netInfoGate");
    expect(loadNetInfo()?.addEventListener).toBe(addEventListener);
  });
});

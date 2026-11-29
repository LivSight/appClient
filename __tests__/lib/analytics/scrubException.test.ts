import { scrubExceptionMessage } from "@/lib/analytics/scrubException";

describe("scrubExceptionMessage", () => {
  it("redacts urls, bearer tokens, emails and uuids", () => {
    const raw =
      "Failed https://gw.example.com/api/users/e25791eb-c678-4bf8-acee-aa9117a7c819 Bearer abc.def.ghi for a@b.co";
    expect(scrubExceptionMessage(raw)).toBe(
      "Failed [url] Bearer [redacted] for [email]",
    );
  });

  it("truncates long messages", () => {
    expect(scrubExceptionMessage("x".repeat(300)).length).toBe(200);
  });
});

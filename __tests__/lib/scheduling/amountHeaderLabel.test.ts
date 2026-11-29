import { amountHeaderLabel } from "@/lib/scheduling/amountHeaderLabel";

describe("amountHeaderLabel", () => {
  it.each(["completed", "delivered", "collected_at_office", "Completed", " DELIVERED "])(
    "shows MONTANT COLLECTÉ when COD and finished (%s)",
    (status) => {
      expect(amountHeaderLabel({ cashCollect: true, status })).toBe("MONTANT COLLECTÉ");
    },
  );

  it.each(["pending", "processing", "scheduled", "postponed", "unreachable", "client_absent"])(
    "shows MONTANT À COLLECTER when COD and not finished (%s)",
    (status) => {
      expect(amountHeaderLabel({ cashCollect: true, status })).toBe("MONTANT À COLLECTER");
    },
  );

  it.each(["failed", "cancelled", "canceled"])(
    "shows MONTANT À COLLECTER when COD and cancelled/failed (%s)",
    (status) => {
      expect(amountHeaderLabel({ cashCollect: true, status })).toBe("MONTANT À COLLECTER");
    },
  );

  it.each(["completed", "delivered", "collected_at_office", "pending", "failed"])(
    "shows MONTANT TOTAL when not COD regardless of status (%s)",
    (status) => {
      expect(amountHeaderLabel({ cashCollect: false, status })).toBe("MONTANT TOTAL");
    },
  );

  it("treats collect_cash alias as COD", () => {
    expect(amountHeaderLabel({ collectCash: true, status: "completed" })).toBe("MONTANT COLLECTÉ");
    expect(amountHeaderLabel({ collectCash: true, status: "pending" })).toBe("MONTANT À COLLECTER");
  });

  it("prefers explicit cashCollect over collectCash when both set", () => {
    expect(amountHeaderLabel({ cashCollect: false, collectCash: true, status: "completed" })).toBe(
      "MONTANT TOTAL",
    );
  });

  it("shows MONTANT TOTAL when COD flags are absent", () => {
    expect(amountHeaderLabel({ status: "completed" })).toBe("MONTANT TOTAL");
  });
});

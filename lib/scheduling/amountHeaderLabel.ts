/**
 * Finished delivery statuses that imply cash was collected when COD is on.
 * Keep aligned with {@link FINISHED} in `deliveryDetailLabels.ts` / reports.
 */
const FINISHED = new Set(["completed", "delivered", "collected_at_office"]);

export type AmountHeaderLabelInput = {
  /** Preferred COD flag (`Transaction.cash_collect`). */
  cashCollect?: boolean | null;
  /** Alias (`Transaction.collect_cash`). Used only when `cashCollect` is undefined/null. */
  collectCash?: boolean | null;
  status?: string | null;
};

function isCashCollect(input: AmountHeaderLabelInput): boolean {
  if (typeof input.cashCollect === "boolean") return input.cashCollect;
  if (typeof input.collectCash === "boolean") return input.collectCash;
  return false;
}

function isFinished(status?: string | null): boolean {
  return FINISHED.has((status ?? "").trim().toLowerCase());
}

/**
 * Amount card header on livraison detail: collected vs still to collect vs total (non-COD).
 * Uses COD flag + finished status — neither alone is enough.
 */
export function amountHeaderLabel(input: AmountHeaderLabelInput): string {
  if (!isCashCollect(input)) return "MONTANT TOTAL";
  if (isFinished(input.status)) return "MONTANT COLLECTÉ";
  return "MONTANT À COLLECTER";
}

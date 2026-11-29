# LIV-121 — Fix collected amount label

Plan for [LIV-121](https://linear.app/livsight-sarl/issue/LIV-121/client-app-fix-collected-amount-label):
on the **delivery details** screen, show **MONTANT COLLECTÉ** only when cash collection is
confirmed (COD + finished status), otherwise **MONTANT À COLLECTER** for COD awaiting
collection, and keep **MONTANT TOTAL** when not collecting cash.

**Branch:** `edjou/liv-121-client-app-fix-collected-amount-label`  
**Base for PRs:** `staging`  
**Last updated:** 2026-11-29  
**Current phase:** complete (code + verification) — PR on human request

---

## Agent rules (all agents — Cursor, Claude Code, other)

These rules apply to **every** agent working this plan (including Claude Code on Linear).

1. **Propose first → human OK** before any edit to this MD, the Linear issue (text or checkboxes),
   or application code.
2. **Open questions anytime** — pause while unanswered; do not proceed past unresolved questions.
3. **Ask before reading the codebase** when audit/design/impl needs it (Phase 0 already approved
   a repo read for planning; later phases still ask if scope expands).
4. **Phases follow Linear checkboxes** — use the [Linear checkbox map](#linear-checkbox-map);
   do not invent out-of-scope work without asking. Propose dropping/editing unnecessary
   checkboxes; apply only after human OK; keep the map in sync.
5. **Linear may be updated by Claude Code too** — re-fetch the issue before flipping boxes;
   only complete still-open items for the finished phase; do not fight other agents’ updates.
6. Honor the [Hard gate](#hard-gate--linear--github-rules-claude-code--any-agent) and
   [Agent handoff protocol](#agent-handoff-protocol-every-phase) below.

---

## Hard gate — Linear ↔ GitHub rules (Claude Code / any agent)

**Do not start coding, continue a phase, or create any commit on this issue unless the same
Linear linking rules as Cursor’s user rule “Linear ↔ GitHub” are configured and will be
applied.** Commits are how the branch links to Linear — missing those rules means work must
not begin, not only that PRs are blocked.

Required rules (must all be true):

| Rule | Requirement |
|---|---|
| Issue signal | Work is explicitly for **LIV-121** (branch, user, or Linear URL) |
| Branch name | Use Linear’s git branch name: `edjou/liv-121-client-app-fix-collected-amount-label` (contains `liv-121`) |
| **Commits (mandatory while coding)** | Conventional Commits, English, imperative; every commit on this work **must** link LIV-121 via subject `[LIV-121]` and/or body/trailer `Refs LIV-121` (use `Fixes LIV-121` only when the human says the issue is finished) |
| PR title | Conventional Commit + `[LIV-121]` (when a PR is requested) |
| PR body | Near the top: `Fixes LIV-121` (finishes) or `Refs LIV-121` (partial / related) |
| No invented links | Do not invent other Linear IDs |

If these rules are **not** configured in the agent/session, the agent must:

1. **Stop immediately** — do not write or edit application code
2. Tell the human that Linear ↔ GitHub linking is missing or incomplete
3. Refuse to code, commit, update this plan’s phase status as Done, or open a PR until the rules match

Paste or confirm this block is present **before starting to code** (Phase 1+):

```text
Linear ↔ GitHub (required before coding): branch includes liv-121; every commit links LIV-121
(Refs/Fixes); PR title has [LIV-121]; PR body has Fixes/Refs LIV-121; do not invent Linear IDs.
```

---

## Agent handoff protocol (every phase)

**Before writing any code for a phase:** re-check the [Hard gate](#hard-gate--linear--github-rules-claude-code--any-agent) and [Agent rules](#agent-rules-all-agents--cursor-claude-code-other). If Linear commit-linking rules are not configured, stop — do not code. Ask before codebase reads; propose code edits and wait for human OK.

When an agent (Cursor, Claude Code, or other) **finishes a phase**:

1. **Propose** MD updates (phase **Done**, **Current phase**, **Exit notes**); wait for human OK,
   then apply.
2. Run the phase’s verification (`npm test` scoped as listed, or full suite if unspecified).
3. **Re-fetch** LIV-121 from Linear. **Propose** which still-open checkboxes this phase completed
   per [Linear checkbox map](#linear-checkbox-map); wait for human OK; then flip only those
   `- [ ]` → `- [x]` (preserve all other description text; do not invent boxes). Multi-phase
   items only when this phase is the last required one. If Linear update fails, record that in
   Exit notes and continue.
4. **Commit** all approved phase work **including this markdown update**, using Conventional
   Commits English, scope `stock` / detail / labels as appropriate, and **always** link LIV-121 in the
   commit (see Hard gate).
5. Do **not** start the next phase in the same commit unless the human explicitly asks.
6. Do **not** open a PR unless the human explicitly asks (then base `staging`, title/body per
   Linear rules).

Suggested commit shape when closing a phase:

```text
fix(livraison): <phase summary> [LIV-121]

Refs LIV-121
```

Use `docs:` if the phase only updated planning/docs. Use `test:` if tests-only. Never omit the
LIV-121 link on commits for this branch.

**Code permission:** Do not write or change production code unless (a) Linear ↔ GitHub rules
are configured for commits as above, and (b) the human explicitly allows implementation for
the current phase after a proposed plan of edits. Docs-only phases still require human OK
before editing this file, and LIV-121-linked commits when committing.

---

## Validated product decisions (2026-11-29)

| Topic | Decision |
|---|---|
| Screen in scope | **`app/livraison-detail/[id].tsx` only** (delivery details) |
| Expedition detail | **Out of scope** (same binary pattern exists; expédition creation forces `cash_collect: false`) |
| Confirmed collection | **`cash_collect` (or `collect_cash`) === true** AND status in finished set: `completed`, `delivered`, `collected_at_office` |
| Awaiting collection | COD (`cash_collect`) and status **not** finished → **MONTANT À COLLECTER** |
| Non-COD | **MONTANT TOTAL** (unchanged) |
| Failed / cancelled / injoignable / postponed / en cours | If COD → **MONTANT À COLLECTER** (never **COLLECTÉ**); if non-COD → **MONTANT TOTAL** |
| Amount value | Keep showing existing `amount` / `amountDueXaf`; do not change formatting or other detail rows |
| Backend field | No new API field; client has no `amount_paid` on detail `Transaction` — use `cash_collect` + finished status as collection confirmation |
| “Not status alone” | Finished non-COD must not show **COLLECTÉ**; COD alone (not finished) must not show **COLLECTÉ** |

### Label mapping (authoritative)

| `cash_collect` | Status | Label |
|---|---|---|
| `true` | `completed` / `delivered` / `collected_at_office` | **MONTANT COLLECTÉ** |
| `true` | anything else (pending, processing, failed, cancelled, postponed, …) | **MONTANT À COLLECTER** |
| `false` / absent | any | **MONTANT TOTAL** |

---

## Linear checkbox map

Source: LIV-121 tasks + acceptance criteria. Phase **Done** means the mapped boxes may be proposed for
flip after human OK (multi-phase items only on the **last** required phase).

| Linear item (verbatim summary) | Phase(s) |
|---|---|
| Display **MONTANT À COLLECTER** for deliveries awaiting collection | **1** (helper), **2** (wire) — flip on **2** |
| Display **MONTANT COLLECTÉ** for completed deliveries with confirmed payment collection | **1**, **2** — flip on **2** |
| Determine the label from actual collection status, not delivery status alone | **1** (last for this box) |
| Verify appropriate labels for failed, cancelled, and other delivery statuses | **1** (unit cases), **3** (verify) — flip on **3** |
| AC: completed + confirmed collection of 7 500 FCFA → **MONTANT COLLECTÉ — 7 500 FCFA** | **2** (UI), **3** (verify) — flip on **3** |
| AC: Deliveries without confirmed collection do not falsely show **MONTANT COLLECTÉ** | **1**, **3** — flip on **3** |
| AC: Other delivery details and amounts remain unchanged | **2**, **3** — flip on **3** |

---

## Phase status

| Phase | Name | Status | Owner / agent | Completed |
|---|---|---|---|---|
| 0 | Preconditions & Linear gate | Done (branch + plan) | Cursor | 2026-11-29 |
| 1 | Pure amount-header label helper (TDD) | Done | Cursor | 2026-11-29 |
| 2 | Wire helper into livraison-detail | Done | Cursor | 2026-11-29 |
| 3 | Verification (tests + AC checklist) | Done | Cursor | 2026-11-29 |

Statuses: `Not started` · `In progress` · `Blocked` · `Done`

---

## Context snapshot (Phase 0 repo read)

| Piece | Today | Relation to LIV-121 |
|---|---|---|
| `app/livraison-detail/[id].tsx` | `amountHeaderLabel: collectCash ? "MONTANT À COLLECTER" : "MONTANT TOTAL"` | Bug: never switches to **COLLECTÉ** after finish |
| `components/TransactionDetailCardLivaison.tsx` | Renders `amountHeaderLabel` + amount + FCFA | Pass new label string only; no layout change expected |
| `cash_collect` / `collect_cash` | Explicit COD flag on `Transaction` | Required for COLLECTÉ / À COLLECTER |
| Finished statuses | Same set as `deliveryDetailLabels` / reports: `completed`, `delivered`, `collected_at_office` | Proxy for “collection confirmed” with COD |
| `amount_paid` | Reports API only — **not** on detail `Transaction` | Do not depend on it for this fix |
| `app/expedition-detail/[id].tsx` | Same binary COD label | Out of scope |
| `lib/scheduling/deliveryDetailLabels.ts` | Date/banner labels; `FINISHED` set | Reuse finished-status concept; prefer shared helper or colocated pure fn |
| `lib/scheduling/amountHeaderLabel.ts` | Pure label helper (Phase 1) | COD + finished → COLLECTÉ; COD + else → À COLLECTER; else TOTAL |
| Existing tests | `__tests__/lib/scheduling/amountHeaderLabel.test.ts` (22 cases) | Green as of Phase 1 |

---

## Conventions (all implementation phases)

- TDD mandatory: failing tests **before** production code for the label helper.
- Prefer a pure function (e.g. under `lib/scheduling/` or `lib/api/`) so logic is unit-tested without mounting the screen.
- UI text stays French; use `AppText` / existing card — no new `Text` from react-native.
- Typography / tokens: no ad-hoc fonts; this change is label string only unless wiring requires style edits.
- Use `@/lib/logger` — no new `console.log`.
- Do not change amount formatting (`formatFcfa`) or non-amount detail rows.

---

## Phase 0 — Preconditions & Linear gate

**Status:** Done (branch from `origin/staging` + this plan).

### Scope

- Branch `edjou/liv-121-client-app-fix-collected-amount-label` exists (from `origin/staging`).
- This plan file exists with Agent rules, Hard gate, checkbox map, and validated decisions.
- Product mapping validated with human (2026-11-29).

### Exit notes

- Branch tip is **`origin/staging`** (`1bc5669`).
- No application code yet.
- Do **not** start Phase 1 until the human explicitly says so.

### Commit (when human asks to commit Phase 0)

```text
docs(livraison): add collected amount label plan for LIV-121 [LIV-121]

Refs LIV-121
```

---

## Phase 1 — Pure amount-header label helper (TDD)

**Status:** Done (2026-11-29, Cursor)  
**Goal:** Encode the validated label mapping in a pure, tested helper. Collection confirmation =
COD flag + finished status (not status alone, not COD alone).

### Scope

- Add failing unit tests covering:
  - COD + finished → `MONTANT COLLECTÉ`
  - COD + pending/processing/scheduled/postponed → `MONTANT À COLLECTER`
  - COD + failed/cancelled → `MONTANT À COLLECTER`
  - non-COD + finished → `MONTANT TOTAL`
  - non-COD + other → `MONTANT TOTAL`
  - alias `collect_cash` if the helper accepts raw tx fields
- Implement minimal pure helper to pass tests.
- Prefer colocating finished-status set with existing `FINISHED` / shared constant to avoid drift.

### Out of scope

- Screen wiring (Phase 2); expedition-detail; API / backend changes.

### Verification

- `__tests__/lib/scheduling/amountHeaderLabel.test.ts` — **22 passed**.

### Commit

```text
feat(livraison): add amount header label helper [LIV-121]

Refs LIV-121
```

### Exit notes

- Added `lib/scheduling/amountHeaderLabel.ts` + unit tests; finished set aligned with `deliveryDetailLabels` / reports.
- Linear: flipped task “Determine the label from actual collection status…” (Phase 1 last for that box).
- Do **not** start Phase 2 until the human explicitly says so.

---

## Phase 2 — Wire helper into livraison-detail

**Status:** Done (2026-11-29, Cursor)  
**Goal:** Detail screen uses the helper for `amountHeaderLabel`; amount value and other rows unchanged.

### Scope

- Replace the binary ternary in `app/livraison-detail/[id].tsx` with the helper (`collectCash` + `status`).
- Keep `TransactionDetailCardLivaison` props/API unless a tiny rename helps clarity.
- Confirm badge / payment method lines still driven by `collectCash` as today (no drive-by redesign).

### Out of scope

- Expedition detail; changing fee rows, addresses, status banner, cancel flow.

### Verification

- `amountHeaderLabel` unit tests still green (22); screen wires helper with `cashCollect` + `status`.
- Badge / payment method lines still use `delivery.collectCash` unchanged.

### Commit

```text
fix(livraison): show collected vs to-collect amount label [LIV-121]

Refs LIV-121
```

### Exit notes

- `app/livraison-detail/[id].tsx` calls `amountHeaderLabel({ cashCollect, status })`.
- Linear: flipped “MONTANT À COLLECTER…” and “MONTANT COLLECTÉ…” task boxes.
- Do **not** start Phase 3 until the human explicitly says so.

---

## Phase 3 — Verification (tests + AC checklist)

**Status:** Done (2026-11-29, Cursor)  
**Goal:** Prove ACs and status-matrix behavior; ready for PR when human asks.

### Scope

- Run `npm test` (full suite or agreed scope) — must pass.
- Checklist (manual or test-backed):
  - [x] Completed COD 7 500 → header **MONTANT COLLECTÉ**, amount **7 500** FCFA
  - [x] COD not finished → **MONTANT À COLLECTER**, never **COLLECTÉ**
  - [x] Finished non-COD → **MONTANT TOTAL**, never **COLLECTÉ**
  - [x] Failed/cancelled COD → **MONTANT À COLLECTER**, never **COLLECTÉ**
  - [x] Other detail fields/amounts unchanged vs pre-fix behavior
- Update this plan’s Exit notes / Current phase after human OK.
- Propose Linear checkbox flips per map (only after human OK).

### Out of scope

- Opening a PR unless human asks; production deploy.

### Verification

- `npm test` — **80 suites, 643 passed** (2026-11-29).
- AC checklist signed off via unit tests + wiring review; simulator spot-check optional.

### Commit

```text
docs(livraison): record LIV-121 verification [LIV-121]

Refs LIV-121
```

### Exit notes

- All Linear tasks + ACs flipped after human OK.
- Commits on branch: plan (Phase 0), helper (Phase 1), screen wire (Phase 2), this verification (Phase 3).
- Open PR only when human asks (`Fixes LIV-121`, base `staging`).

---

## Open questions

_None remaining after 2026-11-29 validation._

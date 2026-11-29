# LIV-130 — Inventory management engagement

Plan for [LIV-130](https://linear.app/livsight-sarl/issue/LIV-130/client-mobile-track-inventory-management-engagement):
measure real inventory use in LivSight Client. Only events the current Stock tab can fire
are added. Features with no user action are documented as unavailable.

**Branch:** `edjou/liv-130-client-mobile-track-inventory-management`  
**Base for PRs:** `staging`  
**Living catalog:** [`docs/ANALYTICS_POSTHOG.md`](./ANALYTICS_POSTHOG.md) + `lib/analytics/events.ts`  
**Dashboard (canonical):** [Client operational engagement](https://eu.posthog.com/project/309875/dashboard/1159090) (Production `309875`)  
**Dashboard (design reference):** [Client operational engagement](https://eu.posthog.com/project/309706/dashboard/1159076) (Development `309706`)  
**Last updated:** 2026-11-29  
**Current phase:** 4 done — live Activity verify waits for a Client build

---

## Agent rules (all agents — Cursor, Claude Code, other)

These rules apply to **every** agent working this plan (including Claude Code on Linear).

1. **Propose first → human OK** before any edit to this MD, the Linear issue (text or checkboxes),
   or application code.
2. **Open questions anytime** — pause while unanswered; do not proceed past unresolved questions.
3. **Ask before reading the codebase** when audit/design/impl needs it (the 2026-11-29 repo read
   was approved; later phases still ask if scope expands).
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
| Issue signal | Work is explicitly for **LIV-130** (branch, user, or Linear URL) |
| Branch name | Use Linear’s git branch name: `edjou/liv-130-client-mobile-track-inventory-management` (contains `liv-130`) |
| **Commits (mandatory while coding)** | Conventional Commits, English, imperative; every commit on this work **must** link LIV-130 via subject `[LIV-130]` and/or body/trailer `Refs LIV-130` (use `Fixes LIV-130` only when the human says the issue is finished) |
| PR title | Conventional Commit + `[LIV-130]` (when a PR is requested) |
| PR body | Near the top: `Fixes LIV-130` (finishes) or `Refs LIV-130` (partial / related) |
| No invented links | Do not invent other Linear IDs |

If these rules are **not** configured in the agent/session, the agent must:

1. **Stop immediately** — do not write or edit application code
2. Tell the human that Linear ↔ GitHub linking is missing or incomplete
3. Refuse to code, commit, update this plan’s phase status as Done, or open a PR until the rules match

Paste or confirm this block is present **before starting to code** (Phase 1+):

```text
Linear ↔ GitHub (required before coding): branch includes liv-130; every commit links LIV-130
(Refs/Fixes); PR title has [LIV-130]; PR body has Fixes/Refs LIV-130; do not invent Linear IDs.
```

---

## Agent handoff protocol (every phase)

**Before writing any code for a phase:** re-check the [Hard gate](#hard-gate--linear--github-rules-claude-code--any-agent) and [Agent rules](#agent-rules-all-agents--cursor-claude-code-other). If Linear commit-linking rules are not configured, stop — do not code. Ask before codebase reads; propose code edits and wait for human OK.

When an agent (Cursor, Claude Code, or other) **finishes a phase**:

1. **Propose** MD updates (phase **Done**, **Current phase**, **Exit notes**); wait for human OK,
   then apply.
2. Run the phase’s verification (`npm test` scoped as listed, or full suite if unspecified).
3. **Re-fetch** LIV-130 from Linear. **Propose** which still-open checkboxes this phase completed
   per [Linear checkbox map](#linear-checkbox-map); wait for human OK; then flip only those
   `- [ ]` → `- [x]` (preserve all other description text; do not invent boxes). Multi-phase
   items only when this phase is the last required one. If Linear update fails, record that in
   Exit notes and continue.
4. **Commit** all approved phase work **including this markdown update**, using Conventional
   Commits English, scope `analytics` when appropriate, and **always** link LIV-130 in the
   commit (see Hard gate).
5. Do **not** start the next phase in the same commit unless the human explicitly asks.
6. Do **not** open a PR unless the human explicitly asks (then base `staging`, title/body per
   Linear rules).

Suggested commit shape when closing a phase:

```text
feat(analytics): track stock consultations and product search [LIV-130]

Refs LIV-130
```

Use `docs:` if the phase only updated planning/docs. Never omit the LIV-130 link on commits
for this branch.

**Code permission:** Do not write or change production code unless (a) Linear ↔ GitHub rules
are configured for commits as above, and (b) the human explicitly allows implementation for
the current phase after a proposed plan of edits. Docs-only phases still require human OK
before editing this file, and LIV-130-linked commits when committing.

---

## Validated product decisions (2026-11-29)

| Topic | Decision |
|---|---|
| `stock_consulte` | **Add.** Fires when a Stock tab `listPackages` load finishes. `action`: `ouverture` (first load and later tab focus) or `rafraichissement` (pull-to-refresh). `resultat`: `ok` / `vide` / `erreur`. Counts: `nb_produits`, `qte_totale`, `nb_rupture`, `nb_defectueux`, `nb_alerte` (rows with qty &lt; 3). A failed load sends `erreur` and zeros |
| `produit_recherche` | **Add** on the Stock tab search only. Props: `nb_resultats`, `resultat` (`trouve` \| `vide`). Debounce ~400 ms. No raw query. Delivery product picker stays out |
| Empty search | Keep `recherche_sans_resultat` (`contexte: stock`). Both events may fire on a miss |
| `$screen` / `ecran_charge` | Keep. They are navigation and load time, not aliases of `stock_consulte` |
| Engaged users (LIV-135) | OR in `stock_consulte`. Keep `$screen` name `stock` so history before this build still counts |
| `produit_consulte` | **Unavailable** — stock cards do not open. `info-produit-en-stock` is a delivery step |
| `historique_stock_consulte` | **Unavailable** — no history screen. Today’s stock PDF stays `rapport_visualise` |
| `alerte_stock_consultee` | **Unavailable** — badge, chip, and red quantity only. Volume is `nb_alerte` |
| `reapprovisionnement_demande` | **Unavailable** — add-product CTA is hidden. Hidden submit stays `ajout_stock_soumis` / `ajout_stock_echoue` |
| `app_source` | Existing super property `app_client`. Every new dashboard series filters on it |
| Dashboard | Twin tiles on Development `1159076` and Production `1159090` |
| PII | No product names, search text, credentials, or error message strings |
| Live verify | Activity check waits until a Client build with this code sends events |

---

## Linear checkbox map

Source: LIV-130 acceptance criteria. Phase **Done** means the mapped boxes may be proposed for
flip after human OK (multi-phase items only on the **last** required phase).

| Linear AC (verbatim summary) | Phase(s) |
|---|---|
| Audit existing instrumentation; reuse equivalent names; document any changes | **1** (audit), **3** (docs) |
| All applicable events use `app_source = app_client` and correct env PostHog project | **2** (inherits `register`); confirm in **5** |
| Verify event names, properties and counts in staging before production; no duplicate events or cross-tenant leakage | **5** (last for this box) |
| Do not capture PII, credentials, raw search input or sensitive payloads | **2** (design + tests); confirm in **3** and **5** |
| Document event definitions, trigger semantics, supported properties and unavailable features; verify production events after rollout | **3** (docs); production Activity verify is **post-rollout** (not a code phase) |

---

## Phase status

| Phase | Name | Status | Owner / agent | Completed |
|---|---|---|---|---|
| 0 | Preconditions & Linear gate | Done (branch + plan) | Cursor | 2026-11-29 |
| 1 | Audit which inventory events the app can fire | Done | Cursor | 2026-11-29 |
| 2 | `stock_consulte` + `produit_recherche` (TDD) | Done | Cursor | 2026-11-29 |
| 3 | Document catalog, aliases, unavailable | Done | Cursor | 2026-11-29 |
| 4 | Wire Client operational engagement dashboard | Done | Cursor | 2026-11-29 |
| 5 | Staging Activity verification | Not started | — | — |

Statuses: `Not started` · `In progress` · `Blocked` · `Done`

---

## Phase 0 — Preconditions & Linear gate

**Status:** Done (branch from `origin/staging` + this plan).

### Exit notes

- Branch `edjou/liv-130-client-mobile-track-inventory-management` from `origin/staging` (`1bc5669`).
- Human approved the two-event cut, `nb_alerte`, and dashboard wiring on 2026-11-29.
- Not committed yet (human has not asked for a commit).

---

## Phase 1 — Audit

**Status:** Done (2026-11-29, Cursor) — human approved the cut before code.

### Exit notes

- Stock tab loads packages, shows summary chips, a low-stock badge, client-side search, and a stock PDF button.
- Product cards are not pressable. Add-to-stock is compiled but `SHOW_ADD_PRODUCT_BUTTON` is false.
- Existing signals kept: `$screen` `stock`, `ecran_charge`, `recherche_sans_resultat`, `rapport_visualise`, `ajout_stock_*`, `notification_ouverte`.

---

## Phase 2 — Events (TDD)

**Status:** Done (2026-11-29, Cursor).

### Scope

- `lib/analytics/inventoryEngagement.ts` — pure props + search dedupe.
- `lib/analytics/useProduitRechercheTracking.ts` — debounced capture, query never sent.
- `stock_consulte` from `load()` in `app/(tabs)/stock.tsx`.
- Catalog entries in `lib/analytics/events.ts`.

### Verification

```bash
npx jest __tests__/lib/analytics/inventoryEngagement.test.ts __tests__/lib/analytics/events.test.ts --no-coverage
```

13 tests passed (2026-11-29).

---

## Phase 3 — Docs

**Status:** Done (2026-11-29). Catalog, unavailable names, and the engaged-user formula are in `docs/ANALYTICS_POSTHOG.md`.

---

## Phase 4 — Dashboard

**Status:** Done (2026-11-29). Definitions are **noncanonical** (no data-catalog metric matched).

| Tile | Development | Production |
|---|---|---|
| Board | [1159076](https://eu.posthog.com/project/309706/dashboard/1159076) | [1159090](https://eu.posthog.com/project/309875/dashboard/1159090) |
| Stock consultations (weekly unique users, breakdown `resultat`) | `0JFtTvdR` | `b14dbk9x` |
| Product searches (weekly unique users, breakdown `resultat`) | `cBh0JuGD` | `BbY4uYyI` |
| Low-stock consultations (`nb_alerte` &gt; 0) | `cNeY5lMl` | `pYR0ZmTQ` |
| Weekly engaged users (OR now includes `stock_consulte`) | `Y648TpNq` | `TZwNx6Mn` |

Every series filters `app_source = app_client`. Charts are line charts over 12 weeks (UTC). Inventory charts read 0 until a Client build emits `stock_consulte` and `produit_recherche`.

### Follow-up the same day (existing events only)

Wired on both boards, no new app events: reports viewed (`rapport_visualise` by `type_rapport`), unfinished requests (`demande_echouee` and `demande_abandonnee`), delivery list filters (`courses_filtrees` by `filtre_statut`), notification opens (`notification_ouverte` by `ecran_cible`). Weekly engaged users also include `courses_filtrees` and `notification_ouverte`.

### Linear ACs

Propose after human OK: audit + docs portion of “document definitions” + PII design. Leave staging verify and production Activity verify open.

---

## Phase 5 — Staging Activity verification

**Status:** Not started. Needs a Development/staging Client session after this branch is running.

### Checklist

- `stock_consulte` and `produit_recherche` appear in LivSight Development Activity.
- Properties match the catalog. No product name, no search string.
- `app_source` is `app_client` only (no other app on these event names).
- A miss still also sends `recherche_sans_resultat` with `contexte: stock` — expected, not a duplicate bug.
- Repeat the property check on Production after the store/build rollout.

### Suggested commit (when the human asks)

```text
feat(analytics): track stock consultations and product search [LIV-130]

Refs LIV-130
```

# LIV-133 — Mobile performance and reliability instrumentation

Plan for [LIV-133](https://linear.app/livsight-sarl/issue/LIV-133/client-mobile-instrument-mobile-performance-and-reliability):
measure Client app health (startup, screen load, API errors/latency, connectivity, retries,
exceptions) with scrubbed properties and a valid request denominator — not only opens or
demande submissions.

**Branch:** `edjou/liv-133-client-mobile-instrument-mobile-performance`  
**Base for PRs:** `staging`  
**Living catalog:** [`docs/ANALYTICS_POSTHOG.md`](./ANALYTICS_POSTHOG.md) + `lib/analytics/events.ts`  
**PostHog Development:** LivSight Development `309706`  
**PostHog Production:** [project 309875](https://eu.posthog.com/project/309875)  
**Last updated:** 2026-11-28  
**Current phase:** 0 Done — waiting for human OK to start Phase 1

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
| Issue signal | Work is explicitly for **LIV-133** (branch, user, or Linear URL) |
| Branch name | Use Linear’s git branch name: `edjou/liv-133-client-mobile-instrument-mobile-performance` (contains `liv-133`) |
| **Commits (mandatory while coding)** | Conventional Commits, English, imperative; every commit on this work **must** link LIV-133 via subject `[LIV-133]` and/or body/trailer `Refs LIV-133` (use `Fixes LIV-133` only when the human says the issue is finished) |
| PR title | Conventional Commit + `[LIV-133]` (when a PR is requested) |
| PR body | Near the top: `Fixes LIV-133` (finishes) or `Refs LIV-133` (partial / related) |
| No invented links | Do not invent other Linear IDs |

If these rules are **not** configured in the agent/session, the agent must:

1. **Stop immediately** — do not write or edit application code
2. Tell the human that Linear ↔ GitHub linking is missing or incomplete
3. Refuse to code, commit, update this plan’s phase status as Done, or open a PR until the rules match

Paste or confirm this block is present **before starting to code** (Phase 1+):

```text
Linear ↔ GitHub (required before coding): branch includes liv-133; every commit links LIV-133
(Refs/Fixes); PR title has [LIV-133]; PR body has Fixes/Refs LIV-133; do not invent Linear IDs.
```

---

## Agent handoff protocol (every phase)

**Before writing any code for a phase:** re-check the [Hard gate](#hard-gate--linear--github-rules-claude-code--any-agent) and [Agent rules](#agent-rules-all-agents--cursor-claude-code-other). If Linear commit-linking rules are not configured, stop — do not code. Ask before codebase reads; propose code edits and wait for human OK.

When an agent (Cursor, Claude Code, or other) **finishes a phase**:

1. **Propose** MD updates (phase **Done**, **Current phase**, **Exit notes**); wait for human OK,
   then apply.
2. Run the phase’s verification (`npm test` scoped as listed, or full suite if unspecified). For
   PostHog-only verify phases, verification = MCP/Activity checks documented in Exit notes.
3. **Re-fetch** LIV-133 from Linear. **Propose** which still-open checkboxes this phase completed
   per [Linear checkbox map](#linear-checkbox-map); wait for human OK; then flip only those
   `- [ ]` → `- [x]` (preserve all other description text; do not invent boxes). Multi-phase
   items only when this phase is the last required one. If Linear update fails, record that in
   Exit notes and continue.
4. **Commit** all approved phase work **including this markdown update**, using Conventional
   Commits English, scope `analytics` when appropriate, and **always** link LIV-133 in the
   commit (see Hard gate).
5. Do **not** start the next phase in the same commit unless the human explicitly asks.
6. Do **not** open a PR unless the human explicitly asks (then base `staging`, title/body per
   Linear rules).

Suggested commit shape when closing a phase:

```text
feat(analytics): <phase summary> [LIV-133]

Refs LIV-133
```

Use `docs:` if the phase only updated planning/docs. Use `test:` if tests-only. Never omit the
LIV-133 link on commits for this branch.

**Code permission:** Do not write or change production code unless (a) Linear ↔ GitHub rules
are configured for commits as above, and (b) the human explicitly allows implementation for
the current phase after a proposed plan of edits. Docs-only / PostHog verify phases still
require human OK before editing this file or changing PostHog project settings.

---

## Validated product decisions (2026-11-28)

| Topic | Decision |
|---|---|
| Duration unit | **`duree_s`** (seconds, may be fractional e.g. `1.25`) — human preferred vs sibling `duree_ms`; document unit divergence in catalog |
| Slow API threshold | **`api_latence_lente` when `duree_s` ≥ 3** (constant in code; easy to tune later) |
| Request timing | Time **every** `apiFetch` call (success + failure) for percentiles / error-rate denominator; **do not** emit one PostHog event per success |
| Emit on API path | `erreur_api` (5xx and network failure `statut: 0`), `api_latence_lente` (slow), `requete_reessayee` (401→refresh→retry) |
| `demarrage_app` | **Add** — JS bootstrap → first interactive layout; `{ duree_s }` |
| `ecran_charge` | **Add** — screen open → ready (primary data load where applicable); `{ ecran, duree_s }`; **keep** existing `$screen` |
| `connexion_perdue` | **Add** — connectivity drop while app active (NetInfo or equivalent) |
| `$exception` | **Add/enable** PostHog exception path with scrubbing; avoid noisy duplicate with Sentry (document strategy in Phase 1 design) |
| Property alignment | Reuse sibling **event names** where present; client duration prop = `duree_s` (not `duree_ms`) |
| Endpoint scrubbing | Reuse `normalizeEndpoint` |
| `app_source` | Existing `register({ app_source: "app_client" })` — filter all insights |
| Env PostHog | Dev/staging → `309706`; production → `309875` via `EXPO_PUBLIC_POSTHOG_API_KEY` |
| PII | No PII, credentials, raw search, sensitive payloads; scrub exception URLs/messages |
| Cross-tenant / cross-app | Shared PostHog projects — always filter `app_source = app_client`; merchant groups = **LIV-134** (out of scope) |
| Out of scope | Engagement dashboards (**LIV-135** done), screen UX empty/search (**LIV-132** done), session replay (**LIV-31**), notification depth (**LIV-23**) |
| Base branch | `staging` |
| TDD | Mandatory for helpers + `apiFetch` instrumentation |

---

## Linear checkbox map

Source: LIV-133 acceptance criteria. Phase **Done** means the mapped boxes may be proposed for
flip after human OK (multi-phase items only on the **last** required phase).

| Linear AC (verbatim summary) | Phase(s) |
|---|---|
| Audit existing instrumentation and reuse existing event names where semantically equivalent; document any changes | **1** (audit + design); **4** (docs finalize) — **4** last for “document any changes” |
| All applicable events use `app_source = app_client` and the correct environment-specific PostHog project | Inherit `register`; confirm in **3** (impl) and **5** (staging verify) — **5** last for env verify |
| Verify event names, properties and counts in staging before production; confirm no duplicate events or cross-tenant leakage | **5** (last) |
| Do not capture PII, credentials, raw search input or sensitive payloads | **2–3** (design + tests); confirm in **4–5** |
| Document event definitions, trigger semantics, supported properties and any unavailable features; verify production events after rollout | **4** (docs); production verify = post-merge / rollout Exit notes (not a blocking code phase unless human asks) |

---

## Phase status

| Phase | Name | Status | Owner / agent | Completed |
|---|---|---|---|---|
| 0 | Preconditions & Linear gate | Done (branch + plan) | Cursor | 2026-11-28 |
| 1 | Audit freeze + event/property design | Not started | — | — |
| 2 | Core timing helpers + `apiFetch` instrumentation (TDD) | Not started | — | — |
| 3 | Startup, screen load, connectivity, `$exception` (TDD) | Not started | — | — |
| 4 | Document catalog, units, unavailable, aliases | Not started | — | — |
| 5 | Staging verification checklist | Not started | — | — |

Statuses: `Not started` · `In progress` · `Blocked` · `Done`

---

## Context snapshot (Phase 0 audit, 2026-11-28)

| Existing piece | Role today | Relation to LIV-133 |
|---|---|---|
| `lib/analytics/*` | PostHog client, typed `track()`, identity, `$screen` | Extend catalog; reuse `register` / `normalizeEndpoint` |
| `AnalyticsEvents` (20) | Frozen French `snake_case` | Only reliability event today: `erreur_api` |
| `erreur_api` | 5xx in `apiFetch`; props `endpoint`, `statut` | Extend with `duree_s`; optional `statut: 0` for network |
| `$screen` | Manual stable names + dedupe | Keep; **not** a substitute for `ecran_charge` |
| `Application Opened` | SDK lifecycle | Keep; **not** a substitute for `demarrage_app` |
| `normalizeEndpoint` | Scrub IDs/query from URLs | Reuse for all API events |
| NetInfo / network type | **Not** in deps | Needed for `connexion_perdue` (+ optional type prop) |
| Sentry (`app/_layout.tsx`) | Crashes / traces; `sendDefaultPii: true` | Separate from PostHog; scrub `$exception` carefully |
| Sibling Dev traffic | `demarrage_app` / `ecran_charge` / `api_latence_lente` use **`duree_ms`** | Client uses **`duree_s`** by product decision — document |
| `connexion_perdue`, `requete_reessayee`, `$exception` | Absent from Dev taxonomy | New for client (and possibly first in shared project) |
| Exception autocapture | **Disabled** on Dev project `309706` | May need project setting and/or manual capture |
| LIV-135 note | API reliability = **count** only (no %) | This issue unlocks error **rate** via timed request volume (internal measure / docs; optional follow-up dashboard) |

### Target event contract (v1)

| Event | Trigger | Properties |
|---|---|---|
| `demarrage_app` | First interactive layout after bootstrap | `duree_s` |
| `ecran_charge` | Screen ready (after primary load when applicable) | `ecran`, `duree_s` |
| `erreur_api` | 5xx or network failure on `apiFetch` | `endpoint`, `statut`, `duree_s` |
| `api_latence_lente` | Any finished `apiFetch` with `duree_s` ≥ 3 | `endpoint`, `statut`, `duree_s` |
| `requete_reessayee` | 401 → silent refresh → single retry | `endpoint`, `motif: "auth_refresh"` |
| `connexion_perdue` | Connectivity lost while app active | minimal safe props (e.g. previous type if available) — finalize in Phase 1 |
| `$exception` | Uncaught / captured exception | scrubbed message/stack; no tokens/PII |

SDK super props / device context (`$os`, `$app_version`, …) continue via PostHog RN SDK where available.

---

## Conventions (all implementation phases)

- TDD mandatory: failing tests in `__tests__/lib/analytics/` and `__tests__/api/` **before** production code.
- New events declared in `AnalyticsEvents` first; never capture outside the catalog (except SDK `$exception` / lifecycle if documented).
- Fire-and-forget `track()`; never throw into UX.
- Zero PII; scrub endpoints and exception payloads.
- One capture point per semantic event; dedupe startup / screen / offline flaps where needed.
- Prefer pure helpers (`mappers.ts` or new `lib/analytics/performance*.ts`) + tests.
- UI text stays French; event names stay French `snake_case`.
- Logger: `@/lib/logger` only.

---

## Phase 0 — Preconditions & Linear gate

**Status:** Done (branch from `origin/staging` + this plan).

### Scope

- Confirm Linear branch name and base `staging`.
- Capture validated decisions (duration in **seconds**, 3s slow threshold, event set).
- Write this plan with Agent rules, Hard gate, checkbox map, phases 0–5.
- No application code.

### Verification

- [x] Branch `edjou/liv-133-client-mobile-instrument-mobile-performance` exists from `origin/staging`
- [x] This file present under `docs/`
- [x] Human validated understanding + no remaining product questions (2026-11-28)

### Exit notes

- Repo audit already performed in planning chat (catalog, `apiFetch`, PostHog Dev samples).
- Suggest commit after human OK: `docs(analytics): add LIV-133 performance reliability plan [LIV-133]`

### Suggested commit

```text
docs(analytics): add LIV-133 performance reliability plan [LIV-133]

Refs LIV-133
```

---

## Phase 1 — Audit freeze + event/property design

**Status:** Not started

### Goal

Freeze the capture matrix and any unavailable features before coding. Confirm `$exception` strategy vs Sentry; confirm `ecran_charge` measurement points per major screen; confirm network library choice.

### Scope

- Re-state gap table vs sibling `duree_ms` (document conversion note).
- Decide: PostHog exception autocapture vs manual `captureException` + scrubber.
- List screens for `ecran_charge` (reuse stable `$screen` names).
- Propose dependency for connectivity (`@react-native-community/netinfo` or Expo equivalent) — human OK before add.
- Update this MD context snapshot only after human OK (no app code yet unless human also approves a tiny spike).

### Verification

- Human signs off capture matrix + `$exception` approach.
- No production code required to mark Done (design-only).

### Suggested commit

```text
docs(analytics): freeze LIV-133 capture matrix [LIV-133]

Refs LIV-133
```

---

## Phase 2 — Core timing helpers + `apiFetch` instrumentation (TDD)

**Status:** Not started

### Goal

Instrument API layer: duration in seconds, slow/error/retry events, no success-event flood.

### Scope

- Add typed events to `AnalyticsEvents`: at least `api_latence_lente`, `requete_reessayee`; extend `erreur_api` with `duree_s`.
- Pure helpers: seconds duration from start mark; slow threshold constant `3`.
- `createApiFetch`: time each call; emit `erreur_api` / `api_latence_lente` / `requete_reessayee` as designed.
- Tests in `__tests__/api/client.test.ts` + analytics helper tests.
- Do **not** yet wire startup/screen/offline/`$exception` (Phase 3).

### Verification

```bash
npm test -- --testPathPattern='api/client|lib/analytics'
```

### Suggested commit

```text
feat(analytics): instrument apiFetch latency errors and retries [LIV-133]

Refs LIV-133
```

---

## Phase 3 — Startup, screen load, connectivity, `$exception` (TDD)

**Status:** Not started

### Goal

Complete remaining LIV-133 events with dedupe and scrubbing.

### Scope

- `demarrage_app` once per cold start path.
- `ecran_charge` with stable `ecran` names; no double-fire with `$screen`.
- `connexion_perdue` with connectivity listener + flap dedupe.
- `$exception` per Phase 1 decision; scrub URLs/tokens; document coexistence with Sentry.
- Tests for helpers / hooks; minimal screen wiring as approved.

### Verification

```bash
npm test -- --testPathPattern='lib/analytics|api/client'
npm test
```

### Suggested commit

```text
feat(analytics): add startup screen offline and exception signals [LIV-133]

Refs LIV-133
```

---

## Phase 4 — Document catalog, units, unavailable, aliases

**Status:** Not started

### Goal

Update living docs so dashboards and future agents use the correct units and triggers.

### Scope

- Update `docs/ANALYTICS_POSTHOG.md`: new events, `duree_s`, threshold, sibling `duree_ms` note, `$exception` scrubbing, unavailable items.
- Link this plan from `docs/README.md`.
- Note that LIV-135 “API % unavailable” can be revisited once timed volume exists (optional insight — not required to ship this issue).

### Verification

- Human review of docs.
- Catalog matches `events.ts`.

### Suggested commit

```text
docs(analytics): document LIV-133 performance reliability events [LIV-133]

Refs LIV-133
```

---

## Phase 5 — Staging verification checklist

**Status:** Not started

### Goal

Satisfy AC: verify names/properties/counts in staging (Dev project) before production; no duplicates / cross-app confusion.

### Checklist

- [ ] Events appear in LivSight Development Activity with `app_source = app_client`
- [ ] `duree_s` present and sensible (seconds, not ms-scale numbers)
- [ ] `endpoint` scrubbed (no raw ids/query)
- [ ] No duplicate `ecran_charge` / `$screen` confusion documented
- [ ] Filter by `app_source` — no mistaking agent/livreur traffic
- [ ] No PII in sampled properties
- [ ] Production verify after store/EAS rollout (Exit note; human-driven)

### Suggested commit

```text
docs(analytics): record LIV-133 staging verification [LIV-133]

Refs LIV-133
```

---

## Open questions

_None — human confirmed 2026-11-28 (`duree_s`, 3s threshold, full event set, branch + plan first)._

Phase 1 may still surface implementation choices (`$exception` vs Sentry, NetInfo package) — resolve with human before coding those pieces.

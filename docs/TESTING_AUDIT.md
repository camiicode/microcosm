# Testing Audit — P055-c

Date: 2026-10-22 · Prompt: P055-c (Testing audit) · Scope: facts and a proposed plan only — **no tests were added or fixed in this prompt.**

---

## 1. Framework and tooling

- **Test runner:** Vitest — declared `^2.1.0` in `package.json` `devDependencies` (installed version: **2.1.9**).
- **Assertion library:** Vitest's built-in `expect` (imported from `'vitest'`). No separate assertion library.
- **Config location:** the `test` block inside **`vite.config.ts`** (there is no `vitest.config.ts`): `environment: 'node'`, `include: ['src/**/*.test.ts']`, `globals: false`.
- **Scripts:** `npm test` (`vitest run`), `npm run test:watch`, `npm run test:ui`.
- **CI configured?** **No.** There is no `.github/` directory and no workflow files. Tests run only when a contributor/agent runs them manually.

---

## 2. Current coverage

### Per-file results (`npm test -- --reporter=verbose`, 2026-10-22)

| Test file | Tests | Result |
| --- | --- | --- |
| src/core/\_\_tests\_\_/rng.test.ts | 4 | ✅ pass |
| src/sim/\_\_tests\_\_/ageRegression.test.ts | 1 | ✅ pass |
| src/sim/\_\_tests\_\_/ai.test.ts | 6 | ✅ pass |
| src/sim/\_\_tests\_\_/entity.test.ts | 4 | ✅ pass |
| src/sim/\_\_tests\_\_/factionHome.test.ts | 1 | ✅ pass |
| src/sim/\_\_tests\_\_/homeRange.test.ts | 7 | ✅ pass |
| src/sim/\_\_tests\_\_/populationGrowth.test.ts | 1 | ✅ pass |
| src/sim/\_\_tests\_\_/reproduction.test.ts | 7 | ✅ pass |
| src/sim/\_\_tests\_\_/settlement.test.ts | 6 | ✅ pass |
| src/sim/\_\_tests\_\_/settlementCap.test.ts | 3 | ✅ pass |
| src/sim/\_\_tests\_\_/settlementPersist.test.ts | 2 | ✅ pass |
| src/world/\_\_tests\_\_/fertility.test.ts | 4 | ✅ pass |
| src/world/\_\_tests\_\_/generator.test.ts | 2 | ✅ pass |
| **Total** | **48** | **13/13 files, 48/48, exit 0** |

### Source module inventory (all 39 non-test `.ts` files)

| Module | Lines | Has test? | Test count |
| --- | --- | --- | --- |
| src/cards/deck.ts | 30 | — | 0 |
| src/cards/definitions.ts | 135 | — | 0 |
| src/core/config.ts | 183 | — | 0 |
| src/core/index.ts | 4 | — | 0 |
| src/core/loop.ts | 53 | — | 0 |
| src/core/rng.ts | 15 | ✅ | 4 |
| src/core/save.ts | 151 | — | 0 |
| src/core/state.ts | 206 | — (types only) | 0 |
| src/data/index.ts | 2 | — | 0 |
| src/data/skills.ts | 14 | — | 0 |
| src/data/tools.ts | 15 | — | 0 |
| src/index.ts | 15 | — (barrel) | 0 |
| src/main.ts | 970 | — | 0 |
| src/render/camera.ts | 138 | — | 0 |
| src/render/canvas.ts | 367 | — | 0 |
| src/render/index.ts | 1 | — (barrel) | 0 |
| src/sim/ai.ts | 287 | — | 0 |
| src/sim/entity.ts | 103 | partial | 5 |
| src/sim/faction.ts | 99 | — | 0 |
| src/sim/index.ts | 4 | — (barrel) | 0 |
| src/sim/reproduction.ts | 22 | ✅ | 8 |
| src/sim/settlement.ts | 161 | ✅ | 11 |
| src/sim/tick.ts | 631 | partial | 14 |
| src/ui/leftSidebar.ts | 16 | — | 0 |
| src/ui/log.ts | 20 | — | 0 |
| src/ui/modal.ts | 203 | — | 0 |
| src/ui/modals/card.ts | 66 | — | 0 |
| src/ui/modals/dnaTree.ts | 131 | — | 0 |
| src/ui/modals/settlementDossier.ts | 68 | — | 0 |
| src/ui/sidebars.ts | 3 | — (barrel) | 0 |
| src/ui/tools.ts | 55 | — | 0 |
| src/ui/topbar.ts | 37 | — | 0 |
| src/world/degradation.ts | 53 | — | 0 |
| src/world/generator.ts | 46 | ✅ | 6 |
| src/world/grid.ts | 4 | — | 0 |
| src/world/index.ts | 3 | — (barrel) | 0 |
| src/world/noise.ts | 41 | indirect | 0 direct |
| src/world/terrain.ts | 68 | indirect | 0 direct |

**Summary:**

- Total source modules: **39** (of which 6 are barrels/re-export or pure types)
- Modules with direct tests: **6** (rng, reproduction, entity, settlement, tick, generator)
- Modules without tests: **33** (2 of them — noise, terrain — exercised indirectly through `generateWorld` property tests; `state.ts` is types only)
- Total test files: **13**
- Total tests: **48**
- All passing? **Yes** (13/13 files, 48/48 tests, exit 0)

### Grouped inventory

**A. Modules with tests (covered):**

- `src/core/rng.ts` — mulberry32 determinism, range, uniformity (4).
- `src/sim/reproduction.ts` — `reproEligibility` reasons and precedence (8, incl. age regression).
- `src/sim/settlement.ts` — `stepSettlements`: founding thresholds, spacing, cap, pop recompute, position stability, removal (11).
- `src/world/generator.ts` — green-terrain ratios and fertility-patch properties across 20 seeds (6).

**B. Modules without tests (uncovered):**

- **Core:** `loop.ts`, `save.ts`, `config.ts` (392 lines combined, no assertions anywhere).
- **Sim:** `faction.ts` (`makeFaction`), `ai.ts` (see note below).
- **Cards/data:** `deck.ts`, `definitions.ts`, `data/skills.ts`, `data/tools.ts`.
- **World:** `degradation.ts` (desertification, P016), `noise.ts`/`terrain.ts` (no direct tests), `grid.ts`.
- **UI (10 files, ~606 lines):** `modal.ts`, `modals/*`, `tools.ts`, `topbar.ts`, `log.ts`, `leftSidebar.ts`.
- **Render:** `camera.ts` (pure math — testable without a DOM), `canvas.ts` (needs a canvas/DOM environment).
- **Orchestration:** `main.ts` (970 lines — includes the scout mill-founding logic inline).
- Note: `src/sim/ai.ts` (287 lines, exports `aiTick`) has **no consumer outside barrel re-exports** — the live loop uses `stepAI` from `sim/tick.ts`. Its status (legacy vs. planned) is unclear; it is untested either way.

**C. Modules with partial coverage:**

- `src/sim/tick.ts` (631 lines, the sim's center of gravity): `stepAI` is well covered (13 behavior tests via `ai.test.ts` + `homeRange.test.ts`); `stepSim` + `stepFoodRegen` have **one** integration test (`populationGrowth.test.ts`); `makeChild` gets one birth-clamp assertion; `logFactionStats` and `terrainFoodMax` have **zero** direct tests. Deposit/passive-income/starvation paths inside `stepSim` are untested.
- `src/sim/entity.ts`: `spawnEntity` is covered (5 tests); `tileAt`, `findNearestEntity`, and home-range helpers are not.
- `src/world/generator.ts`: properties covered, but **determinism (same seed → same world) is not asserted anywhere**.

### Test types present today

| Type | Present? | Where |
| --- | --- | --- |
| Unit (pure functions, isolated) | ✅ | rng, reproduction, entity, settlement suites |
| Integration (multiple modules) | ✅ | `populationGrowth.test.ts` (explicitly titled "population growth integration": `stepSim` + `stepFoodRegen` + fixtures) |
| Behavior / scenario | ✅ | `ai.test.ts` (state-machine transitions), `homeRange.test.ts` (500-tick clamp scenarios) |
| Regression | ✅ | `ageRegression.test.ts` |
| Property / statistical | ✅ | `generator.test.ts` + `fertility.test.ts` (properties over 20 seeds) |
| Snapshot | ❌ | none |
| DOM / UI | ❌ | none (environment is `node`; no jsdom/happy-dom installed) |
| Save/load | ❌ | none |

---

## 3. Coverage gaps by risk

**HIGH RISK (data loss, save corruption, critical sim):**

- `src/core/save.ts` (P054, 151 lines, no tests) — serialization/deserialization of the entire game, entity `target` stripping, `Set`↔array revival, corrupt-save backup. A regression here silently destroys player worlds; nothing would catch it.
- `src/core/loop.ts` (53 lines, no tests) — the fixed-timestep loop. P052-fix3 added a try/catch precisely because a throwing `step` silently froze the game; that behavior is not pinned by any test.
- `src/sim/tick.ts` partial (631 lines) — `stepSim` economy (starvation → death, passive income, deposits) has a single shallow integration test; this is the loop every tick runs.
- `src/main.ts` scout/mill founding (inline, ~150 lines of the 970) — founding distance rules were retuned three times (P052-fix2, P053) with no test to pin the 20-tile rule; the logic is untestable as written because it lives inside the rAF callback.

**MEDIUM RISK (gameplay logic, cards, scout):**

- `src/cards/deck.ts` (30 lines) — `drawThree`/`resetDeck` repetition guarantees untested.
- `src/cards/definitions.ts` (135 lines) — 12 card definitions, shape/id uniqueness untested.
- `src/sim/faction.ts` (99 lines) — `makeFaction` construction untested.
- `src/sim/ai.ts` (287 lines) — orphan module, no tests, status unclear.
- `src/world/degradation.ts` (53 lines) — desertification (P016) has no direct test; only indirect exposure.
- `src/world/noise.ts` + `src/world/terrain.ts` (109 lines) — `fbm`/`classifyTerrain`/`tileFood` only indirectly covered.
- `src/core/config.ts` — balance constants drift silently (e.g., `SCOUT_FOUND_MIN_DISTANCE` changed 12→20 in P053 with no assertion).
- `src/render/camera.ts` (138 lines) — `zoomAt`/`screenToWorld` are pure math, trivially testable, currently untested.
- `src/data/skills.ts`, `src/data/tools.ts` — table shape/id uniqueness untested.

**LOW RISK (UI, render):**

- `src/ui/*` (10 files, ~606 lines) — DOM-dependent; testing requires a DOM environment (jsdom/happy-dom), which is a new dev dependency and therefore an R1/R12 decision.
- `src/render/canvas.ts` (367 lines) — drawing code; pixel-level verification not worth it at this stage.
- Barrel/index files (6 files, ≤15 lines) — re-exports only; low value.

---

## 4. Are we doing TDD?

**Honest answer: no. We are doing test-after, in clusters — and coverage has been frozen since P026.**

Evidence from the repo:

1. **Vitest and the first tests arrived together, after the code existed.** `git log -S'vitest' -- package.json` → `4f49b9b` (P012+P013) is the single commit that added the dependency AND the first five test files (`rng`, `ageRegression`, `entity`, `populationGrowth`, `reproduction`). P011 ("vitest setup") has no dedicated commit; the runner landed inside the reproduction port. The tests describe code that already worked — there is no earlier red commit anywhere in the history, which strict TDD would require.
2. **Every test file was created in the same commit as the feature it covers** (`git log --diff-filter=A -- '*.test.ts'`):
   - `d2aa64d` (P014) → `ai.test.ts` created with the AI port
   - `5cc3e66` (P015–P017) → `settlement.test.ts` with settlements
   - `112ebca` (P018–P019) → `settlementCap.test.ts` + `generator.test.ts`
   - `9f1810e` (P021) → `homeRange.test.ts`
   - `53b7d0a` (P023–P026) → `factionHome.test.ts`
   Same-commit tests are test-*alongside*/test-after, never test-first.
3. **The last commit that added a test case was `53b7d0a` (P023–P026).** After it, test touches are maintenance only — verified per commit (`git show <c> -- '*.test.ts' | grep '^\+.*it('` returns nothing):
   - `5bd4b1e` (P026-fix-v2) — assertion retune
   - `44125ac` (P033-a), `a2dd628` (P034), `78ab88c` (P046-a) — fixture field updates (e.g., adding `seed: 0` to `WorldState` fixtures)
   - `4108f32` (P036) — 4 maintenance lines
4. **Every prompt from P046-b to P054 shipped code with zero test changes** — 13 commits: `3a74645`, `24a1de9`, `3abff92`, `b002888`, `187f7f9`, `a489e23`, `256a8fd`, `569d798`, `38c0a52`, `4e48eb5`, `e9f3686`, `b54142d`, `9001b53`. That covers scouts, cards, era timers, the log panel, the step try/catch, and autosave.
5. **Rule violation, stated plainly:** AGENT.md's testing rule (now R12) says prompts touching `sim/` or `core/` logic must come with tests. `core/save.ts` (P054, 151 lines of core logic) and the scout work in `sim`-adjacent code (P050–P053) landed with none.

**Verdict: test-after (feature commit carries its tests in the same commit), no test-first evidence, and no new coverage for the last ~12 prompt units (P046-b → P054) while roughly half the codebase's current size was written.**

---

## 5. Proposed plan

Prioritized; grouped into proposed prompts (they do not exist yet — schedule them as prompts, e.g., from P065 onward, or attach to existing planned prompts such as P055-c's follow-ups and P060). Each item: module, test type, what it verifies, size.

**Proposed prompt T1 — Save/load safety (Chico)** — highest risk, smallest effort

1. `src/core/save.ts` — **unit** — save→load round-trip: world, entities (with `target` stripped → `null` on load), factions, settlements, player (`unlockedTools` Set ↔ array), and the `runtime` section (eraIndex/simYear/speedIndex/cardDrawElapsedMs) survive exactly. — **Chico**
2. `src/core/save.ts` — **unit** — corrupt handling: malformed JSON and malformed shape both return `null`, log `[save] could not load; starting fresh:`, and preserve the raw payload under `SAVE_KEY + '_corrupt'`; missing key returns `null` *without* warning. — **Chico**

**Proposed prompt T2 — Scout mill founding extraction (Mediano)**

3. `src/sim/scout.ts` (new, extracted from the `main.ts` step callback) — **unit** — the founding decision as a pure function `(scout, settlements, tiles, cfg) => { founded, reason }`: rejects spots < 20 tiles from a same-faction settlement, accepts a fertile tile with food ≥ threshold at ≥ 20, reports reasons. Requires a small pure-function extraction first (the test cannot reach into the rAF callback). — **Mediano**

**Proposed prompt T3 — Economy basics (Chico)**

4. `src/sim/tick.ts` — **unit** — settlement `storedFood` drain: 20 %/s (`SETTLEMENT_DRAIN_RATE`), equilibrium behavior, deposits reaching the faction pool; mill vs. capital routing. — **Chico**
5. `src/cards/deck.ts` — **unit** — `drawThree` returns 3 unique cards, no repetition until the deck is empty, `resetDeck` reshuffles. — **Chico**

**Proposed prompt T4 — Determinism and exact clamps (Chico)**

6. `src/world/generator.ts` — **unit** — determinism: same seed → deeply equal world (tiles, W/H); different seeds → different worlds. — **Chico**
7. `src/sim/entity.ts` / `src/sim/tick.ts` — **unit** — home-range clamp on a few **known positions**: an entity placed at exact coordinates near the boundary lands on the exact expected clamped coordinate after one step (complements the existing 500-tick behavioral tests with exact-value assertions). — **Chico**

**Proposed prompt T5 — Loop and economy integration (Mediano)**

8. `src/core/loop.ts` — **behavior** — with a stubbed `requestAnimationFrame` and fake timers: a `step` that throws does **not** stop later ticks (pins the P052-fix3 fix) and the error is reported. — **Mediano**
9. `src/sim/tick.ts` — **integration** — `stepSim` economy scenarios: starvation → death → removal, passive faction income accrual, reproduction at threshold. — **Mediano**

All six minimum items from the audit brief are covered: save round-trip (1), scout founding (3), deck draw (5), storedFood drain (4), home-range clamp on known positions (7), map determinism (6).

---

## 6. CI proposal

**Is a GitHub Actions workflow running `npm test` + `npm run build` on every push worth it now?**

Pros:
- The suite is fast (~2 s tests, ~10 s including install + build), so CI costs almost nothing.
- It enforces AGENT.md R12 mechanically: "never mark a task complete with a failing test" is currently trust-based, and multiple agents commit directly to `master`.
- It catches the two failure modes this repo actually has: a red test slipped in by an agent, and a TypeScript break that `tsc --noEmit` would have caught (the build script already runs it).
- Free; a single YAML file; no secrets needed.

Cons:
- Single-author repo with direct-to-`master` commits; there is no PR gate for the status check to protect yet.
- No coverage reporting: `vitest --coverage` needs `@vitest/coverage-v8` — a new **dev** dependency, which requires an explicit R1-style decision.
- Node version must be pinned (author develops on Node 24 per CONTRIBUTING.md); a mismatch can produce false failures.

**Recommendation: yes, add a minimal workflow now** — one job, Node 20 or 24, `npm ci` → `npm test` → `npm run build`, triggered on push and PR. It is cheap, it turns the testing rule into a hard gate, and it prepares for the moment branch/PR flow starts. **Defer coverage reporting** until someone approves the dev dependency and until the T1–T5 tests exist (coverage numbers over a 48-test suite would mostly measure noise).

---

*Generated by P055-c. No source code and no tests were modified in this prompt.*

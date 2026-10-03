# Microcosm — Development Roadmap

---

## 1. Cover / Metadata

| Field | Value |
| --- | --- |
| **Title** | Microcosm — Development Roadmap |
| **Version** | 0.1.1 |
| **Date** | 2026-10-03 |
| **Author** | The Microcosm team (lead: the author) |

This document describes the full development path from Phase 0 (bootstrap) through Phase 9 (post-launch), so that any contributor — human or AI — knows what is being built, in what order, and what "done" means for each phase. It is derived from docs/GDD.md, which remains the source of truth for all design decisions. Where this document and the GDD disagree, the GDD wins and this document is corrected.

---

## 2. Guiding Principles for Phasing

1. **Every phase must end in a playable state.** A checkout of `master` after any phase merge runs under `npm run dev` and can be played.
2. **No phase depends on a future phase to be meaningful.** Each phase adds value on top of what already exists; nothing is "waiting" on a later phase.
3. **MVP scope is frozen: Dish 1 only.** Phases 0–8 deliver Dish 1 (Earth) end to end. Dishes 2–6 are designed in docs/GDD.md §7 but may not enter MVP scope (see section 6).
4. **The GDD precedes the code.** No mechanic enters the build before it exists in docs/GDD.md. If the GDD is unclear, the question goes to docs/OPEN_QUESTIONS.md before implementation starts.
5. **Zero runtime dependencies by default.** A runtime dependency requires explicit justification, recorded in the PR description (docs/CONTRIBUTING.md §8).
6. **Performance targets are acceptance criteria, not aspirations.** The targets in docs/GDD.md §24.1 are checked at the end of every phase that touches rendering or simulation.
7. **Documentation ships with the change.** A PR that alters a documented mechanic updates docs/GDD.md in the same PR or opens a follow-up.

---

## 3. Phase Overview

| Phase | Name | Goal | Depends on | Est. duration |
| --- | --- | --- | --- | --- |
| 0 | Bootstrap and documentation | Repository initialized, stack configured, all docs written, prototype ported to modular TS | — | In progress (ARCHITECTURE.md pending) |
| 1 | Simulation core | Typed, modular, headless simulation with save/load | Phase 0 | 1–2 weeks |
| 2 | Camera, zoom and LOD | Navigate the map across 6 zoom levels with LOD transitions | Phase 1 | 1–2 weeks |
| 3 | Deep AI and faction identity | Factions with culture, memory, diplomacy and wars | Phase 1 | 3–4 weeks |
| 4 | Cards of Decision | Cards interrupt the idle loop meaningfully | Phase 1, Phase 3 | 2 weeks |
| 5 | Eras and progression | The world advances through the 10 eras | Phase 3, Phase 4 | 2–3 weeks |
| 6 | Meta-progression and multi-dish | Legacy, dish unlocks, parallel aggregate dishes | Phase 5 | 2 weeks |
| 7 | Narrative payoff and final reveal | Beginning, middle and end for Dish 1 | Phase 6 | 1 week |
| 8 | Balance, polish and itch.io publication | Playable end-to-end without critical bugs; published | Phase 7 | 2 weeks |
| 9 | Post-launch (open-ended) | Iterative improvement from player feedback | Phase 8 | Open-ended |

**Provisional:** durations are single-author estimates with no playtest data yet. Tradeoff: concrete dates create pressure to cut scope; ranges keep the plan honest but can drift.

---

## 4. Detailed Phase Descriptions

### Phase 0 — Bootstrap and documentation

**Goal:** The repository is initialized, the stack is configured, all documentation is written, and the prototype is ported to the modular TypeScript structure.

**Depends on:** nothing.

**Deliverables:**

- `package.json` (scripts: `dev`, `build`, `preview`; zero runtime dependencies)
- `tsconfig.json` (strict, `noUncheckedIndexedAccess`, `noUnusedLocals`, `noUnusedParameters`, `noEmit`)
- `vite.config.ts` with `base: './'` (itch.io iframe requirement)
- `.gitignore`
- `index.html`
- All `docs/*`: GDD.md, ROADMAP.md, CONTRIBUTING.md, AGENT.md, OPEN_QUESTIONS.md (ARCHITECTURE.md written in the immediately following step)
- `src/` folder structure (`core/`, `world/`, `sim/`, `render/`, `ui/`, `data/`)
- The prototype running under `npm run dev` with the modules in place

**Definition of Done:**

- [ ] `npm run dev` starts and the prototype is playable
- [ ] `npm run build` succeeds with no TypeScript errors
- [ ] Prototype behavior preserved (same tools, same sim loop, same rendering)
- [ ] All docs present under `docs/`
- [ ] `dependencies` in `package.json` is empty (zero runtime deps)

**Out of scope:** any gameplay change, any new mechanic, performance work.

**Risks / unknowns:** the prototype's duplicated constants (terrain tables, config values) must be consolidated into one module or TypeScript duplicate-export errors return; docs/ARCHITECTURE.md does not exist yet, so layer rules are enforced by review only until it lands.

---

### Phase 1 — Simulation core

**Goal:** Refactor the prototype's simulation into typed, modular, headless systems.

**Depends on:** Phase 0.

**Deliverables:**

- `src/core/`, `src/world/`, `src/sim/` modules with strong types
- A `GameState` interface as the single source of world truth
- A fixed-timestep loop (decouple simulation tick from render frame)
- Save/load via `localStorage` (auto-save every 15 s per docs/GDD.md §24)
- Balance parameters centralized in config (`src/core/config.ts`, docs/GDD.md §25)

**Definition of Done:**

- [ ] 500+ creatures simulated without frame drops
- [ ] Save and reload preserves world state (terrain, entities, factions, year, seed)
- [ ] Systems run headless (simulation testable with no DOM and no canvas)
- [ ] `npm run build` passes with no TypeScript errors

**Out of scope:** camera, zoom, LOD, cards, era progression beyond what the prototype already does.

**Risks / unknowns:** offline progress fidelity is TBD (docs/GDD.md §8.5); the save schema versioning question is still open (docs/OPEN_QUESTIONS.md entry 1).

---

### Phase 2 — Camera, zoom and LOD

**Goal:** Navigate a 500×500 map with 6 zoom levels and level-of-detail transitions.

**Depends on:** Phase 1.

**Deliverables:**

- Camera module (pan, zoom) covering Z0–Z5 as specified in docs/GDD.md §11
- LOD thresholds and AGGREGATE ↔ DETAIL transitions
- Click selection of tiles, creatures and settlements

**Definition of Done:**

- [ ] All 6 zoom levels functional
- [ ] 60 FPS at Z3 with 1500 creatures (docs/GDD.md §24.1)
- [ ] Smooth transition between aggregate and detail (no visible history discontinuity)

**Out of scope:** sprites (MVP renders rectangles only, docs/GDD.md §23.1), multiplayer-dish views.

**Risks / unknowns:** collapse/materialization determinism is TBD (docs/GDD.md §11.2); **grid caveat:** the MVP grid for Phases 0–8 is 100×100 (docs/GDD.md §10.1) — the 500×500 target above is the design ambition, and scaling past 100×100 is a Phase 9 sub-phase (section 6 of this document). The 1500-creature cap vs. large faction populations is TBD (docs/GDD.md §29 #21).

---

### Phase 3 — Deep AI and faction identity

**Goal:** Factions have culture, memory, diplomacy and wars.

**Depends on:** Phase 1.

**Deliverables:**

- Full AI state machine — the 12 states with the priority order from docs/GDD.md §13.2
- 10 faction archetypes with behavior weights (docs/GDD.md §12.1)
- Relations map (−100..+100 per pair), war declarations, peace treaties
- Migration, nomad mode, settlement tiers (docs/GDD.md §12.4, §14.2)

**Definition of Done:**

- [ ] A full run produces at least one war, one alliance, and one faction extinction **without player intervention**
- [ ] All 12 AI states are reachable and exit correctly
- [ ] 60 FPS target at Z3 still holds after the AI work

**Out of scope:** cards, era triggers, Legacy, player research beyond the prototype's tree.

**Risks / unknowns:** war/peace relation thresholds are TBD (docs/GDD.md §12.5); creature naming scheme (tables vs. numeric) is TBD (docs/GDD.md §13.3); settlement tier thresholds global vs. map-scaled is TBD (docs/GDD.md §14.2).

---

### Phase 4 — Cards of Decision

**Goal:** Cards interrupt the idle loop meaningfully.

**Depends on:** Phase 1, Phase 3 (cards react to factions and events).

**Deliverables:**

- Card data model (Appendix C of docs/GDD.md), weighted draw, era/type filters
- Draw rules: periodic draw on the canonical N-sim-year schedule, event draws, 30-real-second hard cap, offline hold-and-queue (docs/GDD.md §16.2)
- 30+ cards authored — docs/GDD.md §16.4 documents 32
- Journal log of resolved cards
- Discard mechanic (only once its TBD is resolved)

**Definition of Done:**

- [ ] Cards fire on schedule in every era
- [ ] Each option produces observable short- and long-term effects
- [ ] The deck does not repeat a card within a run (unless the card is marked repeatable)
- [ ] Cards due while offline are queued, never auto-resolved

**Out of scope:** card illustrations (post-launch, docs/GDD.md §23.3), cards beyond the 30–50 launch target.

**Risks / unknowns:** one-shot vs. re-triggerable policy and discard cost are TBD (docs/GDD.md §16.3, §29 #8 and #9).

---

### Phase 5 — Eras and progression

**Goal:** The world advances through the 10 eras from docs/GDD.md §9.

**Depends on:** Phase 3, Phase 4 (era-change card draws).

**Deliverables:**

- Era trigger evaluation per tick (docs/GDD.md §9.1, §9.3)
- Era transitions with Scientist journal entries (docs/GDD.md §9.2)
- Research tree with four branches; each era unlocks a tier (docs/GDD.md §19)
- Tools gated by research unlocks
- RP economy balanced against docs/GDD.md §15 and §25

**Definition of Done:**

- [ ] A full run reaches the Space era
- [ ] Every era unlocks at least one tool and one card
- [ ] Seconds-per-year pacing follows the §8.2 table and time dilation (§8.3) triggers during wars and extinctions

**Out of scope:** Legacy, difficulty modes beyond Normal, multi-dish.

**Risks / unknowns:** difficulty-mode seconds/year — fixed override vs. era multiplier — is TBD (docs/GDD.md §21, §29 #14); the Era 1 tree mixes branches loosely and its rebalance is TBD (docs/GDD.md §19.2).

---

### Phase 6 — Meta-progression and multi-dish

**Goal:** The player can run multiple dishes and earn Legacy.

**Depends on:** Phase 5.

**Deliverables:**

- Legacy currency: earned per docs/GDD.md §20.1, spent per §20.2
- Dish unlocks (Dish 2 unlock condition exists but is not built — see section 6)
- Parallel dish simulation in AGGREGATE mode
- Offline catch-up per dish (docs/GDD.md §8.5)

**Definition of Done:**

- [ ] Two dishes can run simultaneously with stable 30 FPS at Z0–Z1 (docs/GDD.md §24.1)
- [ ] Legacy is earned and spent; purchases take effect on the next run
- [ ] Dish 2 unlock condition triggers on a Dish 1 win (unlock grants the slot; Dish 2 content itself is post-launch)
- [ ] Save format remains backward compatible

**Out of scope:** building Dishes 2–6 content, Scientist rank thresholds (TBD, docs/GDD.md §20.3).

**Risks / unknowns:** offline simulation fidelity (aggregate vs. detail) is TBD (docs/GDD.md §8.5); purity formula feeding Legacy payout is TBD (docs/GDD.md §17.2).

---

### Phase 7 — Narrative payoff and final reveal

**Goal:** The game has a beginning, a middle and an end.

**Depends on:** Phase 6.

**Deliverables:**

- Reveal sequence per docs/GDD.md §5.3 (final framing fixed before implementation)
- Sandbox mode unlock (docs/GDD.md §21)
- Final journal entries closing the Dish 1 arc

**Definition of Done:**

- [ ] Finishing Dish 1 produces a clear closing moment
- [ ] Sandbox mode is unlocked after the first victory
- [ ] The reveal as implemented matches the framing recorded in the GDD at that time

**Out of scope:** Dishes 2–6, post-launch sprite work.

**Risks / unknowns:** the exact reveal framing is deliberately TBD (docs/GDD.md §5.3, §29 #1) — it must be resolved in the GDD before this phase starts.

---

### Phase 8 — Balance, polish and itch.io publication

**Goal:** The game is playable end-to-end without critical bugs and is published.

**Depends on:** Phase 7.

**Deliverables:**

- Tuned config values (docs/GDD.md §25 levers, playtest-driven)
- Performance validation at all zoom levels against docs/GDD.md §24.1
- Static build zipped (`base: './'` verified inside an itch.io iframe)
- itch.io page (free release)
- First external playtest session

**Definition of Done:**

- [ ] A fresh player can complete Dish 1 without guidance
- [ ] The itch.io page is live and the embedded build runs
- [ ] The save format is stable (versioned; old saves load or migrate cleanly)
- [ ] All performance targets met: 60 FPS at Z3/1500 creatures, 30 FPS at Z0–Z1 with 4 aggregate dishes, load < 3 s

**Out of scope:** sprites, music, Dishes 2–6, feature additions of any kind.

**Risks / unknowns:** rank thresholds, purity formula, fatigue decay and war thresholds all remain TBD until playtesting resolves them (docs/GDD.md §29, "Numerical decisions pending playtesting").

---

### Phase 9 — Post-launch (open-ended)

**Goal:** Iterative improvement based on player feedback.

**Depends on:** Phase 8.

**Deliverables** (each starts as a separate sub-phase with its own DoD):

- Pixelorama sprites (tileset, creature sheets, settlement tiers — spec in docs/GDD.md §23.3)
- Ambient music
- Dish 2 (Moon)
- Dish 3 (Mars)
- Accessibility options deferred from MVP (docs/GDD.md §27)
- Additional cards (beyond the 30–50 launch target)
- Additional achievements
- Grid scaling beyond the 100×100 MVP toward the 500–1000 design target (docs/GDD.md §10.1)

**Definition of Done:** defined per sub-phase when that sub-phase starts.

**Out of scope:** everything in section 7 of this document.

**Risks / unknowns:** per-dish mechanics (gravity, chemistry, layers) are out of scope until each dish begins (docs/GDD.md §28, §29 #20); card illustration size and sprite granularity remain TBD (docs/GDD.md §23.3).

---

## 5. Dependency Graph

```mermaid
flowchart TD
    P0["Phase 0 — Bootstrap and documentation"]
    P1["Phase 1 — Simulation core"]
    P2["Phase 2 — Camera, zoom and LOD"]
    P3["Phase 3 — Deep AI and faction identity"]
    P4["Phase 4 — Cards of Decision"]
    P5["Phase 5 — Eras and progression"]
    P6["Phase 6 — Meta-progression and multi-dish"]
    P7["Phase 7 — Narrative payoff and final reveal"]
    P8["Phase 8 — Balance, polish and publication"]
    P9["Phase 9 — Post-launch (open-ended)"]

    P0 --> P1
    P1 --> P2
    P1 --> P3
    P3 --> P4
    P4 --> P5
    P2 --> P6
    P5 --> P6
    P6 --> P7
    P7 --> P8
    P8 --> P9
```

Notes:

- Phase 2 (rendering/camera) and Phase 3 (AI depth) proceed in parallel once Phase 1 lands; Phase 4 needs Phase 3 because cards react to factions, wars and extinctions.
- Phase 6 needs both Phase 5 (a finished run to progress) and Phase 2 (aggregate LOD for parallel dishes).

---

## 6. Frozen Scope Rule

**Phases 0–8 deliver ONLY Dish 1 (Earth), fully playable from a single cell to lunar colonization.** Dishes 2–6 (Moon, Mars, Europa, Titan, Milky Way) are documented in docs/GDD.md §7.2 for design coherence and are **not allowed to enter MVP scope**. Dish 2 content begins in Phase 9 at the earliest.

The same freeze applies to the MVP grid: Phases 0–8 use 100×100 (docs/GDD.md §10.1); scaling beyond that is a Phase 9 sub-phase.

Any change to this rule requires an **explicit decision documented in docs/OPEN_QUESTIONS.md**, plus an update to docs/GDD.md §7.3 and to this section in the same PR. Scope creep discovered during a phase is logged, not absorbed.

---

## 7. Out of Scope for the Whole Roadmap

The following are excluded from every phase, including Phase 9, without an explicit documented decision:

- **Multiplayer.** The game is single-player, single-tab.
- **Cloud saves, accounts, any backend.** Persistence is `localStorage` only (docs/GDD.md §24).
- **Mobile-native builds.** The target is a browser game embedded on itch.io; responsive-tweaks-in-browser may be revisited, but native apps are out.
- **Any LLM or neural network feature.** Design pillar P1 forbids it — all "AI" is classic state-machine simulation (docs/GDD.md §4, P1).
- **Any runtime dependency that is not strictly necessary.** Zero runtime dependencies is the default; exceptions require explicit approval (docs/CONTRIBUTING.md §8).

---

## 8. Changelog

| Version | Date | Summary |
| --- | --- | --- |
| 0.1.1 | 2026-10-03 | Phase 0 status corrected to reflect pending ARCHITECTURE.md. |
| 0.1.0 | 2026-10-03 | First version. Phases 0–9 defined with goals, deliverables, definitions of done, dependency graph, frozen scope rule, and roadmap-level exclusions. |

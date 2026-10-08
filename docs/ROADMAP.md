# Microcosm — Development Roadmap

---

## 1. Cover / Metadata

| Field | Value |
| --- | --- |
| **Title** | Microcosm — Development Roadmap |
| **Version** | 0.2.0 |
| **Date** | 2026-10-08 |
| **Author** | The Microcosm team (lead: the author) |

This document describes the development path of Microcosm as a sequence of small, self-contained prompts (P001, P002, ... P0NN) rather than the coarse phases originally planned. Each prompt is a unit of work with its own verification, and usually its own commit. It is derived from docs/GDD.md, which remains the source of truth for all design decisions. Where this document and the GDD disagree, the GDD wins and this document is corrected.

---

## 2. Guiding Principles

1. **Every prompt must leave the project in a playable state.** A checkout of `master` after any prompt commit runs under `npm run dev` and can be played.
2. **No prompt depends on a future prompt to be meaningful.** Each prompt adds value on top of what already exists; nothing is "waiting" on a later prompt.
3. **MVP scope is frozen: Dish 1 only.** Prompts P001 through the late-MVP prompts deliver Dish 1 (Earth) end to end. Dishes 2–6 are designed in docs/GDD.md §7 but may not enter MVP scope (see section 8).
4. **The GDD precedes the code.** No mechanic enters the build before it exists in docs/GDD.md. If the GDD is unclear, the question goes to docs/OPEN_QUESTIONS.md before implementation starts.
5. **Zero runtime dependencies by default.** A runtime dependency requires explicit justification, recorded in the commit message or PR description (docs/CONTRIBUTING.md §8).
6. **Performance targets are acceptance criteria, not aspirations.** The targets in docs/GDD.md §24.1 are checked at the end of every prompt that touches rendering or simulation.
7. **Documentation ships with the change.** A prompt that alters a documented mechanic updates docs/GDD.md in the same commit or opens a follow-up.

---

## 3. Naming Conventions

The project is developed as a sequence of prompts `P001`, `P002`, ... `P0NN`. Each prompt is a self-contained unit of work with its own verification checklist, and usually its own commit. Prompts are the primary planning and reporting unit — not phases.

- **P00X** — a self-contained prompt with a title and verification checklist.
- **P00X-fix, P00X-fix2, P00X-v2** — bug fixes, re-tunes, or corrections built on top of P00X. They are usually small and stacked on the parent prompt's commit.
- **P00Xa, P00Xb** — sub-prompts when a single P00X grows too large and is split for clarity. They are still ordered and usually land sequentially.
- A prompt is **"done"** when its verification checklist passes and it is committed to `master`.
- Prompts are grouped into **blocks** — thematic clusters like "Foundation", "Simulation core", "World rendering", "UI and interaction", "Society and economy", "Progression framework". Blocks are not gates; they are labels for orientation. A block can span non-adjacent prompt numbers.

Commit messages follow the pattern `type(area): short description (PNNN)`. The `(PNNN)` tag ties the commit back to the prompt that authored it. When a commit fixes or re-tunes a prompt, it uses the parent prompt's number plus a `-fix` suffix.

---

## 4. Status Legend

| Symbol | Meaning |
| --- | --- |
| ✅ | Done — verified, committed, on `master` |
| 🚧 | In progress — being implemented now |
| 📋 | Planned — specific, scheduled next work (section 6) |
| 💡 | Idea — documented, not scheduled (section 7) |
| 🧊 | Frozen — explicitly out of MVP (section 8) |

---

## 5. Completed Work

Every prompt that is done, grouped by block. Commit column shows the actual `git log --oneline` short hash where available; "see log" means the prompt landed but the exact mapping is consolidated across multiple commits.

### Block: Foundation

| Prompt | Title | Status | Commit |
| --- | --- | --- | --- |
| P001 | Initialize build configuration (package.json, tsconfig, vite, .gitignore) | ✅ | `1ae197a` |
| P001-fix | Housekeeping after P001 — gitignore, changelog, legacy archive | ✅ | `814f2f5` |
| P002 | Add index.html shell and main.ts boot stub | ✅ | `2d877fe` |
| P003 | Extract layout stylesheet and wire via Vite | ✅ | `0e82cae` |
| P004 | Add balance and configuration constants | ✅ | `d4e8830` |
| P004-fix | Reconcile config with prototype code and fix build | ✅ | `b6cada4` |

### Block: Simulation core

| Prompt | Title | Status | Commit |
| --- | --- | --- | --- |
| P005 | Render generated world in main.ts; add seeded RNG | ✅ | `7c3c51c` |
| P006 | Spawn factions and wander | ✅ | `5dec021` |
| P006-v2 | Fix spawn (basic spawn points) | ✅ | `5dec021` (merged) |
| P007a | Fixed-timestep loop with step/render callbacks | ✅ | `f3ee426` |
| P007a-fix | Restore wander speed after loop refactor | ✅ | see log |
| P007b | Hunger, food seeking, eating and starvation | ✅ | `ab0f583` |
| P008a | Distribute food-seeking across nearby tiles | ✅ | `092d322` |
| P008b | Regenerate tile food over time | ✅ | `fba905a` |
| P008b, P008c | Regenerate tile food and align food scale | ✅ | `edfdc7b` |
| P008d | Balance food economy to reach a green steady state | ✅ | `09d3943` |
| P009 | Add topbar with live sim stats | ✅ | `b6401a0` |
| P009b, P009c | Label topbar stats and add speed controls | ✅ | `0b01d71` |
| P010 | Reproduction | ✅ | see log |
| P010-fix | Tune thresholds and randomize world seed | ✅ | see log |
| P010-fix2 | HP regen, eligibility debug, reject tiny islands | ✅ | see log |
| P010-fix3 | Soften island mask | ✅ | see log |
| P010-fix4 | Eat regardless of state | ✅ | see log |
| P011 | Vitest setup + first test suites | ✅ | see log |
| P011-fix | Correct reproduction counter instrumentation | ✅ | see log |
| P012, P013 | Port reproduction from legacy prototype; fix age deadlock; extract repro eligibility | ✅ | `4f49b9b` |
| P012-fix | Fix broken test file | ✅ | see log |
| P014 | Port AI state machine and movement; balance food regen | ✅ | `d2aa64d` |
| P015, P016, P017 | Settlements, desertification, extinction pause | ✅ | `5cc3e66` |
| P016-b | Balance degradation | ✅ | see log |
| P016-fix2 | (as noted in history) | ✅ | see log |
| P018, P019 | Green-terrain gen, spawn fixes, settlement cap; enforce population cap; consolidate settlements | ✅ | `112ebca` |
| P020 | Fertile patches | ✅ | see log |
| P021 | Home range per creature; tighter fertility | ✅ | `9f1810e` |
| P022 | Strict home clamp; faction-level home | ✅ | see log |
| P023 | Continuation of P022 (strict home clamp, faction home) | ✅ | see log |
| P024 | Clamp newborn position to home ring | ✅ | see log |
| P025 | Homeward bias; static settlements | ✅ | see log |
| P026 | Settlement persistence, higher eat throughput | ✅ | see log |
| P026-fix | Wider food vision; dynamic repro cost | ✅ | `5bd4b1e` (`53b7d0a`) |
| P026-fix-v2 | Re-tune of P026-fix | ✅ | `5bd4b1e` |
| P027 | Per-faction console stats; SEEK_FOOD scans home range | ✅ | `d82c560` |
| P028 | Raise faction food throughput and relax repro cost | ✅ | `15e2f52` |
| P029 | Era tracking and era-based time rate | ✅ | `88b130a` |

### Block: World rendering

| Prompt | Title | Status | Commit |
| --- | --- | --- | --- |
| P030 | Integrate terrain, food, and creature sprites | ✅ | `9a8ae7f` |
| P031 | Wheat overlay opacity | ✅ | see log |
| P031-fix | Wheat alpha scales with each tile's food capacity | ✅ | `ae37978` |
| P031-fix2 | Forest falls back to color, not grass sprite | ✅ | `4506617` |
| P032 | Cache terrain layer in offscreen canvas | ✅ | `25ebb62` |
| P032-fix | Rebuild cache on sprite load | ✅ | `e10a1cd` |
| P033-a | Add Settlement.storedFood and Entity.carriedFood fields | ✅ | `44125ac` |
| P033-b | Carried food deposit at settlements | ✅ | see log |
| P033-fix | Deposit only when fed; passive income | ✅ | see log |
| P034 | Deposits flow through settlements; state-based gold dot | ✅ | `a2dd628` |
| P035 | Faster drain; 2-creature seed with 5 food | ✅ | `f035a69` |
| P036 | Mill founding logic, rendering, and balance constants | ✅ | `4108f32` |
| P036-fix | Drain 0.2, mill cost 8 | ✅ | see log |
| P036-fix2 | Lower mill distance threshold | ✅ | see log |
| P037 | Mill size 7x7, deposit retarget, capital hard-lock | ✅ | `6e139e9` |
| P038 | Scale home-range rings by settlement kind | ✅ | `df7afff` |
| P039 | 2-column layout with canvas-dominant view | ✅ | `83503b5` |
| P040-a | Camera with drag-to-pan and full-viewport canvas | ✅ | `c7f77be` |
| P040-b | Cursor-anchored wheel zoom with fit-to-viewport clamp | ✅ | `c5aa619` |
| P040-c | Enlarge to 200x200 with cached wheat overlay | ✅ | `736d7ea` |

Notes:
- Several prompts (notably P010-fix*, P012, P016-b, P022-P026, P031, P033) landed as consolidated commits that combine a prompt and its fixes. The table uses the prompt ID as reference and points to the commit that best represents the work; see `git log --oneline` for the full sequence.
- P006-v2 ("fix spawn") is reflected in the `5dec021` commit message ("Adding basical spawn points") — the spawn work was refined in place rather than as a separate stacked commit.
- P023 is documented as a continuation of P022 (strict home clamp, faction-level home); both landed in the `53b7d0a` commit ("home clamp, settlement persistence, AI fixes") which also covers P024-P026.

---

## 6. Next Work (Ordered)

The planned next prompts in priority order. Exact order may shift as new bugs or design decisions surface.

### Block: UI and interaction

- **P041 — Modal system + click-to-inspect (settlements, creatures, tiles).** First modal opens on click. Foundation for the DNA tree and dossiers.

### Block: Progression framework

- **P042 — Framework de ADN** (rename RP in UI; 3 branches of skill tree; per-faction affinity; acquisition-by-time; tooltip with probability). Data model + logic. UI comes in P043.
- **P043 — UI del Árbol de ADN** (modal with 3 branches, disabled skills shown, tooltips pre-purchase).

### Block: Society and economy

- **P044 — Memoria compartida de comida** (creatures share food location knowledge within a faction).
- **P045 — Mill outposts como settlements de facto** (retarget deposits when food source moves).
- **P046 — Cartas de decisión** (basic modal every 5 min; 3 choices; no effects yet).

### Block: World rendering

- **P047 — Ciclo día/noche** (world clock, lighting overlay, early behavior change at night).
- **P048 — LOD de sprites por zoom** (near = detailed, far = grouped icon).
- **P049 — Culling / viewport culling** (only render visible region).
- **P050 — Map configuration** (generation parameters: grid size, land ratio, biome distribution).

### Block: Late MVP

- **P051 — Exploration with RP** (ability in the DNA tree, sends a scout, discovers food patches).
- **P052 — Combat between factions** (first encounter, damage).
- **P053 — Threat events** (nighttime dangers, catastrophes).
- **P054 — Save/load.**
- **P055 — Balance pass.**
- **P056 — itch.io publication.**

---

## 7. Ideas / Not Scheduled

Ideas that have been discussed but not scheduled. They are documented here so they do not get lost; they are not committed to a prompt number until someone picks them up.

- Edificios tipo Age of Empires (mill as connected building network; villagers walk routes).
- Casitas por cada 5-10 aldeanos alrededor del asentamiento (visual growth indicator).
- Migración y expansión del home range (currently fixed at spawn).
- Árbol tecnológico avanzado (weapons, commerce, mining, administration, etc. — 3 levels each).
- Mapas procedurales con biomas mejor definidos (reference: Cities Skylines, Age of Empires, Anno).
- Sprite variants per zoom (near = detailed fields, far = 3-5 grouped icons).
- Amenazas nocturnas (creatures hide in settlements without fire; fire unlocks torches and combat).
- Cartas con efectos reales (currently planned only as a modal with no effect; P046 is the first step).
- Prestigio del científico (Legacy between runs).

---

## 8. Frozen Scope Rule

**Dish 1 (Earth) only, fully playable from a single cell to lunar colonization, is the MVP.** Dishes 2–6 (Moon, Mars, Europa, Titan, Milky Way) are documented in docs/GDD.md §7.2 for design coherence and are **not allowed to enter MVP scope**. Dish 2 content begins in the late-MVP prompts at the earliest.

The same freeze applies to scope items explicitly excluded from the whole roadmap (section 8 in the old structure, carried here):

- **Multiplayer.** The game is single-player, single-tab.
- **Cloud saves, accounts, any backend.** Persistence is `localStorage` only (docs/GDD.md §24).
- **Mobile-native builds.** The target is a browser game embedded on itch.io; responsive-tweaks-in-browser may be revisited, but native apps are out.
- **Any LLM or neural network feature.** Design pillar P1 forbids it — all "AI" is classic state-machine simulation (docs/GDD.md §4, P1).
- **Any runtime dependency that is not strictly necessary.** Zero runtime dependencies is the default; exceptions require explicit approval (docs/CONTRIBUTING.md §8).

Any change to this rule requires an **explicit decision documented in docs/OPEN_QUESTIONS.md**, plus an update to docs/GDD.md §7.3 and to this section in the same commit. Scope creep discovered during a prompt is logged, not absorbed.

> **Grid caveat:** The current MVP grid is 200×200 (P040-c enlarged it from 100×100). The design ambition in docs/GDD.md §10.1 is 500–1000. Scaling past 200×200 toward that target is a future prompt (P050 — map configuration, in section 6), not a near-term task. The 1500-creature cap at Z3 (docs/GDD.md §24.1) still applies; the larger grid makes viewport culling (P049) more important.

---

## 9. Dependency Graph

```mermaid
flowchart TD
    subgraph "Foundation"
        F[P001–P004 · bootstrap, config, layout]
    end
    subgraph "Simulation core"
        S[P005–P029 · world, sim, AI, settlements, economy, eras]
    end
    subgraph "World rendering"
        R[P030–P040 · sprites, caches, camera, zoom, 200x200]
    end
    subgraph "Next — UI + progression"
        N1[P041 · modal + click-to-inspect]
        N2[P042–P043 · DNA tree framework + UI]
    end
    subgraph "Next — society + cards"
        N3[P044–P046 · food memory, mill outposts, decision cards]
    end
    subgraph "Next — rendering + map"
        N4[P047–P050 · day/night, LOD, culling, map config]
    end
    subgraph "Next — late MVP"
        N5[P051–P056 · exploration, combat, threats, save/load, balance, publish]
    end

    F --> S --> R --> N1 --> N2
    R --> N3
    R --> N4
    N2 --> N3
    N3 --> N4
    N4 --> N5
```

Notes:
- Foundation → Simulation core → World rendering is the completed spine (P001–P040-c).
- The next prompts branch from World rendering: P041 (modal) is the immediate next step; P042–P043 (DNA tree) follow; P044–P046 (society + cards), P047–P050 (rendering + map) and P051–P056 (late MVP) are ordered but approximate.
- Arrows show the primary dependency flow; some prompts in different blocks are independent (e.g. P047 day/night does not strictly wait for P043 DNA tree UI).

---

## 10. Changelog

| Version | Date | Summary |
| --- | --- | --- |
| 0.2.0 | 2026-10-08 | Restructure from phase-based to prompt-based. Completed work (P001–P040-c) documented in section 5, grouped by block. Next work (P041–P056) and ideas sections added. Mermaid graph replaced with block diagram. Frozen scope rule preserved (section 8). Version bumped to 0.2.0. |
| 0.1.1 | 2026-10-03 | Phase 0 status corrected to reflect pending ARCHITECTURE.md. |
| 0.1.0 | 2026-10-03 | First version. Phases 0–9 defined with goals, deliverables, definitions of done, dependency graph, frozen scope rule, and roadmap-level exclusions. |


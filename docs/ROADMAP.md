# Microcosm — Development Roadmap

---

## 1. Cover / Metadata

| Field       | Value                                 |
| ----------- | ------------------------------------- |
| **Title**   | Microcosm — Development Roadmap       |
| **Version** | 0.3.0                                 |
| **Date**    | 2026-10-22                            |
| **Author**  | The Microcosm team (lead: the author) |

This document describes the development path of Microcosm as a sequence of small, self-contained prompts (P001, P002, ... P0NN) rather than the coarse phases originally planned. Each prompt is a unit of work with its own verification, and usually its own commit. It is derived from docs/GDD.md, which remains the source of truth for all design decisions. Where this document and the GDD disagree, the GDD wins and this document is corrected.

The mandatory agent report format is defined in **docs/PROMPT_CONVENTIONS.md**.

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

- **Prompts are `P001`, `P002`, `P003`, ... `P0NN`.** Each prompt is one self-contained unit of work with its own verification checklist. A prompt states the files it touches and ends with a VERIFY section (see docs/PROMPT_CONVENTIONS.md).
- **Fixes are `P0XX-fix`, `P0XX-fix2`.** They are corrections or re-tunes stacked on top of the parent prompt, and they inherit the parent's number.
- **Split sub-prompts keep the parent number with a letter suffix** — `P007a`, `P007b`, `P040-a`, `P040-b`, `P040-c`, `P033-a`, `P033-b`, `P046-a`, `P046-b`, `P055-a`, `P055-b`, `P055-c`. They land sequentially and are each independently verifiable. A `-v2` suffix (`P006-v2`) marks a replacement of an earlier sub-prompt's approach.
- **A prompt is "done" when:** its verification checklist passes, it is **committed**, and it is **pushed to `origin/master`**. All three, no exceptions.
- **Prompts are grouped into blocks by theme** — Foundation, Simulation core, Render + UI, Interaction, and so on. Blocks are labels for orientation, not gates: a block does not have to complete before the next one starts, and a block can span non-adjacent prompt numbers.

Commit messages follow the pattern `type(area): short description (PNNN)`. The `(PNNN)` tag ties the commit back to the prompt that authored it. Every report produced for a prompt must follow the mandatory format in **docs/PROMPT_CONVENTIONS.md**.

---

## 4. Status Legend

| Symbol | Meaning                                                                |
| ------ | ---------------------------------------------------------------------- |
| ✅     | **Done** — committed + pushed + verified                               |
| 🚧     | **In progress** — currently being worked on                            |
| 📋     | **Planned** — specific, scheduled, awaiting implementation (section 6) |
| 💡     | **Idea** — documented, not scheduled (section 7)                       |
| 🧊     | **Frozen** — explicitly out of MVP scope (section 8)                   |

---

## 5. Completed Work (P001 to P056.5f)

Every prompt completed as of P054, grouped by block. The **Commit** column shows the short hash of the commit that landed the prompt when the mapping is unambiguous. **—** means the prompt landed only inside a bundled (multi-prompt) commit or has no dedicated commit; the notes under the tables name the bundling commits, and `git log --oneline` has the full sequence.

### Block: Foundation

| Prompt   | Title                                               | Commit    | Status |
| -------- | --------------------------------------------------- | --------- | ------ |
| P001     | package.json + tsconfig + vite.config + .gitignore  | `1ae197a` | ✅     |
| P001-fix | Housekeeping (gitignore, changelog, legacy archive) | `814f2f5` | ✅     |
| P002     | index.html shell + main.ts stub                     | `2d877fe` | ✅     |
| P003     | Layout stylesheet + Vite wire                       | `0e82cae` | ✅     |
| P004     | core/config.ts balance constants                    | `d4e8830` | ✅     |
| P004-fix | Reconcile config with prototype                     | `b6cada4` | ✅     |

### Block: Simulation core

| Prompt      | Title                                                 | Commit    | Status |
| ----------- | ----------------------------------------------------- | --------- | ------ |
| P005        | Render generated world + seeded RNG                   | `7c3c51c` | ✅     |
| P006        | Spawn factions + wander                               | `5dec021` | ✅     |
| P006-v2     | Fix spawn                                             | —         | ✅     |
| P007a       | Fixed-timestep loop                                   | `f3ee426` | ✅     |
| P007a-fix   | Restore wander speed                                  | —         | ✅     |
| P007b       | Hunger, food seeking, eating, starvation              | `ab0f583` | ✅     |
| P008a       | Distribute food-seeking                               | `092d322` | ✅     |
| P008b       | Tile food regen                                       | `fba905a` | ✅     |
| P008c       | Align food scale                                      | —         | ✅     |
| P008d       | Balance food economy                                  | `09d3943` | ✅     |
| P009        | Topbar with live sim stats                            | `b6401a0` | ✅     |
| P009b       | Label topbar stats                                    | —         | ✅     |
| P009c       | Speed controls                                        | —         | ✅     |
| P010        | Reproduction                                          | —         | ✅     |
| P010-fix    | Tune thresholds and randomize world seed              | —         | ✅     |
| P010-fix2   | HP regen, eligibility debug, reject tiny islands      | —         | ✅     |
| P010-fix3   | Soften island mask                                    | —         | ✅     |
| P010-fix4   | Eat regardless of state                               | —         | ✅     |
| P011        | Vitest setup + first test suites                      | —         | ✅     |
| P011-fix    | Correct reproduction counter instrumentation          | —         | ✅     |
| P012        | Correct age deadlock; extract repro eligibility       | —         | ✅     |
| P013        | Port reproduction from legacy                         | —         | ✅     |
| P014        | Port AI state machine and movement                    | `d2aa64d` | ✅     |
| P015        | Settlements emergence                                 | —         | ✅     |
| P016        | Desertification                                       | —         | ✅     |
| P016-b      | Balance degradation                                   | —         | ✅     |
| P016-fix    | Adjust                                                | —         | ✅     |
| P017        | Pause on extinction; fix settlement leakage           | —         | ✅     |
| P018        | Green-terrain gen, spawn fixes, settlement cap        | —         | ✅     |
| P019        | Enforce population cap; consolidate settlements       | —         | ✅     |
| P020        | Fertile patches                                       | —         | ✅     |
| P021        | Home range per creature; tighter fertility            | `9f1810e` | ✅     |
| P022        | Strict home clamp; faction-level home                 | —         | ✅     |
| P023        | Home range (continuation of P022)                     | —         | ✅     |
| P024        | Clamp newborn position to home ring                   | —         | ✅     |
| P025        | Homeward bias; static settlements                     | —         | ✅     |
| P026        | Settlement persistence, higher eat throughput         | —         | ✅     |
| P026-fix    | Wider food vision; dynamic repro cost                 | —         | ✅     |
| P026-fix-v2 | Re-tune of P026-fix                                   | `5bd4b1e` | ✅     |
| P027        | Per-faction console stats; SEEK_FOOD scans home range | `d82c560` | ✅     |
| P028        | Raise faction food throughput                         | `15e2f52` | ✅     |
| P029        | Era tracking and era-based time rate                  | `88b130a` | ✅     |

### Block: Render + UI

| Prompt    | Title                                                    | Commit    | Status |
| --------- | -------------------------------------------------------- | --------- | ------ |
| P030      | Sprite integration (terrain, food, creature)             | `9a8ae7f` | ✅     |
| P031      | Wheat overlay opacity                                    | —         | ✅     |
| P031-fix  | Wheat alpha scales with tile capacity                    | `ae37978` | ✅     |
| P031-fix2 | Forest falls back to color                               | `4506617` | ✅     |
| P032      | Terrain cache offscreen                                  | `25ebb62` | ✅     |
| P032-fix  | Rebuild cache on sprite load                             | `e10a1cd` | ✅     |
| P033-a    | storedFood and carriedFood fields                        | `44125ac` | ✅     |
| P033-b    | Carried food deposit at settlements                      | —         | ✅     |
| P034      | Deposits flow through settlements                        | `a2dd628` | ✅     |
| P035      | Faster drain; 2-creature seed                            | `f035a69` | ✅     |
| P036      | Mill founding logic + rendering                          | `4108f32` | ✅     |
| P036-fix  | Drain 0.2, mill cost 8                                   | —         | ✅     |
| P036-fix2 | Lower mill distance threshold                            | —         | ✅     |
| P037      | Mill size 7x7, deposit retarget, capital hard-lock       | `6e139e9` | ✅     |
| P038      | Scale home-range rings by settlement kind                | `df7afff` | ✅     |
| P039      | 2-column layout with canvas-dominant view                | `83503b5` | ✅     |
| P040-a    | Camera with drag-to-pan                                  | `c7f77be` | ✅     |
| P040-b    | Cursor-anchored wheel zoom                               | `c5aa619` | ✅     |
| P040-c    | Enlarge to 200x200 with cached wheat overlay             | `736d7ea` | ✅     |
| P041      | ROADMAP v0.2.0 rewrite                                   | `cc63850` | ✅     |
| P042      | Modal system + DNA tree placeholder                      | `fc53436` | ✅     |
| P043      | Rings below entities; larger settlement squares          | `ffd5793` | ✅     |
| P044      | Use capital and mill sprites                             | `e2a4fbb` | ✅     |
| P045      | Click-to-inspect dossiers as floating panels             | `17828ab` | ✅     |
| P046-a    | Icon-only sidebar, seed display, remove creature dossier | `78ab88c` | ✅     |
| P046-b    | Allow sidebar tooltip overflow                           | `3a74645` | ✅     |
| P047      | Realistic time scale (60s/year base) and speed buttons   | `3abff92` | ✅     |
| P048      | 30 placeholder skills in DNA tree                        | `24a1de9` | ✅     |

### Block: Interaction

| Prompt    | Title                                                               | Commit    | Status |
| --------- | ------------------------------------------------------------------- | --------- | ------ |
| P049      | Live-updating settlement panel with age, neighbors, faction pop     | —         | ✅     |
| P050      | Advance world.age; scout exploration founds mills                   | `187f7f9` | ✅     |
| P051      | Card decision modal with 12 cards                                   | `256a8fd` | ✅     |
| P052      | Scout orbits settlement and founds mills                            | `569d798` | ✅     |
| P052-fix  | Scout wanders in ring, one per faction, slower                      | `38c0a52` | ✅     |
| P052-fix2 | Scout mill founding diagnostics and relaxed thresholds              | `4e48eb5` | ✅     |
| P052-fix3 | Wrap step in try/catch to prevent silent loop death                 | `e9f3686` | ✅     |
| P053      | Restore log panel, rate-limit scout logs, raise scout mill distance | `b54142d` | ✅     |
| P054      | Autosave, beforeunload save, and boot load                          | `9001b53` | ✅     |

### Block: Organization

| Prompt | Title                                                 | Commit    | Status |
| ------ | ----------------------------------------------------- | --------- | ------ |
| P055-a | ROADMAP v0.3.0 rewrite; PROMPT_CONVENTIONS.md created | `5954f4f` | ✅     |
| P055-b | Convention update — align report format; add rule R11 | `961d5ff` | ✅     |
| P055-c | Testing audit + roadmap catch-up                      | `d406238` | ✅     |

### Block: New game + housing

| Prompt     | Title                                                                             | Commit    | Status |
| ---------- | --------------------------------------------------------------------------------- | --------- | ------ |
| P056       | New game reset                                                                    | `3ca280f` | ✅     |
| P056.5a    | Test T1: save/load round-trip (`core/save.ts`)                                    | `132feac` | ✅     |
| P056.5f    | CI workflow (GitHub Actions)                                                      | `26b4307` | ✅     |
| P057       | Housing + aging + population cap                                                  | —         | 🚧     |
| P057-a     | Natural aging and death                                                           | `6066f72` | ✅     |
| P057-a-fix | Fix units bug                                                                     | `6066f72` | ✅     |
| P057-b     | Housing cap (HOME=15, +10 per house)                                              | `538f7c8` | ✅     |
| P057-c     | Reproduction cooldown + max 3 children per creature                               | `b49b3c8` | ✅     |
| P057-d     | Buildable houses with colored-square placeholder                                  | `34dcc32` | ✅     |
| P057-e     | Biological reproduction limits, RP per child, hide global food                    | `ad808f0` | ✅     |
| P057-f     | Capital founds at 10 pop, disable auto mills                                      | `80d0450` | ✅     |
| P057-g1    | Functional skill tree with RP purchase                                            | `b1788be` | ✅     |
| P057-g2    | Remove manual build buttons, campfire placeholder, strict bed cap, mitosis skills | `275d395` | ✅     |
| P057-g3b   | Autonomous scout sending                                                          | `1e74951` | ✅     |
| P058-a     | Home reassignment to nearest mill                                                 | `2245710` | ✅     |
| P058-b     | Hauler role (transport food from mill to capital)                                 | `1aee415` | ✅     |

---

## Open Questions

- **ADN is strictly tied to births (+30 RP per child). Food collection does not grant ADN.**

Notes on the **—** rows:

- **Bundled commits** (prompt IDs appear together in one commit message): P008c with P008b in `edfdc7b`; P009b + P009c in `0b01d71`; P012 + P013 in `4f49b9b`; P015–P017 in `5cc3e66`; P018 + P019 in `112ebca`; P023–P026 in `53b7d0a`; P049 with P047 in `b002888`.
- **No dedicated commit** (work landed consolidated in neighboring commits or during the prompt renumbering): P006-v2 (refined in place inside `5dec021`), P007a-fix, the P010/P010-fix\* series, the P011/P011-fix pair, P016-b, P016-fix, P020, P022, P031, P033-b, P036-fix, P036-fix2.
- `5dec021` ("Adding basical spawn points") is the untagged commit that landed P006's spawn work; `e10a1cd` is tagged `(P032)` but its content (rebuild cache on sprite load) is P032-fix's scope.
- P050 also includes the follow-up `a489e23` (ADN stat display for exploration).
- Non-prompt housekeeping commits (sprite art `554f7f4`, `.pxo` untracking `cf060ae`/`35bbe85`, ignores `89fb670`/`f3a918d`) are not prompt rows but are part of the history.

---

## 6. Next Work (Ordered)

Planned prompts from P055 onward, in priority order. Size is an estimate (Chico / Mediano / Grande); each acceptance criterion is checked by the prompt's VERIFY section.

| Prompt    | Title                                                                           | Size    | Acceptance criterion                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| --------- | ------------------------------------------------------------------------------- | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| P056.5b   | Test T2: scout mill founding (pure-function extraction, new `sim/scout.ts`)     | Mediano | ✅ `e05f0ec` — The founding decision is extracted as a pure function `(scout, settlements, tiles, cfg) => { founded, reason }`: rejects spots < 20 tiles from a same-faction settlement, accepts a fertile tile with food ≥ threshold at ≥ 20, and reports reasons.                                                                                                                                                                                                                                                                                                                                          |
| P056.5b.1 | Wire 20-tile founding check into scoutFSM (behavior change + integration tests) | ⬜      |
| P056.5c   | Test T3: economy basics (`storedFood` drain + card deck draw)                   | Chico   | ✅ `692040b` — Settlement `storedFood` drains at 20 %/s (`SETTLEMENT_DRAIN_RATE`) and deposits reach the faction pool (mill vs capital routing); `drawThree()` returns 3 unique cards with no repetition until the deck is empty; `resetDeck` reshuffles.                                                                                                                                                                                                                                                                                                                                                    |
| P056.5d   | Test T4: determinism and exact clamps (`generator.ts`, `entity.ts`/`tick.ts`)   | Chico   | ✅ `c8910dc` — Same seed → deeply equal world (different seeds → different worlds); an entity at exact known coordinates near the boundary lands on the exact expected clamped coordinate after one step.                                                                                                                                                                                                                                                                                                                                                                                                    |
| P056.5e   | Test T5: loop and economy integration (`core/loop.ts`, `sim/tick.ts`)           | Mediano | ✅ `a3752f5` — A `step` that throws (with its own try/catch) does not stop later ticks; `stepSim` scenarios cover starvation → death → removal (marked hp=0, caller removes), passive faction income accrual, and settlement drain integration.                                                                                                                                                                                                                                                                                                                                                              |
| P056.5e.3 | Test that `step` errors are reported (console.error spy or `onError` callback)  | Chico   | Un `step` que lanza dispara `console.error('[step] uncaught exception:', err)` en `main.ts`. Pinear el contrato de reporte, no solo el de continuidad.                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| P057      | Housing + aging + population cap                                                | Grande  | Creatures die of old age; reproduction is blocked above a per-settlement cap; housing structures raise the cap.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| P058      | Micro-Settlement Logistics (Ant-style)                                          | Mediano | Mills become autonomous. Villagers reassign their home to the nearest mill. Haulers carry food from mills back to the capital.                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| P059      | Tiered Skill Tree (Houses & Scouts)                                             | Mediano | Add levels to Houses (Vessel Volumetrics) and Scouts (Flagella Motility). 3 tiers each.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| P059-c    | UI polish for tiered skills                                                     | —       | ✅                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| P060      | Functional Skill Tree                                                           | —       | ✅                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| P061      | Tech Card Redesign (backend only)                                               | Mediano | ✅ `3eba35d` — Cards stop being cosmetic: `CardOption.effect` is a discriminated `CardEffect` union (`food`/`rp`/`noop`); `applyCardEffect(effect, faction, player?)` returns deltas without mutation; `resolveCardChoice` applies the chosen option and discards the 3 shown cards; click handler applies deltas to `state.factions[0]` and `state.player`, marks cards drawn, closes the modal, and resets the cooldown timer. **P061-a** = data engine + pure effects + tests (`2d7f6ce` + hotfix `aa1ae6c`). **P061-b** = selection flow + discard + cooldown reset + tests (`3eba35d`). No UI redesign. |

| P061-a | CardEffect data model + applyCardEffect pure fn + tests | Chico | ✅ `2d7f6ce` + hotfix `aa1ae6c` — `CardOption.effect` is a discriminated `CardEffect` union (`food`/`rp`/`noop`); `applyCardEffect(effect, faction, player?)` returns deltas without mutation; 36 options migrated to the new shape; 7 unit tests. Hotfix `aa1ae6c` renders `opt.description` in the modal (1-line) to restore build. |
| P061-b | Card selection flow: apply effect, discard 3 cards, close modal, reset cooldown | Chico | ✅ `3eba35d` — `resolveCardChoice` in `src/cards/selection.ts` looks up the card/option, calls `applyCardEffect`, returns deltas + discarded ids; click handler in `main.ts` applies `faction.food += foodDelta` and `player.research += rpDelta`, calls `markDrawn`, closes the modal, and resets `lastCardDrawRealTime`; `drawThree()` no longer mutates the global drawn set; 7 unit tests. Target faction is `state.factions[0]` (P061-c follow-up for active/selected faction). |
| P061-c | Card effects target faction: make it explicit (active/pick/both) | Chico | Currently applies to `state.factions[0]` (first faction). A guard closes the modal if no factions exist. Decide UX: picker? both? highest-pop? |
| P061-d | Card choice result feedback (toast with deltas) | Chico | After a choice, show "+20 comida" / "+30 ADN" / "sin efecto" briefly. Currently silent. |
| P061-e | Restore `drawThree()` drawn-mutation semantics OR document escape behavior | Chico | P061-b changed `drawThree()` to NOT mutate the global `drawn` until a choice is made. Escaping the modal keeps cards drawable. Document or revert. |

| P062-a | Full-viewport canvas + 100% zoom-out (fit whole map) | Chico | ✅ `c9dd39d` — `#world` and `#canvas-wrap` become full-viewport (`position: fixed; inset: 0`). `minZoom` flips from `Math.max` to `Math.min` so the whole grid fits with letterbox. New `camera.test.ts` covers minZoom + clampCamera at fit zoom. No handler changes. |
| P062-b | Tactical LOD: distant zoom renders buildings as solid cubes, paths as 1px | Chico | ✅ `b062cb3` — `render/canvas.ts` gains a pure `computeLodLevel(zoom)` (threshold 1.5). `detail` at zoom ≥ 1.5 (sprites); `tactical` below (2px cubes + 1px faction-colored paths). No hit-testing changes. New `lod.test.ts` covers the threshold. |
| P062-c | Glassmorphism overlay + pointer-events (CSS-only UI restyle) | Mediano | ✅ `3914483` — New `#ui-overlay` (fixed, z-index 10, `pointer-events: none`). Topbar + sidebar move inside it and regain `pointer-events: auto`. All panels adopt dark cyan glass: `rgba` bg, `backdrop-filter: blur(8px)`, 1px cyan border + subtle neon glow. No logic/DOM-structure changes beyond node relocation. |
| P062 | 100% Map + Floating UI (umbrella) | — | Superseded by P062-a + P062-b + P062-c. |

| P063 | Petri Dish Boundary Implementation (Small preset) | Grande | ✅ Petri dish boundary (Small preset): ICE band, agar ring, glass reflection, viewport culling. See sub-rows a1/a2/a3/b1/b2/b3b4c/e/f/g/h. |
| P063-a1 | isWalkableActive + home-range tests | Chico | ✅ `9def8bd` |
| P063-a2 | ICE terrain type | Chico | ✅ `03e6124` |
| P063-a3 | Petri dish mask + fertility fix | Chico | ✅ `3200c69` |
| P063-b1 | TERRAIN_INDEX maps ICE | Chico | ✅ `20ca1d0` |
| P063-b2 | Petri dish composition (metal + agar + rings) | Mediano | ✅ `e4afea8` |
| P063-b3b4c | Visible ICE band + agar ring + glass reflection (merged b3+b4+c) | Mediano | ✅ `de11a65` — Banda ICE 1485–1500, vidrio 1496–1502, banda libre 11 px. `ICE_BAND_FRACTION=0.008` (piso 2 tiles). `petriEdge.test.ts` nuevo; 2 aserciones de `generator.petri.test.ts` a muestreo por centro (D3). 37 files / 243 passed. Evidencia: `docs/evidence/P063-b3b4c/`. |
| P063-g | Culling de entidades/settlements fuera del viewport | Mediano | ✅ `4f97761` — `getViewportWorldAABB` + `entityVisible` (puros) aplicados a entidades, anillos de home-range, scouts, campfire, settlements y las pasadas tácticas. −77.5 % de tiempo de `render()` a zoom 2.5 con 1500 criaturas (0.425 → 0.095 ms), 1338/1500 salteadas; paridad visual 0 px de diff a zoom 2.5 / 1.0 / minZoom. `viewportCull.test.ts` (16) + `renderPerf.test.ts` (opt-in, `PERF=1`). Evidencia: `docs/evidence/P063-g/`. |
| P063-d | Docs rollup final (marcar P063 a1–h completo) | Chico | ✅ — Rollup de docs: paraguas P063 cerrado, M4 marcado ✅, CHANGELOG `[Unreleased]` poblado. Este commit. |
| P063-e | wheatCache dirty-flag + 24-frame fallback | Chico | ✅ `16572c7` |
| P063-f | Tile-level cull in buildTerrainCache | Chico | ✅ `93b0b31` |
| P063-h | Photographic desk background | Chico | ✅ `01f65da` |
| P064 | Main Menu + Slots | Mediano | ✅ — Menú principal como ruta separada (Nueva partida / Continuar / Cargar partida / Créditos) con `public/background/menu.png` a `cover`; el canvas y el bucle sólo se montan tras elegir un slot. 5 slots (`microcosm:slot:0..4` + `microcosm:activeSlot`) con metadatos (nombre, año, población, `updatedAt`), confirmación explícita de sobrescritura y migración del `microcosm_v1` heredado a slot 0 «Placa 1». Payload de slot comprimido por RLE (13.7 MB → 172 KB en el preset Small) para que quepan los 5. Tests nuevos: `save-slots.test.ts` (17) y `menu-flow.test.ts` (14, jsdom). Este commit. |

| P065 | Deck of Decisions (3-card draw, invisible countdown, world events) | Grande | ✅ — El repartidor impone 3 cartas cada 15 min reales y el jugador tiene 60 s para quedarse con una (auto-pick a los 60 s con flash, shake de 200 ms y badge AUTO). La carta elegida dispara un evento de mundo tras un retardo invisible uniforme en [0, 15] min; la cadencia de 15 min se reinicia en la elección, así que varias cartas pueden estar pendientes. Mazo de 30 eventos (10 positivos / 20 negativos) barajado por semilla del mundo, sin rebarajado, y la carta elegida sale del mazo para el resto de la partida. Pausa congela simulación, cadencia, ventana de 60 s y eventos pendientes, con overlay de pausa. Nuevos: `src/cards/events.ts` (30 cartas + `applyWorldEffect`), `src/cards/scheduler.ts`, `src/ui/modals/card-draw.ts`, `src/ui/modals/pause-overlay.ts`; API de mazo en `src/cards/deck.ts` (la API P051/P061 queda sin cablear). Estado del mazo y eventos pendientes persistidos en `SaveRuntime.cards`. GDD §16 reescrita (v0.1.5). Tests: `deck` (7), `scheduler` (7), `card-draw` (4). Este commit. |
| P066 | Sci-fi Petri Dish HUD (structure, tokens, real data) | Grande | ✅ — HUD reconstruido sobre `docs/design/UI_SPEC.md` con datos reales: pill superior centrada (único display de DNA + población), toolbar de velocidad (Pause/Play/1×/2×/3× + Settings deshabilitado «Próximamente»), dock izquierdo de 6 botones (DNA tree, Crónicas, Codex, Mercado negro, Laboratorio, Registro), log inferior izquierdo con timestamps `mm:ss` y avisos en amarillo, sidebar derecho con «Island Overview» (minimapa vivo 200×200, % por bioma, contadores) y «Biome Distribution» (donut SVG). Tokens `--hud-scale` con clamp 0.9–1.4 sobre la base 1280×900, paneles anclados a los bordes, `--sidebar-w`/`--log-w` con clamp y layout ≤1024 px con banner de resolución. Nuevos: `src/styles/hud.css`, `src/ui/hud/{view-model,minimap,hud}.ts`, `src/ui/dock/dock.ts`. Tests: `view-model.test.ts` (8) + `minimap.test.ts` (4). Evidencia: `docs/evidence/P066/` (1280×900, 1920×1080, 2560×1440 y comparativa con el target). Pausa P065 verificada (overlay + reanudación). Este commit. |

## 6.0 Milestones (release gates)

| Milestone              | Criterio de salida                                             | Prompts incluidos | Estado |
| ---------------------- | -------------------------------------------------------------- | ----------------- | ------ |
| M0 — Base jugable      | `npm run dev` corre, mundo + facciones + comida + reproducción | P001–P029         | ✅     |
| M1 — Render + UI       | Sprites, cámara, dossiers, DNA tree placeholder                | P030–P048         | ✅     |
| M2 — Interacción       | Cartas, scouts, autosave, new game                             | P049–P056         | ✅     |
| M3 — Economía + skills | Housing, logística, skill tree, cartas funcionales             | P057–P061         | 🚧     |
| M4 — Borde del plato   | ICE + agar + vidrio visibles, culling de entidades             | P062–P063         | ✅     |
| M5 — Menú + slots      | Main menu, slots de guardado                                   | P064              | ✅     |
| M6-bis — GDD compliance| §16 Cards of Decision: 3 cartas / 60 s / retardo invisible       | P065              | ✅     |
| M7 — HUD sci-fi        | HUD del plato con datos reales, responsive 1280–2560             | P066              | ✅     |
| M6 — MVP Dish 1        | Dish 1 jugable de célula a colonia lunar                       | P001–P0NN         | 📋     |

### Sub-prompts for P058: Micro-Settlement Logistics (Ant-style)

- **P058-a:** Home reassignment to nearest mill. ✅ (committed)
- **P058-b:** Hauler role (transport food from mill to capital). ✅ (committed)
- **P058-c:** Capital deposit + visual feedback. ✅ (committed, `347291b`)
- **P059-a:** House tiers (400/800/1500 RP, +5/+10/+20 pop). ✅ (committed, `cf862a7`)

### Sub-prompts for P059: Tiered Skill Tree (Houses & Scouts)

- **P059-a:** House tiers (400/800/1500 RP, +5/+10/+20 pop). ✅ (committed, `cf862a7`)
- **P059-b:** Scout tiers (300/600/1200 RP, 1/2/3 scouts, speed/vision). ✅ (committed, `12bcea5`)
  - **P059-b1:** Scout FSM + Tier 1 (Chemotaxis Scanners, 300 RP). ✅ (committed, `4c7aa13`)
  - **P059-b2:** Tier 2 (Pheromone Trailblazing, 600 RP, 1.5× speed/radius, pheromone trail). ✅ (committed, `12bcea5`)
  - **P059-b3:** Tier 3 (Synaptic Mapping, 1200 RP, 3 scouts, 20% mill discount, optimal route). ✅ (committed, `796206f`)
- **P059-c:** UI update for tiered skills. ✅ (committed, `4c7aa13`, `12bcea5`, `796206f`)

---

## 7. Ideas / Not Scheduled

Ideas discussed but not scheduled. They are documented here so they do not get lost; they are not assigned a prompt number until someone picks them up.

- **Black Market Contraband (Meta-progression / Prestige)**
  - **Value of the Plate:** Each active Petri dish computes a market value (maturity index) based on faction tech progress, eras reached, and total birth history.
  - **Package & Liquidate Sample:** A button in the pause menu allows the player to voluntarily destroy the current plate. The current run is lost, but the scientist earns a permanent global currency called "Contraband Credits".
  - **Desktop Store (Permanent Progress):** Spend Contraband Credits on the main menu to unlock:
    - New Petri dish types (maps with specific agar properties or bacterial infection rates).
    - Stronger chemical reagents in the lab toolbar.
    - Increased genetic points budget for faction initial build.
  - **Technical note:** The profile (Contraband Credits and unlocked tools) must be saved in a separate localStorage key (e.g., `microcosm:profile`) independent of the active dish save (`microcosm:save`). Prepare the global data structures for this now, even if the UI is post-MVP.

- **Isometric tilt** — Apply `ctx.transform()` to give the map a slight 15–20° tilt. _Status: tested in a session; looked wrong with the current sprites because they are drawn front-facing. Post-MVP._
- **Real isometric renderer** — Migrate to a Canvas 2D isometric renderer or a Three.js isometric camera. _Status: requires new sprites drawn at 2:1 diamond proportions and a new render pipeline. Post-MVP, and only if the game warrants the investment._
- **Multiple resources** — Gold, iron, stone, animals. _Status: the architecture supports it, but the food loop needs to be mastered first._
- **Ant-colony logistics** — Villagers with explicit roles (gatherer / hauler / messenger) following defined routes. _Status: overlaps with "commerce" from the GDD. Post-MVP._
- **Slow mode (Sapiens-style)** — Sim years 100× slower, full day/night cycle visible, per-creature stats with personal history. _Status: reuses the same engine; only the time scale and the level of detail exposed to the player change. Post-MVP._
- **Seasonality + era palette** — Instead of a day/night cycle, seasons within each era (spring/summer/autumn/winter) with food/breeding/migration effects, combined with an era-driven palette (prehistoric clear sky, industrial smog, atomic sunset). _Status: post-MVP._
- **Scientist prestige / Legacy** — Meta-progression between runs, as described in the GDD. _Status: post-MVP._
- **Multiple dishes in parallel** — Per GDD §7, 6 dishes total. Dish 2 (Moon) is post-MVP. _Status: frozen until Dish 1 ships (section 8)._
- Latent bug: `drainStoredFood` can push `storedFood` negative with large `dt` (linear formula, no clamp). Documented in T3 test.
- Mojibake: `CARDS` definitions in `src/cards/definitions.ts` have UTF-8 encoding bugs (`Ã³`, `Ã­`). Cosmetic, post-MVP.
- drawCard/drawThree/resetDeck ARE used in main.ts (card modal, ~line 924). The "no consumers" note from P056.5c was incorrect.
- **Petri Dish presets**: `GRID_W=500, islandScale=1.25, PETRI_DISH_RADIUS_FRACTION=0.5` is the "Small" preset. P064+ will make these configurable per dish (Small / Medium / Large). Do NOT change the Small preset until P064 lands.
- **`fertility.test.ts:38`** has a second stale predicate (`t.t === 'WATER'`) that should be canonicalized to `isWalkableActive`.
- **`P063-a1` unknown-type test** uses `'ICE'`, now a real type. Change to `'LAVA'` to preserve the guard.
- **`TERRAIN_INDEX`** in `canvas.ts` could be replaced by `TERRAIN_TYPES.indexOf(t)` (single source of truth). The if-chain works but drifts.
- **ICE has no sprite**: renders as flat `#cfe8f2`. A glass-edge sprite is a future art decision.
- **`stepAI` is O(n²)** for nearest-entity searches. Spatial hash needed when entity count exceeds ~500 (post-MVP).

---

## 8. Frozen Scope Rule

**Dish 1 (Earth) only, fully playable from a single cell to lunar colonization, is the MVP.** Dishes 2–6 (Moon, Mars, Europa, Titan, Milky Way) are documented in docs/GDD.md §7.2 for design coherence and are **not allowed to enter MVP scope**. Dish 2 content begins in the late-MVP prompts at the earliest.

The same freeze applies to scope items explicitly excluded from the whole roadmap:

- **Multiplayer.** The game is single-player, single-tab.
- **Cloud saves, accounts, any backend.** Persistence is `localStorage` only (docs/GDD.md §24).
- **Mobile-native builds.** The target is a browser game embedded on itch.io; responsive-tweaks-in-browser may be revisited, but native apps are out.
- **Any LLM or neural network feature.** Design pillar P1 forbids it — all "AI" is classic state-machine simulation (docs/GDD.md §4, P1).
- **Any runtime dependency that is not strictly necessary.** Zero runtime dependencies is the default; exceptions require explicit approval (docs/CONTRIBUTING.md §8).

Any change to this rule requires an **explicit decision documented in docs/OPEN_QUESTIONS.md**, plus an update to docs/GDD.md §7.3 and to this section in the same commit. Scope creep discovered during a prompt is logged, not absorbed.

> **Grid caveat:** The current MVP grid is 200×200 (P040-c enlarged it from 100×100). The design ambition in docs/GDD.md §10.1 is 500–1000. Scaling past 200×200 toward that target is a future prompt, not a near-term task. The 1500-creature cap at Z3 (docs/GDD.md §24.1) still applies; the larger grid makes viewport culling more important.

---

## 9. Dependency Graph

```mermaid
flowchart LR
    A["Foundation<br/>P001-P004"] --> B["Sim core<br/>P005-P029"]
    B --> C["Render + UI<br/>P030-P048"]
    C --> D["Interaction<br/>P049-P054"]
    D --> E["Organization<br/>P055-a/b/c"]
    E --> F["New game + housing<br/>P056-P057"]
    F --> G["Economy + skills<br/>P058-P060"]
    G --> H["Polish + menu<br/>P061-P064"]
```

Notes:

- Foundation → Sim core → Render + UI → Interaction (P001–P054) is the completed spine; everything from P055 onward is planned (📋).
- Arrows show the primary dependency flow. Blocks after Organization are ordered by priority; some prompts inside a block are independent of each other.

---

## 10. Changelog

| Version | Date       | Summary                                                                                                                                                                                                                                                                            |
| ------- | ---------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 0.3.0   | 2026-10-22 | Prompts P001–P054 marked completed. Renumbered and realigned P055–P064 to match the actual naming used in the project. Ideas section added. Mermaid graph redrawn.                                                                                                                 |
| 0.2.0   | 2026-10-08 | Restructure from phase-based to prompt-based. Completed work (P001–P040-c) documented in section 5, grouped by block. Next work (P041–P056) and ideas sections added. Mermaid graph replaced with block diagram. Frozen scope rule preserved (section 8). Version bumped to 0.2.0. |
| 0.1.1   | 2026-10-03 | Phase 0 status corrected to reflect pending ARCHITECTURE.md.                                                                                                                                                                                                                       |
| 0.1.0   | 2026-10-03 | First version. Phases 0–9 defined with goals, deliverables, definitions of done, dependency graph, frozen scope rule, and roadmap-level exclusions.                                                                                                                                |

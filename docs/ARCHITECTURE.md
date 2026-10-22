# Microcosm — Architecture Document

---

## 1. Cover / Metadata

| Field | Value |
| --- | --- |
| **Title** | Microcosm — Architecture Document |
| **Version** | 0.1.1 |
| **Date** | 2026-10-03 |
| **Author** | The Microcosm team (lead: the author) |
| **Status** | First canonical draft. Items marked "TBD — open question" are intentionally deferred. |
| **Audience** | Human contributors and AI agents. Read this before writing any code (docs/AGENT.md §2). |

**Changelog (document):** see the Changelog section at the bottom of this file.

---

## 2. Purpose and Scope of This Document

This document is the canonical technical reference for the Microcosm codebase. It defines the module structure, the dependency rules between modules, the core data shapes, the runtime architecture (loop, simulation, rendering, UI, persistence), and the recipes for extending the game safely.

Scope:

- **In scope:** how the code is organized, how data flows, what is allowed to import what, coding conventions, build/deploy, and the recipes and anti-patterns that keep the codebase from decaying.
- **Out of scope:** design decisions. Those live in docs/GDD.md and are never re-decided here. Where an architectural choice exists only because of a design choice, the GDD section is cited.

Precedence, in order: docs/GDD.md (design) > this document (structure) > docs/CONTRIBUTING.md (workflow) > docs/AGENT.md (agent conduct). If this document contradicts the GDD, the GDD wins and this document is corrected in the same PR.

For quick reference: GDD answers "what does the game do". ARCHITECTURE answers "how is the code organized". ROADMAP answers "what are we building and when". CONTRIBUTING answers "how do I contribute". AGENT answers "how must an agent behave". OPEN_QUESTIONS answers "what is still undecided".

---

## 3. Guiding Principles

These rules constrain every technical decision in this repository.

| # | Principle | Consequence |
| --- | --- | --- |
| G1 | **Headless simulation** | The simulation must run with no DOM and no canvas. Anything that breaks this is rejected (layer rule R1). |
| G2 | **Zero runtime dependencies** | `package.json` `dependencies` stays empty. Only `vite` and `typescript` as devDependencies. Exceptions require explicit approval recorded in the PR description (docs/CONTRIBUTING.md §8). |
| G3 | **One root state** | All mutable game state lives in a single `GameState` object. No module-level mutable globals. |
| G4 | **Determinism by seed** | All randomness flows through the seeded PRNG in `core/rng.ts`. A run must be reproducible from its seed. |
| G5 | **Data over code** | Balance values live in `core/config.ts`; content (cards, skills, tools, factions, eras) lives in `data/`. Adding content must not require adding logic. |
| G6 | **Budgeted performance** | Targets from docs/GDD.md §24.1 are acceptance criteria: 60 FPS at Z3 with 1500 creatures, 30 FPS at Z0–Z1 with 4 aggregate dishes, load < 3 s, save < 500 KB. Every section below states its budget. |
| G7 | **Design precedes code** | No mechanic enters `src/` before it exists in docs/GDD.md (docs/AGENT.md R6). |
| G8 | **Boring over clever** | Vanilla APIs only. No framework, no CSS-in-JS, no state library, no reactive runtime. |

---

## 4. High-Level System Overview

Microcosm is a single-page application with three runtime concerns: a **headless simulation** (world + creatures + factions), a **Canvas 2D renderer** that draws a read-only view of it, and a **DOM UI** that displays information and emits intents. A fixed-timestep loop drives the simulation; `requestAnimationFrame` drives rendering; an event bus connects them without letting them import each other's internals.

```mermaid
flowchart LR
    subgraph Lowest
        L0["L0 core/"]
        L1["L1 data/"]
    end
    L2W["L2 world/"]
    L2M["L2 meta/"]
    L3["L3 sim/"]
    L4["L4 render/"]
    L5["L5 ui/"]
    L6["L6 cards/"]
    L7["L7 main.ts (wires everything)"]

    L0 --> L1 --> L2W --> L3
    L2M --> L0
    L3 --> L4
    L0 --> L3
    L3 <-. "events / intents via bus" .-> L5
    L3 --> L6
    L7 --> L4
    L7 --> L5
    L7 --> L6
    L7 --> L2M
```

Note: `main.ts` (the composition root) imports from every layer to wire them together; the diagram shows the highest-level entry points only. See §6 rule R7.

Runtime view: `main.ts` boots config → state → world → loop; the loop advances the active dish on a fixed timestep; render draws the visible dish each frame; UI panels subscribe to the event bus and re-render only what changed; `save.ts` serializes `GameState` on a timer and on page lifecycle events.

---

## 5. Module Map

### 5.1 Repository tree

```text
microcosm/
├── index.html            Vite entry; the static shell the canvas and UI mount into
├── package.json          scripts (dev/build/preview), empty runtime dependencies
├── tsconfig.json         strict TypeScript; no emit (Vite transpiles)
├── vite.config.ts        bundler config; MUST set base: './' for itch.io iframes
├── .gitignore            node_modules, dist, editor files
├── README.md             10-line orientation: what it is, how to run it
├── CHANGELOG.md          player/contributor-facing version history (semver)
├── LICENSE               MIT
├── docs/                 canonical references (GDD, ARCHITECTURE, ROADMAP, CONTRIBUTING, AGENT, OPEN_QUESTIONS)
├── public/               static assets served as-is (favicon; sprites in Phase 9)
└── src/
    ├── main.ts           bootstrap only: wire modules, start the loop
    ├── core/             foundation: config, state, loop, rng, events, save
    ├── world/            pure terrain: types, noise, generation, terraform edits
    ├── sim/              headless simulation: entities, AI, factions, settlements, wars, eras, aggregate
    ├── render/           Canvas 2D view: camera, LOD, painter, effects
    ├── ui/               DOM: panels, modals, tools, log, journals, dossiers
    ├── cards/            deck, triggers, card definitions
    ├── meta/             Legacy, achievements, dish unlocks and parallel dishes
    └── data/             static content tables: skills, tools, factions, eras
```

### 5.2 Folder responsibilities

| Folder | Responsibility | Must NOT contain |
| --- | --- | --- |
| `src/core/` | Everything that would still exist if the game had no content: configuration, the root state type and factory, the main loop, the PRNG, the event bus, persistence | Game rules, content tables, DOM code, drawing code |
| `src/data/` | Pure data describing content: research nodes, tools, faction archetypes, era definitions. Data only — no branching logic beyond lookup helpers | Any mutation of `GameState` |
| `src/world/` | Terrain model, value noise / fbm, procedural generation, the RP-cost editable layer | Entities, factions, rendering, UI |
| `src/sim/` | The headless simulation: creature lifecycle, AI state machine, factions, settlements, wars, era progression, the aggregate model for background dishes | DOM access, canvas access, imports from `render/` or `ui/` |
| `src/render/` | Camera transforms, LOD thresholds, painting the world to Canvas 2D, particles and screen shake | State mutation, game rules |
| `src/ui/` | DOM panels and modals, the tools palette, log and journal rendering, intent emission | Game logic, direct state mutation, canvas drawing |
| `src/cards/` | Deck construction, draw triggers, the 30–50 card definitions (docs/GDD.md §16) | Card *effects* applied directly — effects are emitted as events handled by sim |
| `src/meta/` | Legacy currency, achievements, dish unlock and parallel-dish bookkeeping | Detail-mode simulation (delegated to `sim/aggregate.ts`) |
| `src/main.ts` | Composition root: construct modules, connect the event bus, start the loop | Game logic of any kind (layer rule R7) |

### 5.3 Top-level files

| File | Role |
| --- | --- |
| `index.html` | Minimal shell: `<canvas>` root, UI mount points, `<script type="module" src="/src/main.ts">` |
| `vite.config.ts` | Dev server + build; `base: './'` is mandatory — itch.io embeds the build in an iframe and absolute asset paths break it (docs/GDD.md §24) |
| `tsconfig.json` | `strict`, `noUncheckedIndexedAccess`, `noUnusedLocals`, `noUnusedParameters`, `noEmit`, target ES2020, moduleResolution bundler |
| `package.json` | Scripts only; `dependencies: {}` is a hard invariant (principle G2) |
| `CHANGELOG.md` | Semver history mirroring `package.json` `version` |

### 5.4 From the prototype to this structure

The original prototype was a single HTML file mixing constants, simulation, drawing, and DOM handlers. The mapping used in Phase 0/1:

| Prototype region | Destination |
| --- | --- |
| Constant blocks (tile size, speeds, food regen, RP rates) | `core/config.ts` — one home for every balance lever (docs/GDD.md §25) |
| The mutable globals (`world`, `entities`, `factions`, `year`) | `core/state.ts` — fields of `GameState`; globals deleted |
| `requestAnimationFrame` driver | `core/loop.ts` — fixed timestep with accumulator |
| Terrain/food tables and colors | `data/`-owned tables consumed by `world/terrain.ts` |
| Worldgen noise | `world/noise.ts` + `world/generator.ts` |
| Creature step / AI conditionals | `sim/entity.ts` + `sim/ai.ts` |
| Faction and settlement update code | `sim/faction.ts`, `sim/settlement.ts` |
| `ctx.fillRect` painting | `render/painter.ts` |
| Topbar / sidebar / toolbar DOM | `ui/topbar.ts`, `ui/leftSidebar.ts`, `ui/rightSidebar.ts`, `ui/tools.ts` |
| Tool click handlers that mutated state | Intent emitters in `ui/tools.ts` → event bus → `sim/` handlers |

Files that do not exist yet (`core/rng.ts`, `core/events.ts`, `world/editable.ts`, `sim/war.ts`, `sim/era.ts`, `sim/aggregate.ts`, `render/camera.ts`, `render/lod.ts`, `render/effects.ts`, all of `cards/` and `meta/`, `data/factions.ts`, `data/eras.ts`) are created by the phase that needs them (docs/ROADMAP.md).

---

## 6. Module Dependency Rules

Layers, lowest to highest. A module in layer N may import only from layers strictly below it, plus the explicit grants listed.

| Layer | Folder | May import |
| --- | --- | --- |
| L0 | `core/` | **Nothing from other project folders** (native/built-in APIs only) |
| L1 | `data/` | `core/` |
| L2 | `world/` | `core/`, `data/` |
| L2 | `meta/` | `core/`, `data/` |
| L3 | `sim/` | `core/`, `data/`, `world/` |
| L4 | `render/` | `core/`, `data/`, `world/`, `sim/` (read-only) |
| L5 | `ui/` | `core/`, `sim/`, `meta/` (**read-only**; writes go through the event bus) |
| L6 | `cards/` | `core/`, `sim/` (read), `data/` |
| L7 | `main.ts` | everything (wiring only) |

The rules, stated normatively:

- **R1. `sim/` MUST NOT import from `render/` or `ui/`.** The simulation is headless: it must run in a worker, in a test, or during offline catch-up with no screen attached (principle G1). A sim import of render code makes every offline computation depend on a canvas.
- **R2. `render/` MUST NOT import from `ui/`.** Rendering draws the world; UI displays information. They are independent consumers of the same state. If both imported each other, every panel change would force a redraw decision inside the painter.
- **R3. `ui/` MUST NOT mutate game state directly.** UI emits *intents* (typed events on the bus) that `sim/`, `cards/`, or `meta/` handle. Exception: pure UI state — which panel is open, scroll position, modal visibility — lives inside `ui/` and is never written to the save file.
- **R4. `core/` MUST NOT import from any other project folder.** It is the foundation; config, state, loop, RNG, events, and save must be usable by every other layer without pulling content or rules upward.
- **R5. Circular imports MUST NOT exist, ever.** A cycle means one module has the wrong responsibility. Fix the responsibility; never "fix" the cycle with a dynamic import.
- **R6. `world/` MUST NOT import from `sim/`, `render/`, `ui/`, `cards/`, or `meta/`.** World is pure terrain and generation. Terraforming costs RP (a player concept) — the *cost* is charged by `sim/`/`main.ts` orchestration, while `world/editable.ts` only applies the geometric change.
- **R7. `main.ts` is the ONLY file allowed to wire modules together at startup, and it MUST contain no game logic.** If a rule lives in `main.ts`, it belongs in `sim/`, `cards/`, or `meta/`.

```mermaid
flowchart TD
    subgraph "Allowed imports (downward only)"
        direction TB
        L7["L7 main.ts"] --> L6["L6 cards/"]
        L7 --> L5["L5 ui/"]
        L7 --> L4["L4 render/"]
        L7 --> L3["L3 sim/"]
        L7 --> L2W["L2 world/"]
        L7 --> L2M["L2 meta/"]
        L7 --> L1["L1 data/"]
        L7 --> L0["L0 core/"]
        L6 -. "read" .-> L3
        L6 --> L1
        L6 --> L0
        L5 -. "read-only" .-> L3
        L5 -. "read-only" .-> L2M
        L5 --> L0
        L4 -. "read-only" .-> L3
        L4 --> L2W
        L4 --> L1
        L4 --> L0
        L3 --> L2W
        L3 --> L1
        L3 --> L0
        L2W --> L1
        L2W --> L0
        L2M --> L1
        L2M --> L0
        L1 --> L0
    end

    linkStyle default stroke:#2e7d32
```

Forbidden edges are simply absent: any edge not drawn above does not exist. `render/` reaches `world/`, `data/`, and `core/` the same way `sim/` does, reading `GameState` through the reference `main.ts` passes it — it never imports `ui/`.

---

## 7. Data Flow Diagrams

### 7.1 Sim tick

```mermaid
flowchart LR
    A[accumulator reaches 100 ms] --> B[core/loop.ts: advance step]
    B --> C[world: food regen]
    C --> D[sim: AI decisions]
    D --> E[sim: movement]
    E --> F[sim: combat]
    F --> G[sim: faction update]
    G --> H[sim: settlement check]
    H --> I[sim: era check]
    I --> J[core: RP accumulation]
    J --> K[sim: age + deferred add/remove flush]
    K --> L[events emitted → ui, cards, meta subscribers]
```

Order is normative — see §10.1.

### 7.2 Render frame

```mermaid
flowchart LR
    A[rAF fires] --> B[camera: read input deltas]
    B --> C[lod: resolve active zoom level]
    C --> D[painter: terrain layer from offscreen cache]
    D --> E[painter: food overlay if Z2+]
    E --> F[painter: settlements]
    F --> G[painter: entities or faction masses]
    G --> H[effects: particles, shake]
    H --> I[ui overlays drawn as DOM, not canvas]
```

### 7.3 UI update

```mermaid
flowchart LR
    A[sim emits GameEvent] --> B[event bus]
    B --> C[ui subscriber marks dirty flags]
    B --> D[cards subscriber may open modal]
    B --> E[meta subscriber may unlock achievement]
    C --> F[next rAF: ui re-renders only dirty panels]
```

### 7.4 Save / load

```mermaid
flowchart LR
    A["save timer (15 s) / visibilitychange / beforeunload"] --> B[core/save.ts: serialize GameState]
    B --> C[JSON.stringify with schema version]
    C --> D[localStorage.setItem SAVE_KEY]
    D --> E{quota or disabled?}
    E -->|no| F[saved]
    E -->|yes| G[emit SaveFailedEvent → ui toast + console]
    H[boot] --> I[core/save.ts: getItem]
    I --> J{parse + version check}
    J -->|current| K[hydrate GameState]
    J -->|older| L[migration chain]
    J -->|corrupt/absent| M[fresh GameState from seed]
    L --> K
```

### 7.5 Zoom transition (aggregate ↔ detail)

```mermaid
flowchart LR
    A[wheel / pinch] --> B[camera updates zoom]
    B --> C{crossed an LOD threshold?}
    C -->|no| D[draw as before]
    C -->|zoom in across Z1→Z2| E[LOD: materialize entities from faction stats]
    C -->|zoom out across Z2→Z1| F[LOD: collapse entities into faction stats]
    E --> G[emit LodChangedEvent]
    F --> G
    G --> H[ui updates zoom-dependent panels]
```

---

## 8. Core Data Model

Shapes only — no method bodies. Field names and identifiers are English (docs/AGENT.md §4).

### 8.1 Branded IDs

```ts
type Brand<T, B extends string> = T & { readonly __brand: B };

type EntityId    = Brand<number, 'EntityId'>;
type FactionId   = Brand<number, 'FactionId'>;
type SettlementId = Brand<number, 'SettlementId'>;
type TileIndex   = Brand<number, 'TileIndex'>; // row-major: y * W + x
type CardId      = Brand<string, 'CardId'>;    // stable slug: 'first-spark'
type SkillId     = Brand<string, 'SkillId'>;   // stable slug: 'placa-base'
```

**Why branded:** plain `number` IDs are assignable to each other, so passing a `FactionId` where an `EntityId` is expected compiles and fails silently at runtime — the classic source of "creature #3 has faction relations." Branded types keep the runtime representation (a cheap number) while making the compile-time types incompatible. IDs are never array indices-as-identity: entities are addressed by id, and index positions change every deferred-flush (§10.3).

### 8.2 Type catalogue

| Type | Purpose | Key fields | Owner layer | Serialized |
| --- | --- | --- | --- | --- |
| `GameState` | The single root object; every mutable game fact lives here (principle G3) | `version`, `seed`, `year`, `activeDishId`, `dishes`, `scientist`, `legacy`, `cardsState`, `speed`, `paused` | L0 `core/state.ts` | Yes (is the save payload) |
| `World` | The tile grid and its history-independent facts | `width`, `height`, `seed`, `age`, `tiles: Tile[]`, `mode: 'procedural' \| 'editable'` | L2 `world/` | Yes |
| `Tile` | One grid cell | `type: TerrainType`, `food`, `mineral`, `moisture`, `elevation` (all 0–100 except `type`) | L2 | Yes (typed arrays planned — see §14.7) |
| `Entity` | One creature (docs/GDD.md §13.1) | `id: EntityId`, `x`, `y`, `hp`, `hunger`, `age`, `sex`, `strength`, `intelligence`, `sociability`, `aggression`, `faction: FactionId`, `state: AIState`, `emotion`, `role`, `history?: EntityHistory` (optional: pruned on save for anonymous creatures per §14.4) | L3 `sim/` | Partial — see §14.4 |
| `Faction` | One faction and its collective memory (docs/GDD.md §12.2) | `id`, `name`, `colorHsl`, `archetype`, `techLevel`, `resources`, `relations: Map<FactionId, number>`, `memory`, `government`, `isNomad`, `extinct` | L3 | Yes |
| `Settlement` | A populated place | `id`, `x`, `y`, `faction: FactionId`, `population`, `tier: SettlementTier` | L3 | Yes |
| `Dish` | One self-contained world: `World` + its entities, factions, settlements + age (docs/GDD.md §7.1) | `id`, `name`, `world`, `entities`, `factions`, `settlements`, `year`, `mode: 'detail' \| 'aggregate'`, `aggregate?: AggregateSnapshot` | L3 (state assembled by L0) | Yes |
| `Scientist` | The player avatar: name, rank, RP, skills, journal (docs/GDD.md §5) | `name`, `rank`, `rp`, `skills: SkillId[]`, `unlockedTools: ToolId[]`, `journal: JournalEntry[]` | L0 `core/state.ts` | Yes (journal capped — §14.4) |
| `Card` | A card definition (docs/GDD.md §16.1) | `id`, `title`, `body`, `type: CardType`, `rarity`, `era`, `options: CardOption[3]`, `repeatable` | L6 `cards/` | Definitions are code; *resolved state* is serialized |
| `CardOption` | One of three choices | `label`, `immediate`, `longTerm`, `cost: { rp?: number; resource?: ...; pop?: number }` | L6 | No (definition) |
| `CardEffect` | Declarative description of what an option does — resolved by `sim/`, never executed as a callback from UI | `kind: 'rp' \| 'food' \| 'relations' \| 'knowledge' \| 'terrain' \| 'spawn' \| 'flag'`, plus typed payloads | L6 emitted, L3 applied | Only applied results, via events |
| `Skill` | Research tree node (docs/GDD.md §19) | `id`, `name`, `branch: SkillBranch`, `cost`, `requires: SkillId[]`, `effect` | L1 `data/skills.ts` | Definitions in code; unlocked ids serialized |
| `Tool` | A player action (docs/GDD.md §18) | `id`, `name`, `category`, `rpCost`, `radius`, `unlockSkill: SkillId \| null` | L1 `data/tools.ts` | Unlocked tool ids serialized |
| `Era` | Era definition: trigger, unlocks, pacing (docs/GDD.md §9) | `index`, `name`, `trigger`, `techs`, `tools`, `cardTags`, `secondsPerYear` | L1 `data/eras.ts` | Current era index serialized |
| `LegacyState` | Meta-progression between runs (docs/GDD.md §20) | `balance`, `purchases: string[]`, `achievements: string[]`, `dishUnlocks: number` | L2 `meta/legacy.ts` | Yes |
| `SaveFile` | The exact JSON persisted to `localStorage` | `schemaVersion`, `savedAt`, `payload: GameState` | L0 `core/save.ts` | Is the persisted form |

### 8.3 Root state

```ts
interface GameState {
  readonly schemaVersion: number;
  seed: number;
  year: number;
  speed: 0 | 1 | 3 | 10;
  activeDishId: number;
  dishes: Dish[];
  scientist: Scientist;
  legacy: LegacyState;
  cardsState: { drawn: CardId[]; queue: CardId[]; dueAtYear: number };
  fatigue: number;          // divine intervention fatigue (docs/GDD.md §18.4)
  purity: number;           // hidden intervention score (docs/GDD.md §17.2)
}
```

`GameState` is created only by the factory in `core/state.ts` and is passed by reference into `loop`, `sim`, and `render`. No other module may hold a second root.

### 8.4 Enums and their save compatibility

| Enum | Kind | Values | Rationale |
| --- | --- | --- | --- |
| `TerrainType` | numeric enum, **values frozen** | `Ocean = 0, Coast = 1, Plain = 2, Forest = 3, Jungle = 4, Desert = 5, Mountain = 6, Tundra = 7, Snow = 8, Volcano = 9, Swamp = 10, River = 11, Lake = 12, FertileSoil = 13, Wasteland = 14` | Hot path (every tile, every frame) and stored per tile in the save — numbers keep saves small and loops fast. Reordering or renumbering breaks every existing save, so the numeric values are frozen once shipped. |
| `Era` | numeric enum, **values frozen** | `Prehistory = 0 … Space = 9` | Era index is serialized and used in tables (`secondsPerYear[era]`). |
| `CardType` | string union | `'natural' \| 'social' \| 'political' \| 'scientific' \| 'divine' \| 'player'` | Rarely hot; human-readable in saves and card data outweighs bytes. |
| `AIState` | string union | `'SEEK_FOOD' \| 'FLEE' \| 'FIGHT' \| 'MATE' \| 'BUILD' \| 'TRADE' \| 'LEARN' \| 'WORSHIP' \| 'RULE' \| 'EXPLORE' \| 'WANDER' \| 'SEEK_SHELTER'` | Rarely hot; the priority table is indexable by name; matches GDD §13.2 notation exactly. |
| `SettlementTier` | numeric enum, frozen | `Hut = 0 … Metropolis = 4` | Serialized per settlement. |

Saving an unknown numeric value (from a newer save) is a load error, handled by the migration chain (§14.5), never a silent clamp.

---

## 9. Game Loop Architecture

**Decision: fixed timestep for simulation (100 ms), variable-rate render loop, accumulator pattern.**

```text
SIM_TICK_MS = 100            // fixed; every sim step advances exactly 100 ms of game time
MAX_STEPS_PER_FRAME = 50     // catch-up clamp: never simulate more than 5 s per frame

loop(now):
  frameDelta = min(now - last, 1600)         // tab-out clamp (see 9.3)
  last = now
  accumulator += frameDelta * speedMultiplier // speed 0 => paused: skip accumulation
  steps = 0
  while accumulator >= SIM_TICK_MS and steps < MAX_STEPS_PER_FRAME:
    step(activeDish)                          // one fixed sim tick (§7.1)
    accumulator -= SIM_TICK_MS
    steps += 1
  if steps == MAX_STEPS_PER_FRAME:
    accumulator = 0                           // drop backlog; emit LagSpikeEvent
  render(activeDish, accumulator / SIM_TICK_MS)  // interpolation factor, read-only
  backgroundDishTick()                        // aggregate dishes, every N frames (§18)
```

### 9.1 Why fixed timestep

1. **Determinism.** The same seed plus the same number of steps yields the same world, regardless of frame rate. A variable timestep makes behavior device-dependent and bugs unreproducible (docs/GDD.md §3, pillar P1).
2. **Offline progress.** Catch-up after tab-out is "run N steps," a loop, not an integration over jittery wall-clock deltas (docs/GDD.md §8.5).
3. **Consistent AI.** `AI_TICK = 0.4 s` (docs/GDD.md §13.2) means "every 4 sim steps" — exact, not approximate. Movement, hunger, and regeneration all use the same `dt`.

### 9.2 Speed multipliers

Speed scales *accumulated time*, not step size: `speedMultiplier ∈ {0,1,3,10}` multiplies `frameDelta` before it enters the accumulator.

| Speed | Sim steps per real second | Steps per frame at 60 FPS |
| --- | --- | --- |
| 0 (paused) | 0 | 0 |
| 1× | 10 | ~0.17 (one step every ~6 frames) |
| 3× | 30 | ~0.5 |
| 10× | 100 | ~1.67 |

TBD — open question: tick length itself. 100 ms is chosen for headroom (each step may take up to 10 ms and still leave frame budget at 10×); a ~16.7 ms tick would map 1× to one step per frame but shrink the per-step budget to ~1.6 ms at 10×. Tradeoff: finer time resolution vs. cheaper steps. Not blocking any phase.

### 9.3 Tab-out and the spiral of death

- `frameDelta` is clamped to 1600 ms: returning from a 30-minute background tab does not trigger 30 minutes of simulation — offline progress (§14.3) owns long absences, not the loop.
- `MAX_STEPS_PER_FRAME = 50` bounds catch-up to 5 s of game time per frame. Hitting the cap discards the backlog and emits a `LagSpikeEvent` rather than degrading into an ever-growing queue (the classic spiral of death).
- `visibilitychange` triggers a save before the tab goes to the background (§14.3).

### 9.4 Between dishes

Only the **active dish** (the one on screen) runs in detail mode inside the main accumulator. Background dishes tick in aggregate mode at a fixed cadence: `backgroundDishTick()` processes each background dish one step every `BACKGROUND_TICK_FRAMES = 60` frames (~1 s real time), staggered by dish index so 4 dishes never aggregate-tick in the same frame (docs/GDD.md §24.1; §18 below).

---

## 10. Simulation Architecture

### 10.1 Tick order (normative)

```text
step(dish):
  1. world:      food regen (FOOD_REGEN_BASE * dt, docs/GDD.md §15.3)
  2. sim:        AI decisions (only entities whose AI stagger is due)
  3. sim:        movement (apply movement intents from 2)
  4. sim:        combat resolution (batched per tick)
  5. sim:        faction update (resources, relations drift, government)
  6. sim:        settlement emergence + growth check (spatial hash)
  7. sim:        era trigger check
  8. core:       RP accumulation from living creatures
  9. sim:        aging, deaths, births → deferred add/remove queues
 10. core:       flush deferred queues; emit accumulated events
```

Why order matters, and the bugs wrong order produces:

| Wrong order | Bug |
| --- | --- |
| AI before food regen | Creatures starve on tiles that regen in the same tick; hunger deaths correlate with tick index |
| Combat before movement | Damage applied at stale positions; ranged-looking hits from melee states |
| Flush before settlement check | Newly born entities invisible to clustering for one tick; settlements form one tick late |
| Era check before births/factions | Era trigger misses the exact tick a faction crosses its condition; two devices diverge under determinism |
| RP before deaths | Dead creatures pay RP for one tick |

### 10.2 Entity storage: array of structs

Entities are stored as a flat `Entity[]` inside `Dish`, not a `Map<EntityId, Entity>` and not struct-of-arrays.

- **Why AoS:** the AI step reads most fields per entity; locality per entity beats column locality for this access pattern. A `Map` adds hashing overhead with no ordering benefit — iteration order is insertion order, which we do not rely on anyway (ids are identity).
- **Why not SoA:** premature optimization (anti-pattern). Revisit only if profiling at 1500 creatures shows cache pressure in the movement pass (§20.3).
- Lookup by id uses an id→index cache rebuilt on flush (`Map<EntityId, number>`), not a linear scan.

### 10.3 Birth and death: deferred add/remove queues

Iteration must never mutate the array being iterated. Each tick:

```text
bornQueue:  Entity[]      // appended by MATE / Seed Life / spawn effects
deadQueue:  EntityId[]    // appended by combat, hunger, age, tools

during step: iterate entities by index; append only
after step:  remove dead (swap-remove), append born, rebuild id index
```

Swap-remove (move last element into the hole) keeps removal O(1); the id→index cache is rebuilt in the same pass. `faction.pop` and member counts are recomputed once here — never inside the loop.

### 10.4 Faction membership

**Recommendation: memoized counts per tick, not live queries.** Each tick, `faction.ts` computes `memberCount` and `pop` once for all factions in a single pass over `bornQueue`/`deadQueue` deltas plus a per-tick recount at most (cost O(entities) once per tick, not O(queries × entities)). Code that needs "creatures of faction F" repeatedly within one tick reads the memoized list built at tick start; it never re-queries mid-tick.

### 10.5 Settlement emergence: spatial hashing

The emergence rule (4+ same-faction creatures within radius 5, docs/GDD.md §14.1) must not be O(n²):

- Bucket entity positions into a uniform grid of cell size `SETTLEMENT_RADIUS` (5).
- Only same-faction pairs inside the same or adjacent buckets are considered.
- Cost is O(n) average. The check runs on the probabilistic cadence from the GDD (~0.6 per tick), not every tick.
- The bucket grid is rebuilt once per tick from the movement result (it is derived data — never stored in `GameState`).

### 10.6 Wars: batch resolution

Combat is resolved in **one batch per tick** (step 4), not per-entity spam:

- Collect `FIGHT` intents produced by the AI pass.
- Group by contested border region; apply damage from aggregated strengths.
- Relations changes, war declaration, and peace events are computed once per tick from the aggregate (docs/GDD.md §12.5) and emitted as single events.
- This keeps war ticks O(contesting pairs), and makes time dilation during wars (docs/GDD.md §8.3) a single modifier rather than per-hit recomputation.

---

## 11. AI Architecture

### 11.1 Model

Priority-based state machine, re-evaluated every `AI_TICK = 0.4 s` = 4 sim steps (docs/GDD.md §13.2). Between evaluations the entity continues its current movement target.

```ts
type AIState =
  | 'SEEK_FOOD' | 'FLEE' | 'FIGHT' | 'SEEK_SHELTER'
  | 'MATE' | 'RULE' | 'BUILD' | 'TRADE' | 'LEARN'
  | 'WORSHIP' | 'EXPLORE' | 'WANDER';
```

### 11.2 Transition table (condition × priority → state)

Evaluated top-down; the first true condition wins.

| Priority | State | Entry condition (summary of docs/GDD.md §13.2) | Behavior | Exit |
| --- | --- | --- | --- | --- |
| 1 | `FIGHT` | Enemy in combat radius AND relations hostile (or aggression high) | Path to target; damage in range | `FLEE` if outmatched; `WANDER` if target dead |
| 2 | `FLEE` | Threat in escape radius AND hostility justifies it | Move directly away | `WANDER` when out of range |
| 3 | `SEEK_SHELTER` | Hostile weather, night, or threat nearby AND shelter exists | Move to nearest settlement | `WANDER` when safe |
| 4 | `SEEK_FOOD` | `hunger > 55` | Path to highest-food tile in radius; eat | `WANDER` when satiated |
| 5 | `MATE` | `hunger < 30` AND `hp > 70%` AND faction food above threshold AND PRNG roll | Spawn child on walkable adjacent tile | `WANDER` |
| 6 | `RULE` | Creature is a leader (highest-sociability adult in settlement) | Direct settlement priorities | `WANDER` |
| 7 | `BUILD` | In settlement AND role builder/leader AND resources available | Contribute to growth | `WANDER` |
| 8 | `TRADE` | Near foreign settlement/caravan AND relations not hostile | Exchange resources; relations + | `WANDER` |
| 9 | `LEARN` | Near teacher/elder or knowledge resource | Add to faction knowledge | `WANDER` |
| 10 | `WORSHIP` | In religious settlement; ritual resource present | Add to knowledge/morale | `WANDER` |
| 11 | `EXPLORE` | Territory unmapped AND low threat | Reveal unexplored tiles | `WANDER` when explored or threatened |
| 12 | `WANDER` | Default | Random walkable target | Any higher-priority state |

### 11.3 Keeping AI cheap (budget: ≤ 6 µs per entity per AI tick → 1500 × 6 µs = 9 ms, spread across staggered ticks)

1. **Staggered ticks.** Entities do not all think on the same step: each has `aiOffset = entityId % 4`, so only ¼ of entities (~375 at cap) re-evaluate per step → ~2.3 ms worst case, well inside the 10 ms step budget.
2. **Cached neighbor queries.** One spatial hash (rebuilt once per step from movement results) serves food scanning, threat detection, trade, and clustering. Queries are bucket-local.
3. **Early exits.** Priority order means a `FIGHT` decision skips every lower evaluation. Starvation is checked before any spatial query.
4. **No pathfinding in the AI pass.** Movement targets are coarse (tile-level, greedy step); A*-class search is explicitly out of scope for the MVP — a creature re-plans only when blocked.

### 11.4 Adding states without breaking behavior

- New states are added to the `AIState` string union with a SCREAMING_SNAKE name, to the priority table in docs/GDD.md §13.2 first, and to code second.
- The evaluator is table-driven (ordered array of `{state, condition}`); inserting a row is the whole change. Code that special-cases states by name (rendering a "FIGHT" badge, journal text) must have a documented default for unknown states so an old save with a newer state id cannot crash the UI.
- Pitfall: never insert a new state above `FLEE` without re-reading the priority rationale — it silently changes survival behavior of every existing creature (balance surface: docs/GDD.md §25).

---

## 12. Rendering Architecture

### 12.1 Camera

```ts
interface Camera {
  x: number;          // world-space center X (tiles)
  y: number;          // world-space center Y (tiles)
  zoom: 0 | 1 | 2 | 3 | 4 | 5;  // Z0..Z5, docs/GDD.md §11.1
  offsetX: number;    // pan in screen px
  offsetY: number;
}
// worldToScreen(tx, ty) and screenToWorld(sx, sy) are pure functions in render/camera.ts
```

Pan via pointer drag and (Phase 2) WASD/arrows; zoom via wheel/pinch snapping to the six levels. All drawing goes through `worldToScreen` — no ad-hoc coordinate math in the painter.

### 12.2 LOD levels and what each draws

| Level | Terrain | Entities | Settlements | Sim mode |
| --- | --- | --- | --- | --- |
| Z0 | biome regions, faction-colored masses | none (masses) | dots | aggregate |
| Z1 | biome regions + moving clusters | cluster blobs | dots | aggregate |
| Z2 | full tiles + food overlay | 1–2 px dots | small squares | detail |
| Z3 | full tiles + food overlay | 4×4 rects (sprites in Phase 9) | squares by tier | detail |
| Z4 | full tiles | larger rects, HP bars | squares + labels | detail |
| Z5 | full tiles | selected creature highlighted, HP bars | squares + labels | detail |

### 12.3 Draw order (normative)

```text
1. terrain (from offscreen cache, translated/scaled)
2. food overlay          (Z2+ only)
3. settlements
4. entities (or faction masses at Z0–Z1)
5. effects: particles, screen shake
6. selection highlight / hover
```

UI overlays are DOM (`ui/`), never canvas — text rendering, accessibility, and layout are free in DOM, and canvas text at Z0–Z1 would fight the UI layer (rule R2).

### 12.4 Terrain caching

**Yes — an offscreen canvas caches the terrain layer.** Terrain is redrawn only when a tile actually changes: generation, terraforming, fire, erosion. The painter tracks a `terrainDirty` flag plus a dirty-rectangle list; edits push rects, the cache repaints only those rects, and the main pass is a single `drawImage` of the cache. Food overlay and entities are redrawn every frame (they change constantly) but are cheap fill operations.

Budget: the per-frame main pass must stay under 8 ms at Z3/1500 creatures (§20), leaving headroom for input and GC.

### 12.5 Read-only rule

Render **queries** `GameState`; it never mutates it. Hover state, pending pan deltas, and interpolation factors are render-local and never written to state (this is UI/render-local state per rule R3's spirit).

### 12.6 LOD ↔ sim integration (the tricky part)

- Zoom is render's, but sim mode follows it: crossing Z1→Z2 flips the active dish from aggregate to detail simulation; crossing Z2→Z1 flips back (docs/GDD.md §11.2).
- **Materialize (aggregate → detail):** distribute each faction's aggregate stats onto concrete entities — `population` spawns creatures around the faction's territory centroid using the seeded RNG, sampling attribute distributions (strength/intelligence/sociability) from archetype means; `techLevel` seeds faction knowledge; individuals get fresh `history` with founding entries derived from faction memory.
- **Collapse (detail → aggregate):** fold entities into `AggregateSnapshot { pop, techLevel, resources, territory, relations, namedNotables }`; individual histories are pruned except named notables (founders, prophets) referenced by faction memory.
- **What is lost:** anonymous creatures' personal histories. What is preserved: everything at faction level, plus named individuals — the narrative-visible layer (docs/GDD.md §13.3).
- TBD — open question: whether materialization is deterministic (same individuals on repeated zoom in/out). GDD TBD #4 (docs/GDD.md §11.2): deterministic mapping is fair but constrained; stochastic is cheap but may "resurrect" different individuals. Recommendation: derive spawns from a hash of `(seed, dishId, factionId, materializationCount)` so repeated transitions are stable within a run.

---

## 13. UI Architecture

### 13.1 DOM structure

Semantic HTML with a flat, predictable class convention: `data-` attributes for hooks, `mc-` prefixed classes for styling (no CSS framework — anti-pattern list).

```text
<div id="app">
  <header id="topbar">        ui/topbar.ts
  <aside id="left-sidebar">   ui/leftSidebar.ts   (research, log, journal)
  <main id="world">           <canvas>            (render/painter.ts)
  <aside id="right-sidebar">  ui/rightSidebar.ts  (tools, cards, stats)
  <footer id="bottom-strip">  faction strip, alerts
  <div id="modal-root">       cardModal, dossiers
</div>
```

### 13.2 Subscription model: event bus + low-frequency polling

UI subscribes to the typed event bus (§15) for **discrete** things (era advanced, card drawn, faction died, save failed). It does **not** re-render on every sim step.

For **continuous** values (year counter, RP total, population), UI polls `GameState` once per animation frame — but only writes to the DOM when the rendered value actually changed (dirty-check against last displayed value). Justification: these are 6 scalar reads per frame; subscribing the topbar to every tick event would produce 10 DOM writes per second where 1 changed-value check per frame suffices.

### 13.3 Intents, not mutations

UI never writes to `GameState` (rule R3). It emits typed intent events:

```ts
type Intent =
  | { type: 'selectTool'; tool: ToolId }
  | { type: 'applyTool'; tool: ToolId; x: number; y: number }
  | { type: 'setSpeed'; speed: 0 | 1 | 3 | 10 }
  | { type: 'chooseCardOption'; card: CardId; option: 0 | 1 | 2 }
  | { type: 'discardCard'; card: CardId }
  | { type: 'unlockSkill'; skill: SkillId };
```

`main.ts` wires intents to their handlers (`sim/`, `cards/`, `meta/`); UI stays ignorant of game rules (an intent handler that computes an outcome is an anti-pattern — §26).

### 13.4 Modals

One modal host in `#modal-root`. `cardModal`, `factionDossier`, and `creatureDossier` register a renderer + close handler with the host. Rules: exactly one modal at a time; `Esc` closes (docs/GDD.md §22.4 TBD keymap); pausing is available during modals (docs/GDD.md §27); opening a modal is itself a UI-local state change (R3 exception).

### 13.5 Avoiding full re-renders

Each panel exposes `markDirty()`; events and the per-frame poll set flags; a single pass before paint renders only dirty panels. Panels diff their own scalar values before touching the DOM (topbar: 6 numbers; right sidebar: tool affordances). Nothing traverses the whole UI per frame.

### 13.6 Log and journal

Both are **ring buffers** (GDD: 10 visible log lines, updated on a 250 ms cadence — docs/OPEN_QUESTIONS.md entry 5): new entries append to a bounded array (`log: JournalEntry[]`, cap `LOG_MAX = 200`; visible window is the last 10). Rendering happens on append (capped at 4/s) or on demand, never per frame. The Scientist's journal (meta content, docs/GDD.md §5.2) is filterable and rendered on open.

---

## 14. Persistence Architecture

### 14.1 Save file shape

```ts
interface SaveFile {
  schemaVersion: number;       // integer, bumped on breaking shape changes
  savedAt: number;             // epoch ms — drives offline elapsed computation
  game: GameState;             // see §8.3
}
```

Persisted to `localStorage` under `SAVE_KEY` (see §16.2 for the value; docs/OPEN_QUESTIONS.md entry 1 — the key suffix is informational, `schemaVersion` is authoritative).

### 14.2 Persisted vs recomputed

| Persisted | Recomputed on load |
| --- | --- |
| World tiles (type, food, mineral, moisture, elevation) | Spatial hashes, bucket grids, id→index caches |
| Entities (attributes + state, pruned — see 14.4) | Neighbor caches, movement targets |
| Factions (including relations and memory) | Derived per-tick aggregates (member counts) |
| Settlements | Cluster detection scratch data |
| Year, era index, speed, seed | Terrain offscreen canvas (redrawn from tiles) |
| Scientist (RP, skills, journal capped) | UI dirty flags, camera position (defaults to last view — camera is UI-local) |
| LegacyState, cardsState, fatigue, purity | Card deck weighting (recomputed from definitions + `cardsState.drawn`) |
| Aggregate snapshots for background dishes | Detail-mode scratch state (none exists while aggregated) |

### 14.3 Save cadence

1. Every **15 s** (docs/GDD.md §24) while running.
2. On important events: era advance, card resolution, run win/loss, skill unlock.
3. On `visibilitychange` → hidden.
4. On `beforeunload`.
5. Never inside a sim step (save is a read of state between steps).

### 14.4 Offline progress

1. On boot: `elapsedMs = now - savedAt`.
2. Cap: `offlineCapMs` = 24 h base, extendable by Legacy purchases (docs/GDD.md §8.5); difficulty mode may modify the cap (§16.4).
3. Apply as **aggregate catch-up**: each background/inactive dish advances `elapsedSimYears = elapsedMs / secondsPerYear(era) * 1` using faction-level statistics — population growth curves, tech drift, relation drift, era trigger checks — **not** per-entity simulation. Cost is O(factions), so a 24-hour gap with thousands of creatures is milliseconds.
4. Events during the gap (era changes, extinctions, wars, settlements) are collected into the offline progress report; cards that came due are queued, never auto-resolved (docs/GDD.md §8.5).
5. Save size discipline: individual histories are pruned on save (keep named notables only), journals capped, and floats rounded to 4 decimals — target **< 500 KB**.

Note: this is a budget-driven decision and it has a narrative cost — anonymous creatures lose their personal history across a save/load cycle. See GDD §13.3 and GDD §29 (open question) for the design-side TBD.

TBD — open question: aggregate vs. full-detail offline fidelity (GDD TBD #3, docs/GDD.md §8.5). Recommendation: aggregate, accepting divergence; full detail for a 24-hour gap risks multi-second boot times.

### 14.5 Migration

Chain of pure functions, one per version:

```text
migrations: { 1→2, 2→3, … }
load(): parse → switch(schemaVersion) → apply chain in order → validate → hydrate
```

- Old saves migrate automatically; each migration is a small pure function (`(old: unknown) => unknown`) covered by a manual fixture check.
- If `schemaVersion` is **newer** than the build: refuse to load with a visible warning (never silently downgrade), offer "start fresh" (the old save is kept under a backup key).
- Migration notes are mandatory when adding a save field (recipe §25.7).

### 14.6 Multi-dish saves

All dishes live in `GameState.dishes[]`. A background dish stores its `AggregateSnapshot` (not its entity array) when in aggregate mode — this is the main save-size lever for 4 parallel dishes. The active dish always stores detail data.

### 14.7 Failure modes

| Failure | Behavior |
| --- | --- |
| `localStorage` disabled (private mode) | Catch on first probe at boot; run in memory-only mode; show a persistent warning that progress will not persist |
| Quota exceeded (`QuotaExceededError`) | Catch in `save.ts`; prune (older log entries, non-notable histories, rounded floats); retry once; on second failure emit `SaveFailedEvent` → toast + console; never crash the loop |
| Corrupt JSON / failed parse | Keep the raw string under `SAVE_KEY + '_corrupt'` for forensics; start a fresh run; notify the player |
| Save during `beforeunload` throws | Swallow with console error — the page is closing; the 15 s timer already covered most state |

Only `core/save.ts` touches `localStorage` (§26 anti-pattern).

---

## 15. Event System

### 15.1 Why a bus

Four independent consumers (UI, cards, meta/achievements, journal) need to know what the simulation did. Direct calls would make `sim/` import `ui/` (rule R1 violation) and make every new consumer a new `sim/` edit. The bus inverts the dependency: producers emit, consumers subscribe, nobody imports anybody.

### 15.2 Event types (discriminated union)

```ts
type GameEvent =
  | EntityBornEvent        // { id, species?, faction }
  | EntityDiedEvent        // { id, cause, faction }
  | FactionFoundedEvent    // { id, name, archetype }
  | FactionExtinctEvent    // { id }
  | RelationsChangedEvent  // { a, b, delta, reason }
  | WarDeclaredEvent       // { aggressor, defender }   → triggers time dilation (GDD §8.3)
  | PeaceSignedEvent
  | SettlementFoundedEvent // { id, faction, x, y }
  | EraAdvancedEvent       // { from, to }
  | CardDrawnEvent         // { card }
  | CardResolvedEvent      // { card, option }
  | SkillUnlockedEvent     // { skill }
  | ToolAppliedEvent       // { tool, x, y, rpCost }    → increments fatigue (GDD §18.4)
  | RunConcludedEvent      // { won, eraReached, legacyAwarded }
  | LodChangedEvent        // { from, to, materialize | collapse }
  | SaveFailedEvent
  | LagSpikeEvent;         // { droppedMs }
```

### 15.3 Emission and subscription map

| Emitter (layer) | Events | Subscribers |
| --- | --- | --- |
| `sim/` (L3) | entity/faction/settlement/war/era | `ui/` (log, topbar), `cards/` (triggers), `meta/` (achievements), `ui/journal` |
| `cards/` (L6) | `CardDrawn`, `CardResolved` | `ui/cardModal`, `sim/` (apply effects), `meta/` |
| `meta/` (L2) | `RunConcluded`, achievement unlocks | `ui/`, `core` (Legacy) |
| `core/save` (L0) | `SaveFailed` | `ui/` toast |
| `core/loop` (L0) | `LagSpike`, `LodChanged` (via render) | `ui/` diagnostics |
| `ui/` (L5) | **intents only** (§13.3) — handled by `main.ts` wiring | `sim/`, `cards/`, `meta/` |

### 15.4 Sync emit, queued heavy processing

- Emit is **synchronous**: `emit(event)` calls subscribers immediately, in subscription order. Predictable ordering matters for determinism (e.g., `CardResolved` must reach sim before achievements score it).
- Heavy subscribers (journal persistence, achievements batch scoring, offline report assembly) do not work inside the callback — they append to their own queue and drain outside the sim step (after step 10 of §10.1, or on the next frame).
- Emitting during iteration is allowed; **state mutation from a subscriber** must go through the documented handler for that event, never ad-hoc writes.

### 15.5 Leak prevention

Every long-lived subscriber registers through `main.ts` wiring with an explicit dispose function collected in a `disposers[]` array drained on teardown (relevant for dish teardown in Phase 6). Rules: subscribers are registered exactly once at boot; panels that mount/unmount (modals) unsubscribe in their `close()`; no anonymous subscriptions without a stored unsubscribe handle. A subscriber that outlives its panel writes to a detached node — the bug class the pattern prevents.

---

## 16. Configuration and Balance Parameters

### 16.1 The contract

1. Every tunable parameter lives in `src/core/config.ts`. **No magic numbers in `world/`, `sim/`, or `render/`** (rule R7: config is the balance surface).
2. Parameters are grouped by concern: `TIME`, `WORLD`, `AI`, `FACTION`, `COMBAT`, `ECONOMY`, `CARDS`, `RENDER`, `SAVE`, `OFFLINE`, `DIFFICULTY`.
3. Every value is exported as a module-level constant in `SCREAMING_SNAKE_CASE` and documented with a one-line comment.
4. Changing a value requires updating the Balance Levers table in docs/GDD.md §25 in the same PR (docs/CONTRIBUTING.md §8).

### 16.2 Initial values (cross-referenced to docs/GDD.md §25)

| Group | Parameter | Initial | Description |
| --- | --- | --- | --- |
| TIME | `SIM_TICK_MS` | 100 | Fixed sim step length in real ms |
| TIME | `AI_TICK_STEPS` | 4 | Steps between AI re-evaluations (0.4 s) |
| TIME | `SECONDS_PER_YEAR` | [2,3,5,8,8,10,12,12,12,15] | Per-era base rate (GDD §8.2) |
| TIME | `SPEEDS` | [0,1,3,10] | Player speed tiers (GDD §8.4) |
| TIME | `DILATION_FACTOR` | 2 | Seconds-per-year multiplier during wars/extinctions/endgame (GDD §8.3) |
| WORLD | `W`, `H` | 100 | MVP grid (GDD §10.1); design target 500–1000 post-MVP |
| WORLD | `TILE` | 6 | Render tile size in px (design target 8 logical px) |
| WORLD | `SETTLEMENT_MIN_POP` | 4 | Creatures needed to found a settlement (GDD §14.1) |
| WORLD | `SETTLEMENT_RADIUS` | 5 | Clustering cell size in tiles |
| AI | `AI_HUNGER_THRESHOLD` | 55 | Hunger that triggers `SEEK_FOOD` |
| AI | `AI_STAGGER` | 4 | Entity-id modulus for staggered AI ticks |
| FACTION | `RELATION_MIN` / `RELATION_MAX` | −100 / +100 | Relations range (GDD §12.3) |
| FACTION | `WAR_RELATION_THRESHOLD` | TBD | War declaration threshold (GDD §12.5 — open) |
| COMBAT | `FIGHT_DAMAGE_BASE` | TBD | Base combat damage pending playtesting (GDD §29) |
| ECONOMY | `RESEARCH_PER_CREATURE` | 0.02 | RP per creature per second (GDD §15.2) |
| ECONOMY | `STARTING_RP` | 50 | RP at run start (GDD §15.2) |
| ECONOMY | `FOOD_REGEN_BASE` | 0.015 | Base tile food regen per second (GDD §15.3, §25) |
| ECONOMY | `MAX_ENTITIES` | 700 | Population ceiling (design target 1500 at Z3) |
| CARDS | `CARD_N_BY_ERA` | [60,50,40,35,30,25,20,15,12,10] | Sim years between periodic draws (GDD §16.2) |
| CARDS | `CARD_MIN_REAL_SECONDS` | 30 | Hard cap on draw frequency (GDD §16.2) |
| RENDER | `LOD_THRESHOLDS` | Z0–Z5 | Zoom thresholds (GDD §11.1) |
| RENDER | `MAX_ENTITIES_Z3` | 1500 | Detail-mode creature cap (GDD §24.1) |
| RENDER | `BACKGROUND_TICK_FRAMES` | 60 | Frames between aggregate ticks of a background dish |
| SAVE | `SAVE_INTERVAL_MS` | 15000 | Autosave cadence (GDD §24) |
| SAVE | `SAVE_KEY` | `'microcosm_v1'` | localStorage key |
| SAVE | `MAX_LOG_ENTRIES` | 200 | Ring-buffer cap (10 shown) |
| OFFLINE | `OFFLINE_CAP_MS` | 86400000 | 24 h base offline cap (GDD §8.5) |
| OFFLINE | `OFFLINE_RATE` | 1× | Offline sim rate (no speed multiplier) |
| DIFFICULTY | `MODE_OVERRIDES` | see 16.4 | Per-mode multipliers (GDD §21) |

### 16.3 No magic numbers

Enforced by review and by the recipes (§25): if a literal number encodes game balance, it belongs in `config.ts` with a GDD citation. Purely structural constants (0, 1, array offsets, canvas z-order indexes) are exempt.

### 16.4 Difficulty modes: multiplier map (recommendation)

**Recommendation: a multiplier map over the base config, not a full config per mode.**

```ts
interface ModeOverride {
  secondsPerYear: number;     // 'era' = follow GDD §8.2 table; number = fixed
  cardFrequency: number;      // 1.0 normal, 0.6 realistic, 0.2 long sim, NaN sandbox
  rpGain: number;             // 1.0 / 0.8 / 0.6 / 0
  extinctionPressure: number; // survival modifier
  offlineCap: number;         // multiplier on OFFLINE_CAP_MS
}
```

Why multipliers: four modes × ~40 parameters is 160 values to keep in sync — a drift hazard. A mode overrides only what GDD §21 specifies; everything else inherits the base. `SANDBOX` sets card draws to 0 and RP costs to 0 per the GDD. This resolves the presentation of §21's "seconds/year" column as a *fixed override when specified, era table otherwise* — see GDD TBD #14 (docs/GDD.md §21): the architecture supports both; which one the design wants remains open.

---

## 17. Randomness and Determinism

### 17.1 Why seeded PRNG

1. **Reproducible bugs** — a seed reproduces a reported run exactly.
2. **Replayable runs** and future spectating/debugging tools.
3. **Deterministic offline catch-up** — aggregate growth uses the same stream family with derived sub-seeds, so two devices that load the same save and elapsed time converge.

### 17.2 Recommendation

`src/core/rng.ts`: **mulberry32** — 32-bit state, ~4 lines, fast, good enough distribution for game use, trivially serializable (the seed *is* the state).

```ts
// shape only
function mulberry32(seed: number): () => number;   // returns [0, 1)
```

Streams: one **root seed** (in `GameState.seed`) spawns derived streams by `mix(root, streamId, streamCounter)` — e.g., `worldgen`, `factionPool`, `cards`, `aiTieBreaks`, `dish:<id>`. Deriving keeps one subsystem's consumption from shifting another's sequence (a classic determinism bug: drawing an extra card re-rolls every creature's `WANDER` target).

### 17.3 Where randomness is allowed / forbidden

| Allowed (derived streams) | Forbidden (must be deterministic) |
| --- | --- |
| Worldgen noise offsets, biome placement | Balance-critical math: combat damage outcomes driven by `COMBAT` config |
| Faction archetype pool draw (GDD §12.1) | RP costs, food regen, era trigger math |
| Card draws and weighted deck selection (GDD §16.2) | Anything compared across devices (save sync, offline convergence) |
| AI tie-breaks (equal-priority targets) | |
| MATE rolls, disaster probabilities | |

`Math.random()` is banned outside `core/rng.ts` (§26).

### 17.4 Seed handling and reproduction

- The seed is stored in `GameState.seed`, displayed to the player at run start (docs/GDD.md §10.4), and included in save diagnostics.
- Reproduce a run: load the save (or start fresh with `--seed=N`), set all stream counters to initial values, re-run N steps. Because the timestep is fixed (§9), step count — not wall clock — drives history.
- Pitfall: iterating a `Map` or relying on object key order in sim code makes "reproduction" dependent on insertion order, which is itself order-dependent — always iterate by explicit id arrays.

---

## 18. Multi-Dish Architecture

### 18.1 Detail vs aggregate

| | Detail (active dish) | Aggregate (background dishes) |
| --- | --- | --- |
| Entities | Full `Entity[]` simulated | Not stored as individuals; `AggregateSnapshot` |
| Ticking | Every sim step in the accumulator | One step per `BACKGROUND_TICK_FRAMES`, staggered |
| Cost per tick | O(entities) | O(factions) |
| Fidelity | GDD §13 rules | Statistics: population, tech, territory, relations, named notables |
| Used by | On-screen dish, Phase 0–5 | Background dishes, offline catch-up, Z0–Z1 of 4 dishes (GDD §24.1) |

```ts
interface AggregateSnapshot {
  factions: Array<{ id: FactionId; pop: number; techLevel: number;
                    territory: number; resources: Resources;
                    relations: Array<[FactionId, number]> }>;
  year: number; eraIndex: Era;
  namedNotables: EntityId[];
}
```

### 18.2 Active dish

The dish on screen — `GameState.activeDishId` — is the only dish in detail mode. Switching dishes (Phase 6) collapses the outgoing dish and materializes the incoming one (§18.3), then rebinds render and UI to the new `Dish`.

### 18.3 Materialize / collapse

- **Collapse (detail → aggregate):** invoked when a dish stops being active or crosses to Z0–Z1. Fold entities per faction into the snapshot; prune anonymous histories; keep named notables; emit `LodChangedEvent{ collapse }`. The entity array is released.
- **Materialize (aggregate → detail):** invoked when a dish becomes active or crosses to Z2+. Rebuild entities from `population` + archetype attribute distributions using the hashed materialization seed (§12.6); rebuild `faction.members`; emit `LodChangedEvent{ materialize }`.
- **What is lost:** anonymous individual history and exact positions at the moment of collapse. **What is preserved:** faction-level history, named notables, relations, tech, and year — the narrative-visible layer (docs/GDD.md §13.3).
- Both directions are triggered by LOD crossing or dish switch, never both in the same frame; the transition is a single synchronous operation between steps (never mid-step).

### 18.4 Offline catch-up for background dishes

Same aggregate engine as §14.4: elapsed real time → sim years via the dish's era rate and mode override → N aggregate steps (population growth, tech drift, relation drift, era checks) → event summary for the "While you were away..." report (docs/GDD.md §8.5). Cards due are queued, never resolved (GDD §8.5).

TBD — open question: exact collapse/materialization determinism (GDD TBD #4). Recommendation in §12.6 applies here too.

---

## 19. Error Handling and Logging Strategy

1. **Loop-level try/catch.** `core/loop.ts` wraps each `step()` and the render pass. A throw is caught, converted to a `LoopErrorEvent` with the current year/dish/phase context, the offending step is skipped, and the loop continues. One bad entity must not kill a 4-hour run.
2. **Entity-level guardrails.** Sim code treats NaN/undefined as bugs: a helper validates numeric fields at flush time and, on corruption, removes the entity with a logged `EntityDiedEvent{ cause: 'corrupt' }` — never propagates NaN into food or RP (NaN in the economy silently poisons every downstream number).
3. **Load-level validation.** Parse failures and schema mismatches are handled in §14.5–14.7 — always with a fallback path (fresh run), never a white screen.
4. **Logging through the bus, not `console.log` spam.** Diagnostics are emitted as events; `main.ts` attaches a console sink gated by `config.LOG_LEVEL` (`'error' | 'warn' | 'info' | 'debug'`, default `'warn'` in dev, `'error'` in the production build). No `console.log` remains in shipped code paths.
5. **Errors surfaced to the player** (save failure, corrupt save, lag spike) go through `ui/` toasts — the player always learns when persistence fails; silent data loss is forbidden.
6. **No error-swallowing:** every `catch` either recovers visibly or reports. An empty `catch {}` is an anti-pattern (§26).

---

## 20. Performance Strategy

### 20.1 Budgets (from docs/GDD.md §24.1 + frame math)

| Budget | Value | Derivation |
| --- | --- | --- |
| Frame at 60 FPS | 16.6 ms total | 1 / 60 |
| Render pass | ≤ 8 ms at Z3/1500 | Leaves headroom for input + loop |
| One sim step | ≤ 10 ms worst case | 10× speed = 100 steps/s ≈ 6–17 steps/frame; steps must stay ≤ 10 ms or 10× drops frames |
| AI re-evaluation batch | ≤ 2.3 ms per step | 1500 entities ÷ 4 stagger × 6 µs |
| Aggregate tick (background dish) | ≤ 1 ms | O(factions); 4 dishes staggered across frames |
| Load | < 3 s | Boot → interactive, GDD §24.1 |
| Save | < 500 KB | localStorage quota safety, GDD §24.1 |

### 20.2 Known bottlenecks, in order of likelihood

1. **Entity AI pass** at 1500 creatures → mitigations: stagger (§11.3), spatial hash reuse, early exits.
2. **Terrain redraw** if the offscreen cache is mis-invalidated → dirty rects (§12.4); a full terrain redraw every frame is a bug, not a strategy.
3. **Entity painting** at Z2 (1–2 px dots × 1500) → batch by color: sort draws so same-colored fills run consecutively; no `save()`/`restore()` per entity.
4. **DOM writes** from UI → dirty flags + changed-value checks (§13.5); per-frame full-panel re-renders are forbidden.
5. **JSON.stringify of large saves** → prune before serialize (§14.4); if a save exceeds 100 ms, move to chunked serialization (TBD).

### 20.3 Profiling plan

- Measure first; optimize only against a profile (anti-pattern: premature optimization, §26).
- Tooling: Chrome DevTools Performance panel; mark phases with `performance.mark()` around `step()` and the render pass; the dev overlay shows step ms, entity count, and FPS (dev-only, stripped from production).
- Gate for merging perf-sensitive changes: reproduce the GDD targets — 60 FPS at Z3 with 1500 entities, 30 FPS at Z0–Z1 with 4 aggregate dishes — and report before/after numbers in the PR (docs/CONTRIBUTING.md §8).
- Revisit Array-of-Structures → Struct-of-Arrays (§10.2) only if profiles show cache pressure in movement.

---

## 21. Testing Strategy

Microcosm uses **vitest** as its test runner. It is a devDependency only; the runtime bundle remains zero-dependency (principle G2). Tests live next to the code they cover, in `__tests__/` folders, named `<module>.test.ts`.

Every sim/ and core/ module MUST have tests for its pure functions (state in → state out). Tests must not import from render/ or ui/, must not touch the DOM, and must not depend on wall-clock time.

Running tests:
  npm test          runs the full suite once
  npm run test:watch  watch mode during development

The rule for every future prompt: if the prompt changes a pure function in sim/ or core/, it MUST add or update a test for the new behavior. The agent's report must state the test count and result.

### 21.1 What is testable today (manual, scripted)

| Area | How |
| --- | --- |
| Headless sim | A dev-only script boots `GameState`, runs N steps, asserts invariants (no NaN, entity count bounds, faction pop ≥ 0, year advanced exactly N × 100 ms) |
| Determinism | Run the same seed twice for 10 000 steps; assert identical state hash. This is the single highest-value check in the project |
| Save/load | Save → fresh load → state hash equality; migrate a fixture save from each older `schemaVersion` |
| Offline progress | Backdate `savedAt`, reload, assert report contents and year advance per §14.4 |
| Performance | Dev overlay FPS/step-ms at Z3 with 1500 spawned entities |

### 21.2 What stays manual (by design)

Rendering correctness (LOD legibility, draw order), UI flows (modals, intents), game feel (balance), and the itch.io embed. Each is exercised by a documented play session: `npm run dev` → checklist in the PR description (docs/CONTRIBUTING.md §5).

### 21.3 Invariants worth asserting everywhere

1. No `NaN` in any numeric field of `GameState` after a step.
2. Relations stay within `−100 ≤ relations ≤ +100` for every faction pair.
3. Entity count ≤ `MAX_ENTITIES`; no entity references a nonexistent or extinct faction.
4. Year only increases; speed only changes between steps.

TBD — open question: introducing a test runner (vitest as a devDependency) once Phase 1 lands. Tradeoff: real regression safety vs. the project's minimal-tooling preference. Requires explicit approval per rule G2.

---

## 22. Build and Deployment Pipeline

### 22.1 Configuration invariants

`vite.config.ts`:

```ts
export default defineConfig({ base: './' })   // mandatory: itch.io iframe (GDD §24)
```

`tsconfig.json`: `strict: true`, `noUncheckedIndexedAccess: true`, `noUnusedLocals: true`, `noUnusedParameters: true`, `target: ES2020`, `moduleResolution: "bundler"`, `noEmit: true`.

`package.json` scripts:

| Script | Command | Purpose |
| --- | --- | --- |
| `dev` | `vite` | Dev server with HMR |
| `build` | `tsc --noEmit && vite build` | Type-check gate + production bundle to `dist/` |
| `preview` | `vite preview` | Serve the production build locally before upload |

### 22.2 itch.io upload procedure

1. `npm run build` — must exit 0 with no TS errors.
2. Open `dist/index.html` locally or via `npm run preview` and verify: game loads, assets resolve (relative paths), save persists across reload.
3. Zip the **contents** of `dist/` (select the files inside the folder — `index.html` must be at the zip root, not nested).
4. itch.io → project → Uploads → "This file will be played in the browser" → upload zip → embed configuration defaults to iframe; `base: './'` makes this work.
5. Verify in the embedded iframe on the itch.io page itself, not just locally.

### 22.3 Versioning and checks

- Semver in `package.json` `version`, mirrored in `CHANGELOG.md` and in each doc's own changelog table.
- Optional (recommended, not required): a GitHub Actions workflow running `npm ci && npm run build` on every PR — a cheap guard so a red build is never merged. Adding it is a repo-config change, documented in docs/CONTRIBUTING.md.

---

## 23. Coding Conventions

| Topic | Rule |
| --- | --- |
| File naming | `camelCase.ts` (e.g., `cardModal.ts`, `leftSidebar.ts`) |
| Type naming | `PascalCase` (`GameState`, `FactionArchetype`) |
| Functions / variables | `camelCase` (`spawnEntity`, `activeDishId`) |
| Module-level constants | `SCREAMING_SNAKE_CASE` (`FOOD_REGEN_BASE`); config *keys* follow the same style for grep-ability |
| Enums | `PascalCase` members, numeric values frozen once shipped (§8.4) |
| Comment language | **Spanish** — the author's preference. Docs and identifiers stay English (docs/AGENT.md §4). Do not "fix" Spanish comments to English. |
| Comment style | Explain WHY, never WHAT. No redundant comments. JSDoc on exported public functions |
| Max file size | **400 lines soft, 600 hard.** Past 600: split the module (this supersedes the interim 400-line working rule in docs/CONTRIBUTING.md §8 — soft 400 is a review signal, hard 600 is a merge blocker) |
| Max function size | 60 lines soft, 100 hard |
| Imports | Relative paths. No path aliases until the codebase exceeds 50 files; then introduce `@/` and document it here in the same PR |
| Semicolons | Yes, always |
| Quotes | Single quotes for strings; backticks for templates |
| Trailing commas | Yes, in multiline constructs |
| TODO format | `// TODO(handle): description` — never bare TODOs (docs/AGENT.md R10) |
| Types | `strict` everywhere; no `any`, no `@ts-ignore`, no `as unknown as X` (docs/AGENT.md R2) |

---

## 24. How to Add a New System (e.g., religion, disease, trade)

A "system" is a new concern that spans sim ticks — the largest change class.

1. **Design first.** Write the mechanic in docs/GDD.md (numbers, rules, tradeoffs). No GDD section, no code (rule G7). If uncertain, log it in docs/OPEN_QUESTIONS.md with `Status: still open` and stop (docs/AGENT.md §6).
2. **Place it by layer.** A sim concern gets `src/sim/<system>.ts` (L3). Content tables go to `data/`. Anything pure-terrain goes to `world/`. Never new top-level folders without discussion (docs/AGENT.md R3).
3. **Config first.** Add every tunable to `core/config.ts` under the right group and cite the GDD section; update docs/GDD.md §25.
4. **Define events.** Add emissions to the `GameEvent` union (§15.2); list emitter and subscribers in the §15.3 table.
5. **Insert into the tick.** Choose the position in the §10.1 order and justify it (a wrong position causes the bug classes listed there).
6. **Wire in `main.ts` only** — subscription and intent registration live in the composition root (rule R7).
7. **Save state.** If the system owns state, add it to `GameState`, serialize it, and bump `schemaVersion` if the shape breaks anything (recipe §25.7).
8. **Verify.** `npm run build`; determinism run (same seed, same hash); manual scenario per §21.2.

**Checklist**

- [ ] GDD section written (or PR links an existing one)
- [ ] Config parameters added with GDD citations; docs/GDD.md §25 updated
- [ ] Events added to the union; emitters/subscribers documented
- [ ] Tick position chosen and justified; no layer rules violated
- [ ] Save field + migration decision recorded
- [ ] `npm run build` green; determinism check passes
- [ ] No new runtime dependency
- [ ] Files stay under 600 lines / functions under 100 lines

---

## 25. Recipes: New Tool / Card / Faction / Era / AI State / Save Field

### 25.1 Adding a new tool

Files: `data/tools.ts` → `core/config.ts` (if new tuning value) → `sim/` handler → `ui/tools.ts` (palette entry) → docs/GDD.md §18.

1. Add the `Tool` entry: `id`, `category`, `rpCost`, `radius`, `unlockSkill` (era/research gate from GDD §18.2).
2. Implement the effect as a pure function over `GameState` in `sim/` (geometry + state change); charge RP and increment `fatigue` (GDD §18.4).
3. Register the palette button in `ui/tools.ts`; the button emits `applyTool` intent (§13.3) — **no logic in the handler**.
4. Handle the intent where `main.ts` wires it; emit `ToolAppliedEvent`.
5. Document the tool in docs/GDD.md §18.2.

Pitfalls: charging RP in the UI (bypasses fatigue and purity accounting); hardcoding the radius instead of config.

**Checklist**

- [ ] Data entry + config + GDD row
- [ ] Effect pure, in `sim/`, headless-testable
- [ ] Intent-only UI path; `ToolAppliedEvent` emitted
- [ ] RP + fatigue charged once

### 25.2 Adding a new card

Files: `cards/definitions.ts` → `cards/deck.ts` (if new tag) → docs/GDD.md §16.4.

1. Define the card: stable `CardId` slug, era tag, type, rarity, body in the Scientist's voice (GDD §5.2), **exactly 3 options** each with immediate consequence, long-term consequence, and cost (GDD §16.1).
2. Express effects as declarative `CardEffect` data (§8.2) — never inline callbacks.
3. Ensure the era filter and weight behave (deck.ts); mark `repeatable` only per GDD TBD #8 decision.
4. Resolve through the event path: `chooseCardOption` intent → `cards/` validates → effect events → `sim/` applies → `CardResolvedEvent`.
5. Add the card to docs/GDD.md §16.4 and bump the distribution note count if needed.

Pitfalls: effects executed directly by `ui/cardModal` (forbidden, R3); forgetting the 30-second real-time cap interaction (GDD §16.2); leaving a card un-documented in the GDD.

**Checklist**

- [ ] 3 options, all consequences + costs filled
- [ ] Declarative effects only; validation rejects malformed cards in dev
- [ ] GDD §16.4 entry added
- [ ] One-shot behavior confirmed against GDD TBD #8

### 25.3 Adding a new faction archetype

Files: `data/factions.ts` → docs/GDD.md §12.1 + Appendix B.

1. Add the archetype row: focus, culture, tech bias, war likelihood, nomad-leaning flag, attribute means (for materialization, §12.6).
2. Keep the pool at 10 unless the GDD changes; the draw rule (3 at start) is GDD §12.1.
3. Ensure procedural naming tables cover the archetype (GDD Appendix D).

Pitfalls: archetype-specific branches in `sim/` — behavior differences must come from data (weights), not `if (archetype === ...)` scattered through sim code.

**Checklist**

- [ ] Data row complete; naming table entry
- [ ] No archetype conditionals added to sim code
- [ ] GDD §12.1 and Appendix B updated

### 25.4 Adding a new era

Files: `data/eras.ts` → `core/config.ts` (`SECONDS_PER_YEAR`, `CARD_N_BY_ERA`) → docs/GDD.md §9.

1. Append the era with a **frozen numeric index** (§8.4) — inserting mid-sequence corrupts saves.
2. Define trigger, techs, tools, card tags, journal entry (GDD §9.2).
3. Extend every era-indexed table (`SECONDS_PER_YEAR`, `CARD_N_BY_ERA`, research tiers) in the same commit — a mismatched table length is a runtime OOB read, and `noUncheckedIndexedAccess` will flag the access site.
4. Update docs/GDD.md §9.1 and Appendix E together (they must stay aligned — audit fix D2/D3 history).

Checklist: [ ] frozen index appended (never inserted) [ ] all era tables extended [ ] GDD §9.1 + Appendix E updated [ ] save fixture re-loaded

### 25.5 Adding a new AI state

Files: `sim/ai.ts` → docs/GDD.md §13.2 first, code second.

1. Write the state's entry condition, behavior, exits, and priority position in GDD §13.2 (§11.2 above mirrors it).
2. Append the enum member with a frozen numeric value.
3. Insert the table row at the documented priority; do not reorder existing rows without a GDD change (balance surface).
4. Provide a default branch for unknown states (old save × new build, §11.4).
5. Verify survival behavior: determinism run + a scenario where the new state can starve/fight.

Checklist: [ ] GDD row with priority [ ] frozen enum value [ ] unknown-state default [ ] determinism run green

### 25.6 Adding a new faction (runtime faction, not archetype)

Not authored — emergent. Splintering, revolution, migration, and first contact create factions at runtime (GDD §12.3) via `sim/faction.ts`: allocate a fresh `FactionId`, generate name/color, initialize relations entries for every existing faction (both directions — missing asymmetric entries are a classic relations bug), and append to `faction[]` inside the deferred queue (§10.3).

Checklist: [ ] id allocated from counter (never array length) [ ] relations initialized both ways [ ] added via deferred queue, not mid-iteration [ ] color uniqueness check

### 25.7 Adding a new save field

1. Add the field to the interface in `core/state.ts` and give the factory a default — **new saves must never read `undefined`**.
2. Bump `schemaVersion` in `core/save.ts` if any existing save lacks the field or its shape changed.
3. Write migration `N−1 → N`: pure, total (handles missing/garbage input), appended to the chain (§14.5).
4. Serialize it in `save.ts`; confirm size impact against the 500 KB budget (§20.1).
5. Test: old fixture save → migrate → load clean; new save → load clean.

Checklist: [ ] factory default added [ ] version bumped [ ] migration written + fixture tested [ ] size budget re-checked [ ] docs/GDD.md noted if the field is a documented mechanic

---

## 26. Anti-Patterns (Blacklist)

Each item is a rejection reason in review.

| # | Anti-pattern | Why it is banned |
| --- | --- | --- |
| 1 | `any`, `@ts-ignore`, `as unknown as X` | Defeats the type system that is the only safety net in a zero-dependency codebase (docs/AGENT.md R2) |
| 2 | Importing from a higher layer into a lower one | Breaks headlessness and reverses causality (§6, R1–R6) |
| 3 | Global mutable state outside `GameState` | A second source of truth desyncs save, render, and sim (G3) |
| 4 | DOM manipulation from `sim/` or `render/` | Sim must run without a screen (G1); render draws pixels, not widgets |
| 5 | Game logic in UI event handlers | Rules in handlers bypass fatigue/purity accounting and cannot be tested headlessly (R3) |
| 6 | Direct `localStorage` calls outside `save.ts` | Scatters the schema, cadence, and failure handling (§14) |
| 7 | `setTimeout` / `setInterval` for game logic | Bypasses the fixed timestep, breaks determinism and offline catch-up (§9) |
| 8 | `Math.random()` outside the seeded RNG | Destroys reproducibility (§17) |
| 9 | Hardcoded colors outside `data/` or `render/painter` | Palette shifts by era and colorblind palettes require one source (GDD §23, §27) |
| 10 | Circular imports | Symptom of wrong responsibility; fix the design (R5) |
| 11 | A `utils.ts` grab-bag | Unclear ownership invites layer violations; put code where it belongs |
| 12 | Premature optimization | Profiles first (§20.3); speculative SoA/caching costs clarity |
| 13 | CSS frameworks, CSS-in-JS | Zero-dependency, vanilla-HTML constraint (stack, principle G8) |
| 14 | New runtime dependencies without explicit approval | Rule G2; `dependencies` stays empty |
| 15 | Empty `catch {}` | Swallowed errors become silent data loss (§19.6) |
| 16 | Magic balance numbers in code | Config is the balance surface (R7, §16.3) |
| 17 | Building what is not in the GDD | Design precedes code (G7, docs/AGENT.md R6) |

---

## 27. Open Questions and TBDs

Architecture-owned (not yet in docs/GDD.md §29):

| # | Question | Tradeoff |
| --- | --- | --- |
| A1 | Sim tick length: 100 ms vs ~16.7 ms (§9.2) | Per-step headroom vs. finer time resolution. 100 ms adopted provisionally |
| A2 | Test runner adoption (vitest as devDependency) (§21.3) | Regression safety vs. minimal-tooling principle. Needs approval per G2 |
| A3 | Save serialization: single JSON vs typed arrays for tiles (§14.7 size lever) | Simple vs. compact/fast. Decide when a save first exceeds ~200 KB |
| A4 | GitHub Actions build check on PR (§22.3) | Free safety vs. CI maintenance. Recommended, not required |
| A5 | Path aliases (`@/`) after 50 files (§23) | Cleaner imports vs. tooling churn. Threshold-based, documented when triggered |
| A6 | Background-dish tick cadence (`BACKGROUND_TICK_FRAMES`) under 4 dishes | Responsiveness of background worlds vs. frame budget; tuned against the 30 FPS Z0–Z1 target |

Design-owned, referenced here because architecture must accommodate them (full list: docs/GDD.md §29):

- Offline fidelity aggregate vs. detail (#3) — §14.4 recommends aggregate.
- Collapse/materialization determinism (#4) — §12.6 recommends hashed seeds.
- War/peace thresholds (#5) — config placeholder is TBD (§16.2).
- Seconds/year as fixed override or era multiplier in difficulty modes (#14) — §16.4 supports both; design decides.
- Card repeat/discard policy (#8, #9) — `repeatable` flag exists in the model (§8.2), policy open.
- 1500-creature cap vs. large faction populations (#21) — §12.6 materialization must respect `MAX_ENTITIES_Z3`.

---

## 28. Appendices

### Appendix A — Glossary

| Term | Meaning |
| --- | --- |
| **Dish** | One self-contained world (a Petri dish); the campaign unit of progress |
| **Sim step / tick** | One fixed 100 ms advance of the simulation |
| **AI tick** | Every 4 sim steps; when an entity re-evaluates its state |
| **Detail vs aggregate** | Individual-creature simulation vs. faction-statistics simulation |
| **Materialize / collapse** | Transition aggregate → detail / detail → aggregate |
| **Intent** | A UI-emitted request for action, handled outside `ui/` |
| **Dirty flag** | Mark that a panel/region needs re-render before next paint |
| **Branded type** | A nominal type over a primitive, preventing accidental mixed use of ids |
| **AoS / SoA** | Array of structs vs. struct of arrays — entity storage layouts |
| **RP** | Research Points; the player's only currency |
| **Legacy** | Meta-currency earned between runs |

### Appendix B — Diagram sources

All Mermaid diagrams in this file are maintained here (no external images): §4 system overview, §6 layer dependencies, §7.1–7.5 data flows, and any future diagrams are added inline in their owning section.

### Appendix C — References

| Document | Role |
| --- | --- |
| docs/GDD.md | Design source of truth (v0.1.3) |
| docs/ROADMAP.md | Phases 0–9, definitions of done (v0.1.1) |
| docs/CONTRIBUTING.md | Workflow, commits, PR definition of done (v0.1.1) |
| docs/AGENT.md | Agent conduct rules R0–R12 (v0.1.2) |
| docs/OPEN_QUESTIONS.md | Open questions with status lines |
| MDN: Canvas API, localStorage | Platform references |
| Vite docs (static base path) | `base: './'` rationale for embedded builds |

---

## Changelog

| Version | Date | Summary |
| --- | --- | --- |
| 0.1.1 | 2026-10-03 | Audit fixes: meta/ moved to L2 so ui/ can import it downward; AIState fixed as SCREAMING_SNAKE string union; entity history save policy documented as TBD; Mermaid diagrams clarified; quick-reference paragraph added. |
| 0.1.0 | 2026-10-03 | First version. |

**Version 0.1.0 — 2026-10-03**

**Defined:** all 28 sections — purpose, principles, system overview, module map with justification, L0–L7 layer rules R1–R7 with Mermaid diagrams, five data-flow diagrams, core data model with branded IDs and frozen enums, fixed-timestep game loop (100 ms) with speed/tab-out handling, sim tick order with deferred queues and spatial hashing, priority AI state machine with cost budget, rendering (camera, LOD, draw order, terrain cache, materialize/collapse), UI (dirty flags, intents, ring buffers), persistence (schema, cadence, offline, migration, failure modes), typed event system, config contract with initial values, seeded RNG (mulberry32) and randomness policy, multi-dish aggregate/detail architecture, error handling and logging, performance budgets and profiling plan, testing strategy, build/deploy including itch.io procedure, coding conventions (400/600 file limits, Spanish comments), seven step-by-step recipes with checklists, 17-item anti-pattern blacklist, open questions, appendices.

**Still open:** A1–A6 (this document's TBDs) plus the design-owned GDD TBDs it references — each listed in §27 with its tradeoff.

# Microcosm — Game Design Document

---

## 1. Cover / Metadata

| Field | Value |
| --- | --- |
| **Title** | Microcosm |
| **Working tagline** | Every universe starts in a dish. |
| **Genre** | God-game / emergent simulation with a roguelite campaign structure and idle-friendly pacing |
| **Platform** | Browser (HTML5), published on itch.io as an embedded game |
| **Document version** | 0.1.5 |
| **Document date** | 2026-12-07 |
| **Author** | The Microcosm team (lead: the author) |
| **Status** | First canonical draft. Sections marked "TBD — open question" remain unresolved. |
| **Audience for this document** | The author, human contributors, and AI agents who will touch the codebase. Read this before writing any code. |

**Changelog (document):**

| Version | Date | Summary |
| --- | --- | --- |
| 0.1.5 | 2026-12-07 | §16 rewritten: 3-card draw, 60 s choice, invisible 0–15 min event delay, 15-min cadence, 30-card one-shot deck (10 positive / 20 negative), world events instead of per-card options. |
| 0.1.4 | 2026-10-03 | TBD added for anonymous creature history save policy. |
| 0.1.3 | 2026-10-03 | Third audit pass: changelog order fixed, Medieval/Renaissance tech columns aligned with triggers. |
| 0.1.2 | 2026-10-03 | Second audit pass: Medieval/Renaissance era dates corrected, trigger summaries aligned with era table, card distribution note version fixed, OPEN_QUESTIONS language rule clarified. |
| 0.1.1 | 2026-10-03 | Audit fixes: time dilation math, card frequency model, Medieval era added to time table, food regen formula corrected, positive card count fixed, win/loss Legacy reconciled, purity bonus reframed as general mechanic, obsolete TBD removed. |
| 0.1.0 | 2026-10-03 | First complete draft. All 30 required sections written. 32 cards defined. 4 canonical builds defined. Time system, era table, and difficulty modes fixed. Open questions collected in section 29. |

---

## 2. Table of Contents

1. Cover / Metadata
2. Table of Contents
3. Executive Summary
4. Design Pillars
5. Player Role and Narrative Frame
6. Core Loop (Idle + Active)
7. Campaign Structure (Dishes)
8. Time System and Pacing
9. Eras
10. World / Dish (Grid, Terrain, Generation, Editable Layer)
11. Zoom and Level of Detail (LOD)
12. Factions (Archetypes, Relations, Nomads, Wars)
13. Creatures (Attributes, AI States, Lifecycle)
14. Settlements and Civilization Growth
15. Economy (Food, Gold, Materials, RP)
16. Cards of Decision (32 examples)
17. Builds and Player Styles
18. Tools and Intervention Mechanics
19. Research Tree (Player)
20. Meta-Progression and Legacy
21. Difficulty Modes
22. UI / UX
23. Art and Audio Plan (including Sprite Spec)
24. Technical Constraints
25. Balance Levers (Configurable Parameters)
26. Achievements
27. Accessibility
28. Post-Launch Roadmap (Dishes 2–6)
29. Open Questions / TBD
30. Appendices
31. Changelog

---

## 3. Executive Summary

Microcosm is a browser-based god-game in which the player takes the role of **the Scientist**, a named character who grows entire civilizations inside Petri dishes. The game runs as an emergent simulation: creatures follow classic state-machine AI rules, factions form, wage war, build settlements, and advance through ten technological eras — all without scripted events. Complex narrative (migrations, cults, collapses, golden ages) emerges from simple, deterministic rules plus seeded randomness.

The player is never required to act. The simulation progresses whether the player watches or not, and **offline progress** ensures a returning player finds years of history waiting. When the player *does* act, every action matters: tools terraform the world, research unlocks capabilities, and **Cards of Decision** present dilemmas whose consequences unfold over centuries. The player's accumulated style of intervention constitutes a "build," and different builds lead to materially different outcomes.

The campaign is structured as **six Dishes**, played sequentially but running independently. The MVP (Phases 0–8) delivers only **Dish 1: Earth** — playable from a single cell to lunar colonization — with the remaining five dishes documented for coherence but built post-launch. Each run is self-contained; winning or losing awards **Legacy**, the meta-currency used to purchase permanent upgrades, ranks, and new content.

The tone is contemplative and cinematic — closer to a nature documentary or *Outer Wilds* than to a cozy farm sim. The Scientist's first-person journal entries punctuate era transitions and catastrophic events, and the game ultimately reveals that the Scientist, too, is inside a dish.

**Design constraints (non-negotiable):** Vite + TypeScript + vanilla Canvas 2D, zero runtime dependencies, save via localStorage, static build for itch.io. No LLMs or neural networks — all "AI" is classic state-machine simulation.

---

## 4. Design Pillars

These five pillars are non-negotiable. Every design decision must be traceable to at least one.

| # | Pillar | What it means in practice |
| --- | --- | --- |
| **P1** | Emergent simulation, not scripted | Creatures use priority-based state-machine AI (the technique that existed decades before generative AI). Wars, cults, migrations, and collapses arise from simple rules interacting over time. No LLMs, no neural networks, no "AI" branding. |
| **P2** | Idle-friendly campaign | The world progresses whether the player is watching or not. Offline progress matters. The player returns to a dish and sees years have passed, factions have risen and fallen, and the ecosystem has shifted. |
| **P3** | Meaningful authorship | The player is not a passive observer. Every tool, every card choice, every RP investment shapes the world. The player's "build" is their style of intervention, and it leads to materially different endings and victories. |
| **P4** | Cinematic cosmic tone | Contemplative, slightly melancholic, awe-driven. Closer to *Outer Wilds* or a nature documentary than to a cozy farm sim or a grimdark strategy game. The Scientist's voice (journal entries, card text, era transitions) carries this tone. |
| **P5** | Replayability by design | Randomness at the seed level (worldgen, faction pool, card draws) plus player-side strategic variation makes every run meaningfully different. The goal: "I want to try a different approach next time." |

---

## 5. Player Role and Narrative Frame

### 5.1 The Scientist

The player **is the Scientist** — a named character. The player enters a name at the start of each campaign. The game addresses the player in second person and via first-person journal entries that punctuate key moments: era transitions, catastrophic events, and the final reveal.

There are no other named characters in the traditional sense. The "characters" of the story are the **factions** and, occasionally, **individual creatures** whose micro-histories the game surfaces (see section 13).

### 5.2 The Voice

The Scientist's voice is contemplative, observational, and morally ambiguous. Flavor examples to guide all writing:

> "Year 1 of Dish 3. Today I have chosen to do nothing. To observe. To let them write their own history."

> "Year 1,247. The plague has taken a third of them. I could stop it. I will not. Not yet."

The voice appears in: journal entries, card body text, era-transition text, tool flavor text, and the offline progress report. It never breaks into comedy or snark; the closest it comes to humor is dry, self-aware observation.

### 5.3 The Reveal

**TBD — open question:** The exact framing of the final reveal (that the Scientist is also inside a dish) is intentionally under-specified. Tradeoff: a specific reveal could be spoiled by pre-release documentation; deferring it preserves surprise but risks inconsistency across Dishes 2–6. Milestone: fixed before Dish 6 design begins.

---

## 6. Core Loop (Idle + Active)

The game has two intertwined loops: a passive (idle) loop that always runs, and an active loop the player enters at will.

### 6.1 Passive Loop (always running)

```
Simulation ticks (creatures act, factions evolve, food regenerates)
  → Factions advance technologies, form settlements, change relations
  → Era triggers are evaluated
  → RP accumulates from living creatures (more life = more RP)
  → Cards are drawn on a timer (if any are due)
  → The world state persists to localStorage (every 15s)
```

### 6.2 Active Loop (player-initiated)

```
Observe the world (zoom, pan, read dossiers)
  → Decide to intervene: pick a tool or resolve a card
  → Spend RP (the only currency for tools)
  → The simulation responds (terrain changes, wars sparked, species seeded)
  → RP regenerates from the changed world
  → Re-observe and repeat
```

### 6.3 Session Shape

| Session type | Player does | Duration |
| --- | --- | --- |
| **Drop-in check** | Glance at topbar, read log, maybe resolve one card | 1–3 min |
| **Active play** | Terraform, research, resolve cards, watch consequences | 15–45 min |
| **Idle stretch** | Close the tab; offline progress accrues (see 8.4) | Hours to days |
| **Deep run** | Full Dish 1 completion | 4–6 real hours across sessions |

The design goal is that **every session type is rewarding**. A player who only ever drops in still sees the story advance; a player who actively intervenes sees their authorship reflected in the world's trajectory.

---

## 7. Campaign Structure (Dishes)

### 7.1 Overview

The campaign is **6 Dishes**, played sequentially, but each Dish is self-contained and runs independently once unlocked. The player can have multiple Dishes active at once.

### 7.2 The Dishes

| # | Working title | Premise | Unlock condition |
| --- | --- | --- | --- |
| 1 | **EARTH** | The classic cradle. Temperate, familiar. | Available from the start |
| 2 | **MOON** | Low gravity, no atmosphere, scarce resources. | Win Dish 1 |
| 3 | **MARS** | Dying planet, terraforming pressure. | Win Dish 2 |
| 4 | **EUROPA** | Subsurface ocean, exotic life. | Win Dish 3 |
| 5 | **TITAN** | Methane chemistry, extreme cold. | Win Dish 4 |
| 6 | **MILKY WAY** | The final reveal. The Scientist's own lab. | Win Dish 5 |

### 7.3 MVP Scope

**Phases 0 through 8 of the roadmap deliver ONLY Dish 1 (Earth) fully playable**, from single cell to lunar colonization. Dishes 2–6 are documented here for design coherence but are **not built until after the initial release**. This is a hard scope boundary — see `docs/ROADMAP.md`.

### 7.4 Run Definition

A **run** is one Dish played from start to resolution (win or loss). A run is self-contained. Winning a run awards Legacy (the meta currency) and returns the player to the Dish selection screen. Losing may award a partial Legacy — see section 7.5 for the open question and the provisional decision.

### 7.5 Dish 1 Win / Loss

| Condition | Definition |
| --- | --- |
| **Victory** | At least one faction reaches the **Space Era** and successfully launches a lunar colony. This is the "win" that unlocks Dish 2. |
| **Defeat** | All factions extinct simultaneously, OR the dish becomes permanently uninhabitable (e.g., runaway greenhouse effect, total ocean acidification, complete sterility). |

**TBD — open question:** Whether a Dish can be "lost" gracefully (i.e., the player can keep observing an extinct or dead world before retiring the run) or whether loss is immediate.

**Provisional decision (revisable):** when the defeat condition fires, the run is marked closed for Legacy purposes immediately, but the player may continue observing the dead world as a sandbox until they choose to start a new run. Partial Legacy is awarded based on the era reached at the moment of defeat (Era 3 or higher awards a meaningful amount — see section 20.1).

---

## 8. Time System and Pacing

### 8.1 Simulation Years

Time is measured in **SIMULATION YEARS**, not real seconds. The conversion rate scales by era.

### 8.2 Base Conversion Rates

| Era | Real seconds per simulation year |
| --- | --- |
| Prehistory | 2 s |
| Neolithic | 3 s |
| Antiquity | 5 s |
| Classical | 8 s |
| Medieval | 8 s |
| Renaissance | 10 s |
| Industrial | 12 s |
| Modern | 12 s |
| Atomic | 12 s |
| Space | 15 s |

Note: era boundaries are defined by the trigger conditions in section 9, not by calendar dates. This table only defines the pacing rate (real seconds per simulation year) used while an era is active. Medieval and Classical share the same rate because the transition between them is fluid.

**Full run to year 2026** at these rates: roughly **4–6 real hours**, spread across multiple sessions thanks to offline progress.

### 8.3 Time Dilation

During declared wars, mass-extinction events, and the final 20 years before a faction reaches space, the **seconds-per-year value temporarily doubles** (equivalently, the simulation rate halves). This makes each simulation year take twice as long in real time, heightening the drama of the moment. The player can still pause at any time.

### 8.4 Speed Controls

The player can **pause (0x)**, run **1x**, **3x**, or **10x**. Speed only multiplies the base rate above; it does not skip content. The simulation always evaluates the same rules — higher speed simply advances more simulation years per real second.

### 8.5 Offline Progress

While the game is closed, simulation time continues up to a cap. On return, the player receives an **offline progress report** ("While you were away...") summarizing key events: era changes, faction extinctions, wars started and ended, settlements founded, cards that became due (held for the player rather than auto-resolved).

| Parameter | Default | Notes |
| --- | --- | --- |
| Offline cap (base) | 24 real hours | Extendable via Legacy (section 20) |
| Offline simulation rate | 1x base rate | No speed multiplier applied offline |
| Cards during offline | Held, not auto-resolved | Presented in a queue on return |

**TBD — open question:** Whether offline progress uses a simplified (aggregate) simulation for performance or the full detail simulation. Tradeoff: aggregate is cheap but may diverge from online behavior; full detail is consistent but could be slow for a 24-hour gap with thousands of creatures.

---

## 9. Eras

There are **ten eras**. Each era has: a trigger condition (what must happen in the simulation), technologies unlocked for factions, cards added to the deck, tools unlocked for the player, and a journal entry from the Scientist.

An era advances when **at least one faction meets its trigger**. The player can accelerate the trigger by spending RP or by intervening with tools.

### 9.1 Era Table

| # | Era | Trigger (at least one faction must) | Key faction techs unlocked | Player tools unlocked | Card deck additions |
| --- | --- | --- | --- | --- | --- |
| 1 | **Prehistory** | Form a stable faction; control fire; develop proto-language | Fire, language, stone tools | Seed Life, basic Terraform | Natural disaster cards, first-contact cards |
| 2 | **Neolithic** | Establish agriculture; found 3+ permanent settlements; make pottery | Agriculture, pottery, permanent housing | Irrigation, Fertile Soil paint | Harvest cards, settlement cards |
| 3 | **Antiquity** | Invent writing; build the wheel; go sailing | Writing, wheel, metallurgy, sailing | Place Resource Deposit, Inspire Individual | Trade cards, diplomacy cards |
| 4 | **Classical** | Develop philosophy; build engineering works; field formal armies | Philosophy, formal armies, aqueducts | Provoke War, Stop War | Siege cards, political cards |
| 5 | **Medieval** | Widespread heavy plow use; three-field crop rotation; invent gunpowder; build mechanical clocks | Plow, gunpowder, mechanical clocks | Cure Plague, Mass Textile | Heresy cards, famine cards |
| 6 | **Renaissance** | Invent the printing press; produce a scientific revolution; develop the compass; do systematic cartography | Printing press, science method, compass, cartography | Inspire Scientist, Map Region | Discovery cards, patronage cards |
| 7 | **Industrial** | Harness steam power; build railroads; run factories | Steam, railroads, factories (introduces pollution) | Place Industrial Zone, Control Climate | Labor cards, pollution cards |
| 8 | **Modern** | Electrify; achieve powered flight; broadcast radio | Electricity, aviation, radio | Broadcast Idea, Mass Vaccinate | Media cards, election cards |
| 9 | **Atomic** | Split the atom; build a stored-program computer | Nuclear, computing (introduces existential risk) | Nuclear Test, Suppress Research | Fallout cards, deterrence cards |
| 10 | **Space** | Launch a rocket; place a satellite; found a lunar colony | Rockets, satellites, lunar colonization | Launch Colony Ship | Final-approach cards |

### 9.2 Era Flavor (Scientist's journal, era transitions)

| Era transition | Journal entry (example) |
| --- | --- |
| → Neolithic | "They have learned to wait. To plant and return. I had not taught them patience; they invented it." |
| → Industrial | "The sky over the eastern quarter has turned the color of old brass. They do not seem to mind. I do." |
| → Space | "Tonight one of them looked up and refused to accept the sky as a ceiling. I recognize that refusal." |

### 9.3 Era Advancement Rules

- An era advances when **at least one** faction meets its trigger. The trigger is evaluated each simulation tick.
- All factions gain access to the era's technologies when the era advances (technologies are era-gated globally, but a faction's independent **technology level** determines how quickly it actually adopts them — see section 12).
- The player can spend RP to **accelerate** a specific era trigger (e.g., fund an irrigation project to push a faction toward agriculture). Acceleration is a tool effect, not an automatic shortcut.

---

## 10. World / Dish (Grid, Terrain, Generation, Editable Layer)

### 10.1 Grid

| Property | Value |
| --- | --- |
| Grid size | Procedural, **500×500 to 1000×1000 tiles** depending on the Dish |
| Render tile size | **8 logical pixels** (scaled by camera; see section 11) |
| Conceptual scope | The whole dish is the "known world" for its inhabitants |

**MVP note (resolved):** the Phase 0 prototype and the Phase 0–8 build use a **100×100** grid for performance and scope. The 500–1000 target is the post-MVP ambition, tracked in docs/ROADMAP.md. This is a phased-scaling decision, not an open question.

### 10.2 Terrain Types (minimum set)

| Terrain | Food | Notes |
| --- | --- | --- |
| Ocean | 0 | Impassable to land creatures; enables fishing later |
| Coast | Low | Transition band; settlement-friendly |
| Plain | Medium | Primary agricultural land |
| Forest | Medium-high | Hunting + timber |
| Jungle | High | High food, disease risk |
| Desert | None | Resource deposits (oil, minerals) hidden here |
| Mountain | None | Minerals, defensible |
| Tundra | Low | Harsh; nomad-friendly |
| Snow | None | Impassable or very slow |
| Volcano | None | Disaster source; rich soil after eruption |
| Swamp | Low | Disease, herbs |
| River | N/A (feature) | Fresh water, transport, flood risk |
| Lake | Low | Fresh water, fish |
| Fertile Soil | Very high | Result of good management or player intervention |
| Wasteland | None | Result of pollution, fire, or over-exploitation |

### 10.3 Tile Attributes

Each tile has:

| Attribute | Range | Purpose |
| --- | --- | --- |
| `type` | Terrain enum (above) | Base classification |
| `food` | 0–100 | Consumed by creatures; regenerates over time |
| `mineral wealth` | 0–100 | Drives faction resource extraction |
| `moisture` | 0–100 | Affects biome drift, fire spread, agriculture |
| `elevation` | 0–100 | Drains to water; affects movement, rivers |

### 10.4 Generation

- **Multi-octave value noise (fbm)**, seeded (the seed is stored with the save and shown to the player).
- **Faction starting positions** are chosen to guarantee **at least 3 distinct habitable regions with separated biomes**. This prevents an unwinnable or boring world where all factions start adjacent.

### 10.5 Two World Modes

| Mode | Description |
| --- | --- |
| **PROCEDURAL** | Generated at run start, free to explore. The default state. |
| **EDITABLE** | The same world, but the player can modify it at RP cost. Painting terrain, creating rivers, placing resources, adding life — all cost RP. |

Both modes **coexist in the same run**. "Procedural" is the default state; "Editable" is a layer the player can activate at any time. There is no separate "edit mode" toggle that pauses the simulation — editing happens live and consumes RP.

---

## 11. Zoom and Level of Detail (LOD)

The camera has **6 zoom levels**. Level of detail (LOD) governs both rendering and simulation fidelity.

### 11.1 Zoom Levels

| Level | Name | What the player sees | Simulation mode |
| --- | --- | --- | --- |
| **Z0** | Cosmological | The whole dish as a single organism. Factions appear as slow-moving colored masses. | **AGGREGATE** (factions as statistics) |
| **Z1** | Continental | Biomes visible as regions. Groups of creatures render as moving clusters. | **AGGREGATE** |
| **Z2** | Regional | Settlements visible; individual creatures render as 1–2 pixel dots. | **DETAIL** (individual creatures) |
| **Z3** | Settlement | Individual creatures render as 4×4 rectangles (MVP) or sprites (later). | DETAIL |
| **Z4** | Close | Creatures larger, HP bars visible, individual behavior legible. | DETAIL |
| **Z5** | Inspection | Single creature selected; its history and state displayed in a side panel. | DETAIL |

### 11.2 Performance Strategy

The number of **actively simulated creatures scales with zoom**:

- At **Z0–Z1**, the simulation runs in **AGGREGATE mode** — factions are represented as statistics (population, tech level, territory, relations) rather than as individual creatures.
- At **Z2–Z5**, the simulation runs in **DETAIL mode** — individual creatures are simulated.

The transition is **transparent**: when zooming in, the sim **materializes** individual creatures based on aggregate state; when zooming out, it **collapses** them. The player should never perceive the transition as a discontinuity in the world's history.

**TBD — open question:** Exact collapse/materialization rules (how aggregate statistics map to individual creature attributes, and whether the mapping is deterministic so that zooming in and out twice yields the same individuals). Tradeoff: deterministic mapping is fair but computationally constrained; stochastic mapping is cheap but could "resurrect" different individuals.

---

## 12. Factions

### 12.1 Archetype Pool

Pool of **10 archetypes**. At run start, **3 are drawn at random** and given starting positions. The other 7 may emerge later via splintering, revolution, migration, or first contact.

| # | Archetype | Primary focus | Culture | Tech bias | War likelihood |
| --- | --- | --- | --- | --- | --- |
| 1 | **The Scholars** | Knowledge, research, science | Contemplative, library-centric | High (knowledge techs) | Low (defensive) |
| 2 | **The Warriors** | Strength, honor, expansion | Martial, clan-based | Medium (military techs) | **High** (offensive) |
| 3 | **The Peaceful** | Cooperation, agriculture, art | Communal, agrarian | Medium (quality-of-life techs) | Very low (pacifist) |
| 4 | **The Wanderers** | Nomadic, trade, survival | Mobile, caravan-based | Medium (logistics techs) | Low (flee or trade) |
| 5 | **The Honest** | Politics, law, diplomacy | Civic, court-based | Medium (governance techs) | Low (diplomatic) |
| 6 | **The Selfless** | Sacrifice, service, religion | Devotional, hierarchical | Low-Medium (religious techs) | Low (martyrdom over war) |
| 7 | **The Industrialists** | Production, pollution, wealth | Mercantile, factory-based | High (production techs) | Medium (resource wars) |
| 8 | **The Mystics** | Spirituality, ritual, prophecy | Ritualistic, oral | Low (mystical techs) | Medium (crusades) |
| 9 | **The Scientists** | Experimentation, sometimes cruel | Empirical, amoral | **Very high** (all techs) | Medium (proxies) |
| 10 | **The Harvesters** | Adaptation, symbiosis with ecosystem | Symbiotic, ecological | Medium (biotech) | Low (territorial) |

### 12.2 Faction Record Shape

Illustrative data structure (design-level, not implementation):

```
Faction {
  id            : number
  name          : string          // procedural, from prefix/suffix tables
  color         : hsl(...)        // unique per faction
  archetype     : FactionArchetype
  techLevel     : number          // independent of the player's era tracker
  resources     : { food, gold, materials, knowledge }
  relations     : Map<FactionId, number>   // -100 .. +100, one entry per other faction
  memory        : { warsWon, catastrophesSurvived, notableLeaders[] }
  government    : GovernmentType   // tribe | city-state | kingdom | empire | ...
  isNomad       : boolean
  extinct       : boolean
}
```

### 12.3 Attributes and Relations

Each faction has:

- **Name** — procedurally generated from prefix/suffix tables (see Appendix D).
- **Color** — HSL-derived, unique per faction (used for creatures, settlements, map masses).
- **Culture** — its archetype.
- **Technology level** — independent from the player's era tracker. A faction may lag or lead the global era.
- **Resources** — food, gold, materials, knowledge.
- **Relations map** — one entry per other faction, **−100 to +100**.
- **Historical memory** — wars won, catastrophes survived, notable leaders (named creatures).
- **Government type** — tribe, city-state, kingdom, empire, etc.

**Relations change based on:** shared borders, trade, religion, archetype compatibility ("race"), resource competition, and player-driven events.

**Factions can:** expand, contract, split, merge, go extinct, be assimilated, migrate, colonize.

### 12.4 Nomads

**Nomads** are a special faction mode: no fixed settlement, mobile caravans, spread tech between distant factions, and may eventually settle. The Wanderers archetype is nomad-leaning but any faction can enter a nomadic mode after a catastrophic loss of settled territory.

### 12.5 Wars

Wars are **declared** (a relations event), not scripted. A war is triggered when relations fall below a threshold and one faction's aggression/opportunity assessment favors it. During a declared war:

- Time dilation halves the time rate (section 8.3).
- Creature `FIGHT` behavior increases along contested borders.
- Settlements can be captured or destroyed.
- Relations continue to evolve; peace is a separate relations event.

**TBD — open question:** Exact numeric thresholds for war declaration and peace. Tradeoff: hardcoded thresholds are predictable and debuggable; emergent thresholds (derived from archetype + resources + memory) are richer but harder to balance.

---

## 13. Creatures

### 13.1 Individual Attributes

Each creature is an individual with:

| Attribute | Description |
| --- | --- |
| `HP` | Hit points; creature dies at 0 |
| `hunger` | 0–100; rises over time, falls when eating |
| `age` | Simulation years since birth; lifespan varies |
| `sex` | For reproduction logic |
| `strength` | Affects combat damage and carry capacity |
| `intelligence` | Affects learning speed and tech contribution |
| `sociability` | Affects group formation and settlement affinity |
| `aggression` | Affects fight/flee threshold |
| `role` | **Emergent, not assigned**: hunter, gatherer, farmer, soldier, scientist, leader, priest, nomad, merchant |
| `emotion` | Lightweight: content, hungry, afraid, angry |
| `faction` | Faction membership |
| `history` | Personal log: birth, key events, death |

### 13.2 AI States

AI is a **priority-based state machine**. States, with transition rules:

| State | Entered when | Behavior | Exits to |
| --- | --- | --- | --- |
| `WANDER` | Default / idle; no urgent need | Pick a nearby walkable target, move toward it | Any higher-priority state |
| `SEEK_FOOD` | `hunger > 55` | Scan a short radius for the tile with the most food; path to it; eat | `WANDER` when satiated |
| `SEEK_SHELTER` | Hostile weather, night, or threat nearby and shelter exists | Move to nearest settlement/structure | `WANDER` when safe |
| `FLEE` | Threat detected within escape radius and relations/hostility justify it | Move directly away from the threat | `WANDER` when threat out of range |
| `FIGHT` | Enemy within combat radius and relations hostile (or aggression high) | Path to target; deal damage when in range; degrade relations | `FLEE` if outmatched; `WANDER` if target dead |
| `MATE` | `hunger < 30`, `HP > 70%`, faction food > threshold, random roll | Spawn a child near self if walkable | `WANDER` |
| `BUILD` | In a settlement, role is builder/leader, resources available | Contribute to settlement growth | `WANDER` |
| `TRADE` | Near another faction's settlement or a caravan, relations not hostile | Exchange resources; improve relations | `WANDER` |
| `LEARN` | Near a teacher/elder or a knowledge resource; intelligence relevant | Gain knowledge, contribute to faction `knowledge` | `WANDER` |
| `WORSHIP` | In a religious faction's settlement; ritual resource present | Contribute to faction `knowledge`/morale | `WANDER` |
| `RULE` | Creature is a leader (emergent: highest-sociability adult in a settlement) | Direct settlement priorities; may trigger faction-level decisions | `WANDER` |
| `EXPLORE` | Territory not yet mapped; low immediate threat | Move toward unexplored tiles; reveal map | `WANDER` when explored or threatened |

**Priority order (descending):** `FIGHT` > `FLEE` > `SEEK_SHELTER` > `SEEK_FOOD` > `MATE` > `RULE` > `BUILD` > `TRADE` > `LEARN` > `WORSHIP` > `EXPLORE` > `WANDER`.

The creature re-evaluates its state on an **AI tick** (MVP: every 0.4 seconds of simulation time). Between ticks, it continues its current movement target.

### 13.3 Lifecycle

Creatures **age**, **reproduce**, **learn from elders**, and **die**. Deaths are recorded in faction memory. **Exceptional individuals** (founders, conquerors, prophets, scientists) are **remembered by name** and referenced in later narrative events (e.g., a card may mention "the founder Aelric" or "Prophet Senna's schism").

Anonymous creature histories may be pruned on save to respect the save-size budget — see GDD §29 (TBD #22).

**TBD — open question:** Whether creature names are generated per-faction from culturally-themed name tables (richer narrative) or numerically (cheaper). Tradeoff: names make individuals memorable but require table authoring for 10 archetypes × 6 dishes.

---

## 14. Settlements and Civilization Growth

### 14.1 Emergence Rule (MVP)

A settlement emerges when **4+ creatures from the same faction cluster** within a settlement radius (MVP: radius 5 tiles, checked on a probabilistic tick). The settlement forms at the cluster's centroid.

| Parameter | MVP value | Notes |
| --- | --- | --- |
| `SETTLEMENT_MIN_POP` | 4 | Reducible by the Social research passive (down to 2) |
| `SETTLEMENT_RADIUS` | 5 tiles | Clustering cell size |
| Check frequency | ~0.6 probability per tick | Prevents forming settlements every frame |

### 14.2 Growth and Tiers

Settlements grow as population accumulates. Tier progression (target design):

| Tier | Population (indicative) | Render (MVP) | Render (later) |
| --- | --- | --- | --- |
| Hut | 4–10 | Small square | Hut sprite |
| Village | 11–30 | Medium square | Village sprite |
| Town | 31–80 | Large square | Town sprite |
| City | 81–200 | Multi-square cluster | City sprite |
| Metropolis | 200+ | Large cluster | Metropolis sprite |

Settlements **die** when population falls to 0 (extinction, evacuation, disaster). Faction `pop` is recalculated each tick; a faction with `pop = 0` becomes `extinct`.

**TBD — open question:** Whether tier thresholds are global or scale with map size. Tradeoff: global thresholds are simple and consistent; scaled thresholds avoid tiny maps producing 5 "metropolises" on a 100×100 grid.

---

## 15. Economy (Food, Gold, Materials, RP)

### 15.1 Resources

| Resource | Produced by | Consumed by | Purpose |
| --- | --- | --- | --- |
| **Food** | Tiles (regenerating), farming, hunting | Creatures (hunger), reproduction, faction upkeep | Keeps the simulation alive |
| **Gold** | Trade, taxation, deposits | Military, diplomacy, luxury | Faction-level strategic spending |
| **Materials** | Mines, forest, industry | Building, expansion, production | Settlement and infrastructure growth |
| **Knowledge** | LEARN/WORSHIP/teaching, scholars | Tech adoption, era progress | Faction tech advancement |
| **RP (Research Points)** | **Living creatures** (the player's currency) | **Player tools and research** | The entire player-action economy |

### 15.2 The RP Loop

The **RP economy** closes the core loop:

```
run the sim → generate RP → spend RP → alter sim → run the sim
```

- RP is generated by **living creatures** in the simulation. **More life = more RP.**
- Tools **consume** RP.
- Research nodes **consume** RP.

This creates the central tension: the player needs a thriving, populous world to afford powerful tools, but powerful tools (especially catastrophes) can destroy the very population that generates RP.

| Parameter | MVP value | Notes |
| --- | --- | --- |
| RP per creature per second | 0.02 | Multiplied by any TECH research passive (×1.5) |
| Starting RP | 50 | Extendable via Legacy |

### 15.3 Food Regeneration

Tiles regenerate food up to a per-terrain maximum. The MVP formula regenerates food proportional to a base rate plus a small term proportional to current food (a mild logistic growth):

```
maxFood   = terrainFood * 60
regen     = FOOD_REGEN_BASE * dt
food      = min(maxFood, food + regen * (1 + food * 0.05))
```

Rain and player tools can instantly add food (e.g., +5 per tile within radius). Over-harvesting or fire drives food to 0 (Wasteland risk).

---

## 16. Cards of Decision

Cards are the primary **non-idle** interaction. They are the plate's authored
narrative moments, but the player does not author them: **the dealer imposes
three cards and the player keeps the one that hurts least.** Every card is a
world event — terrain, food, creatures, factions or settlements change — not a
faction-point bonus. This section is the source of truth for the mechanic and
was rewritten in document version 0.1.5 (implementation: P065).

### 16.1 Card structure

| Field | Description |
| --- | --- |
| **id** | Stable identifier (`p01`–`p10`, `n01`–`n20`). Contract: never renamed. |
| **title** | Short flavour title. |
| **body** | One or two sentences in the Scientist's voice (GDD §5.2). |
| **polarity** | `positive` (the world improves) or `negative` (the world is damaged). |
| **effect** | One concrete `WorldEffect` (or a `composite` of them) resolved on the world. |

A card has **no options**. The old 3-options-per-card model (immediate /
long-term / cost) is retired; the choice is between cards, not inside them.

### 16.2 The draw

| Rule | Value |
| --- | --- |
| Draw size | **3 cards**, offered side by side. |
| Cadence | Every **15 real minutes**, counted from the moment of the previous choice. |
| Draw button | **None.** The dealer draws; the player cannot ask for cards. |
| First draw | Immediately at the start of a run (t = 0). |
| Offline | The clock does not advance while the game is closed; the draw resumes on return. |

### 16.3 The choice

| Rule | Value |
| --- | --- |
| Window | **60 real seconds** to read the three cards and keep one. |
| Indicator | A draining bar, not a numeric clock. |
| Timeout | One card is **auto-picked at random**, with a flash, a 200 ms shake and an **AUTO** badge on the chosen card. |
| Single-card draw | When only one card is left in the deck, it is a confirmation, not a choice: the card shows its event and a single «Entendido» button. |

### 16.4 The invisible consequence

| Rule | Value |
| --- | --- |
| Delay | The chosen card is assigned a uniform random delay in **[0, 15] minutes** of real time. |
| Visibility | The countdown is **never shown**. The player learns of the event when it fires. |
| Firing | At its fire time the card's `WorldEffect` is applied to the plate and summarised in the event log. |
| Overlap | The 15-minute cadence restarts at the moment of choice, so a second draw can arrive before the first event has fired. **Multiple pending events are allowed.** |

### 16.5 Deck management

- **30 cards**, shuffled once per run with the world seed.
- A card that is kept is **removed from the deck for the rest of the run** (one-shot). The two cards it was offered with stay in.
- The deck is **never reshuffled**. When it is exhausted, the dealer stops drawing; there is no artificial refill.
- Composition: **10 positive / 20 negative**, so the recurring question is not "which reward?" but "which damage can I afford?".
- The shuffled remainder, the pending events and the next draw time are **persisted with the run** and survive a reload.

### 16.6 Paused state

The pause overlay is a full-screen pause glyph with one contemplative line in
the Scientist's voice. While paused **everything stops together**: the
simulation, the 15-minute draw cadence, the 60 s choice window and every
invisible event timer. Nothing is consumed, nothing drifts, nothing fires late.

### 16.7 The 30 cards

Terrain effects use the seven terrain types the engine actually has; the
document's older vocabulary (Wasteland, Swamp, Plain, Desert, River, Coast) maps
onto them: Wasteland / Swamp / Desert / Coast → **SAND**, Plain → **GRASS**,
River → **WATER**.

| id | Polarity | Title | Effect |
| --- | --- | --- | --- |
| `p01` | positive | La lluvia oportuna | 25 tiles of GRASS/FOREST gain +40 food around a settlement. |
| `p02` | positive | El filón | 3 SAND/GRASS tiles become MOUNTAIN near a settlement. |
| `p03` | positive | La cosecha doble | The poorest faction gains 30 food. |
| `p04` | positive | El árbol viejo | 4 GRASS/FOREST tiles gain +60 food. |
| `p05` | positive | El invierno suave | Every living faction gains 25 food. |
| `p06` | positive | El río limpio | 12 SAND tiles gain +30 food. |
| `p07` | positive | El descubrimiento | The largest faction gains 30 tech. |
| `p08` | positive | La tregua | The most hostile pair of factions moves to relation +40. |
| `p09` | positive | El manantial | 8 SAND tiles become GRASS near a settlement. |
| `p10` | positive | La migración de aves | 12 GRASS/FOREST/SAND tiles gain +10 food. |
| `n01` | negative | El meteorito | 15 GRASS/FOREST tiles become SAND; 20 % of a settlement's creatures die. |
| `n02` | negative | La nube radiactiva | 20 tiles become SAND; 20 GRASS tiles lose their food and fertility. |
| `n03` | negative | La jauría | 50 % of a settlement's creatures die. |
| `n04` | negative | La plaga | 35 % of one faction's creatures die. |
| `n05` | negative | La sequía | 30 GRASS tiles lose 40 food near a settlement. |
| `n06` | negative | La inundación | 25 SAND/GRASS tiles become WATER; 30 % of a settlement dies. |
| `n07` | negative | El terremoto | 10 MOUNTAIN tiles become SAND; the largest settlement is abandoned. |
| `n08` | negative | El incendio | 18 FOREST tiles become SAND. |
| `n09` | negative | La hambruna | The largest faction's food reserves are halved. |
| `n10` | negative | El colapso | 30 % of a settlement dies; the largest faction loses 30 tech. |
| `n11` | negative | La escasez de minerales | The largest faction's tech falls 20 %. |
| `n12` | negative | El invierno duro | 30 GRASS tiles lose 30 food. |
| `n13` | negative | La guerra | The closest pair of factions drops to relation −80. |
| `n14` | negative | La migración forzada | The smallest settlement is abandoned. |
| `n15` | negative | La contaminación | 12 GRASS/SAND tiles lose their food and fertility near a settlement. |
| `n16` | negative | El eclipse | Up to 400 GRASS/FOREST tiles lose 20 food. |
| `n17` | negative | El depredador | 25 % of one faction's creatures die. |
| `n18` | negative | La sequía del conocimiento | Every faction's tech is halved. |
| `n19` | negative | La tormenta | 10 GRASS tiles become SAND; 20 SAND tiles lose 40 food. |
| `n20` | negative | El silencio | 20 % of one faction's creatures die. |

---

## 17. Builds and Player Styles

A **build** is the player's strategic identity across a run. It is defined by:

- **Skill tree prioritization** (biological / geological / social / technological)
- **Card resolution style** (interventionist vs. passive)
- **Tool usage pattern** (terraform-heavy, catastrophe-heavy, etc.)
- **Legacy bonuses** purchased between runs

### 17.1 Canonical Builds

#### Build 1 — THE OBSERVER

| Aspect | Detail |
| --- | --- |
| **Strategy** | Minimal intervention. Research leans BIOLOGICAL and SOCIAL (to understand, not to change). Resolve cards by letting nature decide (cost-0 options). Rarely uses tools. |
| **Strengths** | Lowest RP expenditure of any build; lowest accumulation of divine intervention fatigue (section 18.4); world develops 'authentically' with maximum emergent variance. Also benefits from the general purity bonus (section 17.2), which applies to any build but is maximized by this one. |
| **Tradeoffs** | Cannot steer away from catastrophes; slow era acceleration; may lose to an uninhabitable-dish condition through inaction. |
| **Ideal win** | A faction reaches Space on its own with no player nudging — the "purest" victory. |

#### Build 2 — THE ENGINEER

| Aspect | Detail |
| --- | --- |
| **Strategy** | Terraform-heavy. Prioritizes GEOLOGICAL research. Paints terrain, creates rivers, places resources, controls climate. Uses EDITABLE world mode liberally. |
| **Strengths** | Shapes the map to favor desired biomes; prevents local disasters; can engineer Fertile Soil belts for guaranteed food. |
| **Tradeoffs** | High RP consumption; over-terraforming risks Wasteland and erosion; the world reflects the player more than the inhabitants. |
| **Ideal win** | A precisely designed continent that carries its faction to Space like a garden to harvest. |

#### Build 3 — THE EXECUTIONER

| Aspect | Detail |
| --- | --- |
| **Strategy** | Catastrophe-heavy. Uses lightning, meteor, earthquake, plague, and mass-extinction tools to cull weak factions and accelerate eras by force. Prioritizes TECHNOLOGICAL research. |
| **Strengths** | Fastest era acceleration by pruning population and forcing adaptation; dramatic, memorable runs. |
| **Tradeoffs** | Devastates RP-generating population (more life = more RP — this build fights its own economy); high **divine intervention fatigue** (section 18.4); risks the uninhabitable-dish defeat. |
| **Ideal win** | A brutal, fast run where a single hardened faction survives the purges and launches — "I burned the world to launch a ship." |

#### Build 4 — THE PUPPETEER

| Aspect | Detail |
| --- | --- |
| **Strategy** | Political manipulation. Prioritizes SOCIAL research. Uses Provoke War, Stop War, Inspire Individual, and card options that shift relations. Manages the relations map like a chessboard. |
| **Strengths** | Directs conflicts to weaken rivals without spending RP on destruction; manufactures alliances and trades; high narrative payoff. |
| **Tradeoffs** | Requires constant attention (least idle-friendly); wars trigger time dilation (slower real-time progress); relations manipulation can backfire if factions remember. |
| **Ideal win** | Two factions you engineered into a cold war both contribute to a shared Space program — or one you propped up wins through the chaos you designed. |

### 17.2 Purity Bonus

**Purity** is a hidden score measuring how little the player intervened over a run. It applies to any build — a Puppeteer who never fires a catastrophe can have high purity, and an Engineer who spams terraform can have low purity — but the Observer playstyle maximizes it by design. High purity grants a **purity bonus** to Legacy earned at run's end.

**TBD — open question:** exact purity formula (e.g., decay per tool use, per card spend, per terraform action) and whether purity is shown to the player. Tradeoff: hiding it preserves discovery; showing it invites optimization over play.

### 17.3 Build Discovery by the Community

Builds are **emergent, not hardcoded**. The game does not label the player's style during a run. Instead:

- **Build achievements** are unlocked retroactively when a run's play pattern matches a recognizable style (e.g., "resolved 80% of cards with the passive option" unlocks an Observer achievement).
- The community names the styles; the game only measures behaviors (tool-use frequency, card-resolution bias, RP spend distribution, research branch emphasis).
- The four canonical builds above are **documented archetypes**, not enforced classes.

---

## 18. Tools and Intervention Mechanics

### 18.1 Tool Categories

| Category | Tools | Effect (summary) |
| --- | --- | --- |
| **Terraforming** | Raise/lower land, create rivers/lakes/seas, paint biome, place mountains, local climate control | Modifies tile `type`, `elevation`, `moisture` |
| **Life** | Seed primitive life, inject species, modify faction genetics, extinct a species or faction | Adds/removes creatures and species |
| **Resources** | Place mineral deposits, gold, iron, coal | Sets tile `mineral wealth` |
| **Intervention** | Inspire an individual, cure a plague, provoke a war, stop a war | Nudges creature/faction states and relations |
| **Catastrophes** | Lightning, meteor, earthquake, volcano, flood, targeted plague, mass extinction | Destroys creatures, food, terrain |

### 18.2 MVP Tool Set (Phase 0–8)

The MVP implements a subset (matching the prototype's tool list) with these parameters:

| Tool | Effect | RP cost | Unlock (research skill) |
| --- | --- | --- | --- |
| Inspect | Read tile/creature info (no cost) | 0 | Always available |
| Terraform: Grass | Paints GRASS in radius 3 | 1 | Placa Base (root) |
| Terraform: Water | Paints WATER in radius 3 | 1 | Ciclo del agua (40 RP) |
| Terraform: Mountain | Paints MOUNTAIN in radius 3 | 1 | Tectónica (70 RP) |
| Seed Life | Spawns a creature in a valid 3×3 walkable area | 1 | Sopa Primordial (30 RP) |
| Fire | −25 HP to creatures in radius 2; paints SAND | 1 | Combustión (90 RP) |
| Rain | +5 food to walkable tiles in radius 4 | 1 | Atmósfera húmeda (120 RP) |
| Plague | −12 HP, +20 hunger to creatures in radius 3 | 1 | Patógenos (180 RP) |

> **Note:** The full-design tool costs are TBD per tool (section 18.3); the MVP uses flat low costs to keep the loop legible during development.

### 18.3 Tool Cost Model (full design)

**TBD — open question:** Whether tool costs are flat RP, scale with radius/effect, or scale with current world size. Tradeoff: flat costs are easy to reason about; scaling costs prevent late-game "paint the whole map" spam but add a pricing system to balance.

### 18.4 Over-Intervention Penalties

Mechanics that discourage the player from micromanaging every crisis:

| Penalty | Effect |
| --- | --- |
| **Divine intervention fatigue** | A hidden counter increments with each tool use and costly card choice. High fatigue **reduces RP gain** (e.g., ×0.8, then ×0.6) and increases the chance of "rebellious" cards (factions that no longer respond to nudges). Decays slowly during idle play. |
| **Dependency** | Factions that the player repeatedly rescues (cures, famine relief, war-stopping) become less self-sufficient: their autonomous survival behaviors weaken. If the player stops intervening, they collapse faster than a faction left alone. |
| **Narrative consequences** | Repeated catastrophes or manipulations unlock "The Scientist grows distant" style journal entries and may lock the Observer purity bonus. |
| **RP economics** | Because RP comes from living creatures, catastrophe-heavy play directly shrinks the economy that funds further tools. |

**TBD — open question:** Whether fatigue is visible to the player (a meter) or hidden. Tradeoff: a visible meter teaches the mechanic; a hidden one preserves tone but may feel unfair.

---

## 19. Research Tree (Player)

### 19.1 Structure

Four branches, one currency (**RP**):

| Branch | Domain | Effect focus |
| --- | --- | --- |
| **BIOLOGICAL** | Life, evolution, genetics | Creatures stronger, faster reproduction, disease resistance |
| **GEOLOGICAL** | Terrain, catastrophes, resources | Terraform tools, disaster control, resource placement |
| **SOCIAL** | Diplomacy, culture, ideas | Settlement formation easier, relations bonuses, card influence |
| **TECHNOLOGICAL** | Accelerates eras, accelerates factions | Faster faction tech adoption, faster era triggers |

Each era unlocks a **new tier of nodes per branch**. RP is the only currency.

### 19.2 Era 1 (Prehistory) — Full Tree (MVP Example)

This is the MVP reference tree, matching the prototype's skill list:

| Node | Branch | Cost (RP) | Requires | Effect |
| --- | --- | --- | --- | --- |
| **Placa Base** (root) | GEOLOGICAL | 0 | — | Unlocks Terraform: Grass |
| **Ciclo del agua** | GEOLOGICAL | 40 | Placa Base | Unlocks Terraform: Water |
| **Tectónica** | GEOLOGICAL | 70 | Ciclo del agua | Unlocks Terraform: Mountain |
| **Sopa Primordial** | BIOLOGICAL | 30 | Placa Base | Unlocks Seed Life |
| **Combustión** | GEOLOGICAL | 90 | Sopa Primordial | Unlocks Fire |
| **Atmósfera húmeda** | GEOLOGICAL | 120 | Ciclo del agua | Unlocks Rain |
| **Patógenos** | BIOLOGICAL | 180 | Combustión | Unlocks Plague |
| **Evolución dirigida** | BIOLOGICAL | 220 | Sopa Primordial | Passive: +25% creature speed |
| **Dinámica social** | SOCIAL | 260 | Sopa Primordial | Passive: `SETTLEMENT_MIN_POP` −2 (min 2) |
| **Sendero tecnológico** | TECHNOLOGICAL | 320 | Dinámica social | Passive: RP gain ×1.5 |

> **Note:** The MVP tree mixes branches loosely (e.g., Combustión sits under Sopa Primordial). Rebalancing into strict four-branch tiers is **TBD — open question** for post-MVP; tradeoff: clean branches are more readable but the prototype's organic tree already works.

### 19.3 Later Era Tree Shapes (outline)

| Era | BIOLOGICAL | GEOLOGICAL | SOCIAL | TECHNOLOGICAL |
| --- | --- | --- | --- | --- |
| Neolithic | Crop domestication | Irrigation, terracing | Clan law, elders | Pottery, storage |
| Antiquity | Selective breeding | Mining, roads | Written law, diplomacy | Wheel, metallurgy |
| Classical | Medicine basics | Aqueducts | Philosophy, senate | Engineering |
| Medieval | Herbalism | Plow, gunpowder | Guilds, printing | Printing press |
| Renaissance | Early anatomy | Compass, cartography | Humanism | Scientific method |
| Industrial | Evolutionary theory | Steam, railroads | Labor law | Factories |
| Modern | Genetics preview | Aviation | Mass media | Electricity, radio |
| Atomic | Antibiotics | Nuclear | Deterrence theory | Computing |
| Space | Terraforming biology | Off-world geology | Interfaction treaties | Rockets |

---

## 20. Meta-Progression and Legacy

### 20.1 Legacy (meta currency)

| Earned by | Amount (indicative) |
| --- | --- |
| Winning a Dish | Large (scaled by era reached and purity) |
| Losing a Dish with style (reached at least Era 3) | Medium |
| Completing achievements | Small–medium |
| Discovering narrative secrets | Medium (one-time) |

### 20.2 Legacy Spending

| Purchase | Effect |
| --- | --- |
| Starting RP bonus | Higher initial RP each run |
| Unlocked tools | Tools not in the default MVP set |
| Increased offline progress cap | Extend the 24-hour offline cap |
| New card types | Additional card entries enter the deck |
| New biomes | Extra terrain types in generation |
| New Dishes | Unlock Dish 2–6 progression |
| Faster simulation speeds | Extra speed tier beyond 10x |
| Permanent scientist ranks | Narrative ranks (below) |

### 20.3 Scientist Ranks (narrative)

| Rank | Indicative Legacy threshold |
| --- | --- |
| Apprentice | 0 |
| Researcher | TBD — open question (tradeoff: thresholds tune grind vs. aspiration) |
| Doctor | TBD |
| Professor | TBD |
| Nobel Laureate | TBD |
| Legend | TBD |

**TBD — open question:** Exact Legacy thresholds per rank. Tradeoff: precise thresholds require playtesting; setting them too early in design risks rebalancing later.

### 20.4 Achievements (summary)

See section 26 for the full achievement list.

---

## 21. Difficulty Modes

| Mode | Seconds / year | Card frequency multiplier | RP generosity | Faction survival | Notes |
| --- | --- | --- | --- | --- | --- |
| **NORMAL** | 8–12 s | ×1.0 (uses canonical §16.2 values directly) | Generous | Survive more easily | Recommended first run |
| **REALISTIC** | 12–15 s | ×0.6 (cards arrive sooner) | Moderate | Extinct more easily; more catastrophes | |
| **LONG SIM** | 20 s | ×0.2 (cards arrive much sooner) | Scarce | Every decision weighs | Runs of 15+ hours |
| **SANDBOX** | (player-set) | N/A (no cards) | No costs | Pure observation and play | Unlocked after first victory |

Card frequency is the canonical per-era value from §16.2 multiplied by the mode's multiplier. Example: a Realistic Prehistory run draws a card every 60 × 0.6 = 36 sim years.

**TBD — open question:** Whether "seconds/year" in difficulty modes means a fixed override or a multiplier over the era base (e.g., NORMAL × the era's table value). Tradeoff: fixed override is simpler to display; multiplier preserves the era pacing curve.

---

## 22. UI / UX

### 22.1 Layout

| Region | Contents |
| --- | --- |
| **Topbar** | Year \| Era \| Population \| Factions \| RP \| Speed |
| **Left panel** | Research tree, Event log, Scientist's journal |
| **Center** | Canvas (the world) |
| **Right panel** | Tools palette, Active cards, Quick stats, Speed control |
| **Bottom** | Active factions strip, Ongoing events, Alerts |

### 22.2 Modals

| Modal | Purpose |
| --- | --- |
| **Card of decision** | Overlay, 3 buttons, no timer by default |
| **Faction dossier** | Culture, history, relations, tech |
| **Creature dossier** | Personal history |
| **Scientist's journal** | All decisions made, filterable |
| **Relations map** | Graph of factions |

### 22.3 Feedback

| Feedback | Trigger |
| --- | --- |
| Particles | On terraforming |
| Screen shake | On catastrophes |
| Color palette shifts | By era |
| Offline progress report | On return ("While you were away...") |

### 22.4 Keyboard Shortcuts (design intent)

**TBD — open question:** Full keymap. Design intent: number keys 0/1/3/10 or `+`/`-` for speed, `Esc` to close modals, `Space` to pause, `Tab` to cycle tools, arrow keys / `WASD` to pan, `+`/`-` or scroll to zoom (Phase 1). Tradeoff: deferring keymap avoids churning it while tools change.

---

## 23. Art and Audio Plan (including Sprite Spec)

### 23.1 MVP Decision

**MVP: flat rectangles, HSL colors derived from faction, no sprites, no audio.** This is intentional and documented as a design decision (pillar P1 keeps focus on simulation, not presentation). All MVP rendering uses `ctx.fillRect` with flat colors.

### 23.2 Phase 9 (post-launch)

- Sprites created in **Pixelorama** by the author.
- Tilesets replacing flat rectangles.
- Ambient music composed by the author.

### 23.3 Sprite Spec

Requirements for when the author opens Pixelorama:

| Asset | Spec | Recommendation & justification |
| --- | --- | --- |
| **Tile size** | 8×8, 16×16, or 32×32 | **Recommended: 16×16.** Justification: 8×8 is too small to read biome detail (coast vs. plain) at Z2–Z3; 32×32 triples texture memory for 1000×1000 grids (16M tiles); 16×16 balances readability at settlement zoom with manageable atlas size. The MVP's 8-logical-pixel render tile maps 1:1 to an 8×8 source, upscaled — so 16×16 sprites would render at Z3+ only, with MVP rectangles below that. |
| **Creature sprite sheets** | Per faction: idle, walk, attack, die | 4 animations × 4 frames minimum per faction (10 archetypes → 40 sheets) |
| **Settlement tiers** | hut, village, town, city, metropolis | 5 sprites per tier progression (see section 14.2) |
| **Environmental props** | trees, rocks, ruins | At least 2 variants each for visual variety |
| **Card illustration size** | **TBD — open question** | Tradeoff: large art is striking but costly per card (32+ cards); small icons are affordable but less cinematic. Candidate: 256×160 landscape. |
| **UI icon set** | Tool icons, resource icons, era icons | Flat 16×16 or 24×24, single color to match the minimalist UI |

**TBD — open question:** Whether sprites are per-archetype or per-faction (factions are drawn from archetypes, so archetype-level sprites cover all factions with recoloring). Tradeoff: archetype + HSL recolor is far cheaper; unique faction art is richer.

---

## 24. Technical Constraints

These constraints are authoritative for design realism. Design decisions must stay within them.

| Constraint | Value |
| --- | --- |
| Stack | Vite + TypeScript + Vanilla + Canvas 2D |
| Runtime dependencies | **None** (zero runtime deps until strictly necessary) |
| Save | localStorage (auto-save every 15 s; load on open) |
| Publish | itch.io static build (requires `base: './'` in Vite config for iframe embedding) |
| Strictness | TypeScript `strict`, `noUncheckedIndexedAccess`, zero `any`, zero `@ts-ignore` |

### 24.1 Performance Targets

| Target | Value |
| --- | --- |
| FPS at Z3 | **60 FPS** with up to **1500 individual creatures** |
| FPS at Z0–Z1 | Stable **30 FPS minimum** with **4 Dishes aggregate-running** |
| Full game load | **< 3 seconds** on a mid-range laptop |

### 24.2 Implications for Design

- The 1500-creature detail cap means faction populations above that must run in AGGREGATE mode or be capped — see section 11 and section 29.
- 4 Dishes running simultaneously in aggregate constrains how many Dishes can be actively simulated offline.
- Zero runtime dependencies rules out physics/audio/libraries; any noise, audio, or particle system must be hand-written and justified (per project rules, discussed first).

---

## 25. Balance Levers (Configurable Parameters)

These parameters are the primary tuning surface. They live in config (MVP: `src/core/config.ts`) and must be documented wherever changed.

| Parameter | MVP value | Design target | Affects |
| --- | --- | --- | --- |
| `W`, `H` (grid) | 100×100 | 500×1000 range | World size, perf |
| `TILE` (render px) | 6 | 8 logical px | Rendering |
| `MAX_ENTITIES` | 700 | 1500 (Z3 cap) | Population ceiling, perf |
| `AI_TICK` (s) | 0.4 | Tunable | AI decision frequency |
| `FOOD_REGEN_BASE` | 0.015 | Tunable | Ecosystem stability |
| `RESEARCH_PER_CREATURE` | 0.02 | Tunable | RP economy |
| `SETTLEMENT_MIN_POP` | 4 (→2 via research) | Tunable | Settlement emergence |
| `SETTLEMENT_RADIUS` | 5 | Tunable | Clustering |
| `SPEEDS` | [0, 1, 3, 10] | Per difficulty mode | Pacing |
| Seconds/year | era table (sec. 8.2) | Per difficulty mode (sec. 21) | Pacing |
| Card frequency N | era table (sec. 16.2) | Per difficulty mode (sec. 21) | Card cadence |
| Offline cap | 24 h | Extendable via Legacy | Idle progress |
| War/peace relation thresholds | **TBD** | Tunable | Conflict emergence |
| Purity bonus formula | **TBD** | Tunable | Observer build viability |
| Fatigue decay rate | **TBD** | Tunable | Over-intervention penalty |

> **FOOD_REGEN_BASE:** Base food regeneration rate per tile per second. Replaces the prototype's incorrect reuse of the RP rate.

---

## 26. Achievements

Achievements are both **visible** (listed, with hints) and **hidden** (discovered only by doing the thing).

### 26.1 Visible Achievements

| Achievement | Condition |
| --- | --- |
| First Light | Reach the Neolithic era |
| Written in Stone | Reach the Antiquity era |
| To the Stars | Win Dish 1 (lunar colony launched) |
| Misanthrope | Win with the Executioner pattern (catastrophe-heavy) |
| Steady Hand | Win with the Observer pattern (high purity) |
| Puppet Master | Win with 3+ wars you provoked and stopped |
| Terraformer | Paint 1000 tiles in one run |
| Historian | Resolve 50 cards in one run |

### 26.2 Hidden Achievements

| Achievement | Condition (spoiler-free hint) |
| --- | --- |
| *(hidden)* | Reach Era 3 and lose gracefully |
| *(hidden)* | Have a faction remember one of your creatures by name |
| *(hidden)* | Let a dish become uninhabitable on purpose |
| *(hidden)* | Discover a narrative secret (see section 15 Legacy) |
| *(hidden)* | Resolve a card 5 times with the same choice |
| *(hidden)* | Do nothing for 100 simulation years |

**TBD — open question:** Full achievement list and whether hidden achievements reveal their name only after unlock. Tradeoff: secrecy preserves surprise; revealed names aid completionists.

---

## 27. Accessibility

Documented as **design intent** (not yet implementation):

| Area | Intent |
| --- | --- |
| **Keyboard shortcuts** | Full game playable without a mouse (see 22.4 TBD keymap) |
| **Colorblind palettes** | Faction colors distinguishable under deuteranopia/protanopia/tritanopia; terrain types not conveyed by color alone at Z3+ (texture/shape cues) |
| **Reduced-motion mode** | Disable screen shake, particles, and palette shifts; option to reduce speed-transition animations |
| **Text sizing** | Journal and card text scalable |
| **No forced timers** | Cards have no countdown by default (explicit design decision — avoids reflex-based stress) |
| **Pause always available** | The player can pause at any time, including during modals |

**TBD — open question:** Whether reduced-motion and colorblind options ship in the MVP or Phase 6 (difficulty/balance). Tradeoff: shipping early is more inclusive; deferring keeps MVP scope tight.

---

## 28. Post-Launch Roadmap (Dishes 2–6)

Dishes 2–6 are designed above (section 7.2) but built **after** the initial release. Summary of intended differentiation:

| Dish | Unlock | Core design twist | Status |
| --- | --- | --- | --- |
| 2 — **MOON** | Win Dish 1 | Low gravity (movement/speed modifiers), no atmosphere (SEEK_SHELTER dominated), scarce resources (RP starvation) | Design sketched; not built |
| 3 — **MARS** | Win Dish 2 | Dying planet (baseline terraforming pressure; player must reverse decay) | Design sketched; not built |
| 4 — **EUROPA** | Win Dish 3 | Subsurface ocean (3D-ish layering or liquid terrain), exotic life (new creature states) | Design sketched; not built |
| 5 — **TITAN** | Win Dish 4 | Methane chemistry (alternative food/liquid economy), extreme cold | Design sketched; not built |
| 6 — **MILKY WAY** | Win Dish 5 | The final reveal — the Scientist's own lab; narrative payoff of the "dish within a dish" | Framing TBD (see 5.3); not built |

**TBD — open question:** Per-dish mechanics (gravity, chemistry, layers) are explicitly out of MVP scope and will be designed when each dish begins.

---

## 29. Open Questions / TBD

Collected list. Each entry is a **TBD — open question** with its tradeoff.

| # | Section | Open question | Tradeoff |
| --- | --- | --- | --- |
| 1 | 5.3 | Exact framing of the final reveal | Specific reveal risks spoilers; deferring risks inconsistency |
| 2 | 7.4 | Immediate vs. deferred loss | Clear vs. sandbox-like; risk of never concluding a run |
| 3 | 8.5 | Offline simulation: aggregate vs. full detail | Cheap/consistent divergence vs. expensive/fidelity |
| 4 | 11.2 | Collapse/materialization determinism on zoom | Fair but constrained vs. cheap but stochastic |
| 5 | 12.5 | War/peace relation thresholds | Predictable vs. emergent-but-unbalanced |
| 6 | 13.3 | Creature naming scheme | Memorable (tables) vs. cheap (numeric) |
| 7 | 14.2 | Settlement tier thresholds global vs. map-scaled | Simple vs. avoids tiny-map metropolises |
| 8 | 16.3 | One-shot vs. re-triggerable cards | Authored vs. alive-but-nagging |
| 9 | 16.3 | Card discard cost | Curates away challenge vs. feels forced |
| 10 | 18.3 | Tool cost model (flat / radius-scaled / world-scaled) | Legible vs. anti-spam but needs pricing |
| 11 | 18.4 | Fatigue meter visible vs. hidden | Teaches vs. preserves tone |
| 12 | 19.2 | Rebalance MVP tree into strict four branches | Organic-but-messy vs. clean-but-churn |
| 13 | 20.3 | Scientist rank Legacy thresholds | Precise grind tuning needs playtesting |
| 14 | 21 | Seconds/year: fixed override vs. era multiplier | Simpler display vs. preserves era curve |
| 15 | 22.4 | Full keyboard keymap | Deferring avoids churn while tools change |
| 16 | 23.3 | Card illustration size | Striking but costly vs. affordable but plain |
| 17 | 23.3 | Sprites per-archetype (recolor) vs. per-faction | Cheap vs. rich |
| 18 | 26.2 | Full achievement list; hidden-name reveal policy | Secrecy vs. completionism |
| 19 | 27 | Accessibility options in MVP vs. Phase 6 | Inclusive vs. tight scope |
| 20 | 28 | Per-dish mechanics (gravity, chemistry, layers) | Designed when each dish begins |
| 21 | 24.2 | 1500-creature cap vs. large faction populations | Aggregate fallback vs. detail fidelity |
| 22 | 13.3 | Anonymous creature histories survive save/load? | Save size vs. continuity of individual lives |

### Numerical decisions pending playtesting

The following numeric values are acknowledged to change during tuning. They are already covered by TBD entries above or in their source sections — listed here for visibility, not duplicated:

- Scientist rank Legacy thresholds (TBD #13, section 20.3)
- Purity bonus formula (TBD in section 17.2)
- Divine intervention fatigue decay rate (TBD in section 25, Balance Levers)
- War/peace relation thresholds (TBD #5, section 12.5)
- Seconds-per-year in difficulty modes: fixed override vs. era multiplier (TBD #14, section 21)

---

## 30. Appendices

### Appendix A — Terrain Table

| Terrain | Food | Mineral | Moisture | Movement | Notes |
| --- | --- | --- | --- | --- | --- |
| Ocean | 0 | Low | 100 | Impassable (land) | Fishing later |
| Coast | Low | Low | 80 | Normal | Settlement-friendly |
| Plain | Medium | Low | 50 | Normal | Agriculture |
| Forest | Med-high | Medium | 60 | Slow | Hunting, timber |
| Jungle | High | Low | 90 | Slow | Disease risk |
| Desert | 0 | High | 5 | Normal | Hidden deposits |
| Mountain | 0 | High | 20 | Very slow | Defensible |
| Tundra | Low | Low | 30 | Slow | Nomad-friendly |
| Snow | 0 | Low | 10 | Very slow | Harsh |
| Volcano | 0 | High | 10 | Normal | Disaster source |
| Swamp | Low | Low | 95 | Slow | Herbs, disease |
| River | N/A | Low | 100 | Crossing only | Transport, flood |
| Lake | Low | Low | 100 | Slow | Fish |
| Fertile Soil | Very high | Low | 60 | Normal | Player/management product |
| Wasteland | 0 | Low | 0 | Normal | Degradation product |

### Appendix B — Faction Archetype Table

| Archetype | Focus | Culture | Tech bias | War likelihood | Nomad-leaning |
| --- | --- | --- | --- | --- | --- |
| The Scholars | Knowledge | Contemplative | High | Low | No |
| The Warriors | Strength | Martial | Medium | High | No |
| The Peaceful | Cooperation | Communal | Medium | Very low | No |
| The Wanderers | Survival | Mobile | Medium | Low | **Yes** |
| The Honest | Law | Civic | Medium | Low | No |
| The Selfless | Service | Devotional | Low-Med | Low | No |
| The Industrialists | Wealth | Mercantile | High | Medium | No |
| The Mystics | Spirituality | Ritualistic | Low | Medium | No |
| The Scientists | Experimentation | Empirical | Very high | Medium | No |
| The Harvesters | Symbiosis | Ecological | Medium | Low | Possible |

### Appendix C — Card Templates

| Field | Template |
| --- | --- |
| `title` | Short flavor noun-phrase |
| `body` | 2–4 sentences, Scientist's voice (first-person observation) |
| `type` | natural \| social \| political \| scientific \| divine \| player |
| `rarity` | common \| uncommon \| rare \| legendary |
| `era` | Prehistory … Space (or `any`) |
| `options[3]` | each: `label`, `immediate`, `longTerm`, `cost { rp?, resource?, pop? }` |
| `repeatable` | boolean (TBD — see section 16.3) |

### Appendix D — Naming Conventions

| Entity | Convention | Example |
| --- | --- | --- |
| Faction name | Prefix table + suffix table per archetype | "Clan [prefix][suffix]" → *Kethara*, *Vornheim* |
| Creature name | Per-faction table or numeric (TBD — 13.3) | *Aelric*, *Senna* |
| Settlement name | Derived from founder or terrain | *Fordwatch*, *Ashford* |
| Code identifiers | English, camelCase functions, PascalCase types | `spawnEntity`, `Faction` |
| Comments / docs | Spanish in prototype-derived code; English in new design docs | (project rule) |
| TODO format | `// TODO(name): description` | `// TODO(lead): tune war threshold` |

### Appendix E — Era Definitions (quick reference)

| # | Era | Trigger summary | Rate (s/year) |
| --- | --- | --- | --- |
| 1 | Prehistory | Faction forms; fire; language | 2 |
| 2 | Neolithic | Agriculture; settlements; pottery | 3 |
| 3 | Antiquity | Writing; wheel; metallurgy; sailing | 5 |
| 4 | Classical | Philosophy; engineering; formal armies | 8 |
| 5 | Medieval | Heavy plow; rotation; gunpowder; clocks | 8 |
| 6 | Renaissance | Printing press; science; compass; cartography | 10 |
| 7 | Industrial | Steam; railroads; factories | 12 |
| 8 | Modern | Electricity; aviation; radio | 12 |
| 9 | Atomic | Nuclear; computing | 12 |
| 10 | Space | Rockets; satellites; lunar colony | 15 |

---

## 31. Changelog

**Version 0.1.5 — 2026-12-07**

§16 (Cards of Decision) rewritten to the approved design revision: the dealer draws 3 cards every 15 real minutes, the player has 60 s to keep one (auto-pick on timeout), the kept card fires as a world event after an invisible uniform delay in [0, 15] minutes, the deck is 30 one-shot cards shuffled per run (10 positive / 20 negative), and pausing freezes the draw, the choice window and every pending event. The old 3-options-per-card model is retired. Document version 0.1.4 remains otherwise intact.

**Version 0.1.4 — 2026-10-03**

TBD added for anonymous creature history save policy.

**Version 0.1.3 — 2026-10-03**

Third audit pass: changelog order fixed, Medieval/Renaissance tech columns aligned with triggers.

**Version 0.1.2 — 2026-10-03**

Second audit pass: Medieval/Renaissance era dates corrected, trigger summaries aligned with era table, card distribution note version fixed, OPEN_QUESTIONS language rule clarified.

**Version 0.1.1 — 2026-10-03**

Audit fixes: time dilation math, card frequency model, Medieval era added to time table, food regen formula corrected, positive card count fixed, win/loss Legacy reconciled, purity bonus reframed as general mechanic, obsolete TBD removed.

**Version 0.1.0 — 2026-10-03**

**Defined in this version:**

- Full 30-section structure with tables throughout.
- Design pillars (P1–P5), player role, voice, core loop.
- Campaign structure: 6 Dishes; MVP = Dish 1 only; Dish 1 win/loss conditions.
- Time system: era-scaled seconds/year table (canonical), time dilation, speed tiers, offline progress.
- Ten eras with trigger/tool/tech/card columns and journal examples.
- World/dish: grid, 15 terrain types, tile attributes, fbm generation, procedural/editable modes.
- Six zoom levels (Z0–Z5) with aggregate/detail LOD strategy.
- Ten faction archetypes with behavior/tech/war table; faction record shape; relations, nomads, wars.
- Creature attributes, 12 AI states with priority order and transition rules, lifecycle.
- Settlement emergence rule (4+ pop, radius 5) and tier progression.
- Economy: 5 resources, the RP loop, food regeneration.
- **32 fully-written cards** (each with 3 options, immediate/long-term consequences, costs; 13 positive).
- 4 canonical builds (Observer, Engineer, Executioner, Puppeteer) with purity bonus and community discovery.
- Tool categories, MVP tool set with costs, over-intervention penalties.
- Research tree: 4 branches, full Era 1 MVP table, later-era outline.
- Meta-progression: Legacy sources/spends, scientist ranks, difficulty modes (Normal/Realistic/Long Sim/Sandbox).
- UI layout, modals, feedback, art/audio plan, **sprite spec** (16×16 recommended with justification).
- Technical constraints with performance targets.
- Balance levers table, achievements (visible + hidden), accessibility intent, post-launch Dishes 2–6 outline.
- Appendices A–E (terrain, archetypes, card templates, naming, era quick-reference).

**Still open (see section 29):**

- Reveal framing (5.3); loss timing (7.4); offline simulation fidelity (8.5); zoom materialization determinism (11.2); war thresholds (12.5); creature naming (13.3); settlement scaling (14.2); card repeat/discard rules (16.3); tool cost model (18.3); fatigue visibility (18.4); research tree branch rebalance (19.2); rank thresholds (20.3); difficulty time model (21); keymap (22.4); card art size and sprite granularity (23.3); achievement list (26.2); accessibility shipping phase (27); per-dish mechanics (28); MVP grid vs. design grid (10.1, 24.2).

# Changelog

All notable changes to Microcosm (the software) are documented in this file.

The format is based on Keep a Changelog (https://keepachangelog.com/en/1.1.0/), and this project adheres to Semantic Versioning (https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added
- Petri dish boundary mask: ICE terrain type, `isWalkableActive` + home-range tests, agar composition — P063-a1/a2/a3.
- `TERRAIN_INDEX` maps ICE; petri dish composition (metal + agar + rings) — P063-b1/b2.
- Visible ICE band + agar ring + glass reflection — P063-b3b4c (`de11a65`).
- Wheat cache dirty-flag + 24-frame fallback — P063-e.
- Tile-level cull in `buildTerrainCache` — P063-f.
- Viewport culling for entities and settlements — P063-g (`4f97761`).
- Photographic desk background — P063-h.
- Main menu screen (Nueva partida / Continuar / Cargar partida / Créditos) over the petri-dish artwork; the canvas and render loop only mount once a slot is chosen — P064.
- Five named save slots (`microcosm:slot:0..4` + `microcosm:activeSlot`) with name, year, population and `updatedAt` metadata, plus an explicit overwrite confirmation — P064.
- Plate name prompt (1–32 characters) for new games and a «Cargar『Nombre』?» confirmation in load mode — P064.
- Legacy `microcosm_v1` save migrates to slot 0 as «Placa 1» and becomes the active slot — P064.
- In-game pause bar: «Guardar» (writes the active slot) and «Salir al menú» (autosave + unmount) — P064.
- Deck of Decisions: the dealer draws 3 of 30 world-event cards every 15 real minutes, the player keeps one within a 60 s bar (random auto-pick with flash, 200 ms shake and an AUTO badge on timeout), and the kept card fires as a world event after an invisible uniform delay in [0, 15] minutes — P065.
- 30 world-event cards (10 positive / 20 negative) that change terrain, tile food, creatures, factions or settlements through `WorldEffect`; a chosen card leaves the run deck for good — P065.
- Full-screen pause overlay with a large pause glyph and a Scientist-voice line; pausing freezes the simulation, the draw cadence, the choice window and every pending event — P065.
- `src/cards/scheduler.ts` (pure draw/event clock) and `src/ui/modals/card-draw.ts` (3-card overlay) with their tests — P065.
- Sci-fi petri dish HUD per `docs/design/UI_SPEC.md` — P066: top-centre resource pill with a single DNA display + population, top-right speed toolbar (Pause / Play / 1× / 2× / 3× and a disabled Settings with «Próximamente»), six-button left dock (DNA tree, Crónicas, Codex, Mercado negro, Laboratorio, Registro), bottom-left timestamped event log and a right sidebar with «Island Overview» (live 200×200 minimap, biome percentages, Habitats/Settlements/Explorers counters) and «Biome Distribution» donut.
- `src/ui/hud/view-model.ts` (pure biome/percent/population/donut math) and `src/ui/hud/minimap.ts` (pure downsample + 1 s throttle) with 12 unit tests — P066.
- Responsive HUD token `--hud-scale` (clamp 0.9–1.4 around the 1280×900 design base), viewport-anchored panels, `clamp()` sidebar/log widths and a ≤1024 px layout that shrinks the dock and shows a «1280×720 or higher recommended» banner — P066.

### Changed
- ICE mask now samples tile centers, not corners (`generator.petri.test.ts` assertions updated; D3 contract change) — P063-b3b4c.
- `render()` skips off-screen entities (measured −77.5% at zoom 2.5 with 1500 creatures; visual parity verified by pixel diff) — P063-g.
- Saves are stored per slot; the tile grid inside a slot is run-length encoded (13.7 MB → 172 KB at the Small preset), because five raw payloads do not fit the browser quota. The logical `SaveFile` shape is unchanged — P064.
- The sidebar «Nueva partida» now saves and returns to the main menu instead of clearing the save — P064.
- Added `jsdom` as a dev dependency for the menu flow tests; `vitest` still runs in the Node environment for every other suite — P064.
- GDD §16 rewritten (document version 0.1.5): 3-card draw, 60 s choice, invisible 0–15 min delay, 15-min cadence, 30-card one-shot deck, world events instead of per-card options — P065.
- The P051/P061 card model (3 options per card, `drawThree`/`markDrawn`/`resolveCardChoice`) is no longer wired into the game; its files and tests stay — P065.
- The deck state (shuffled remainder) and the pending events are persisted in `SaveRuntime.cards`; the tile RLE and the save payload shape are unchanged — P065.
- The in-game HUD moved to `src/ui/hud/*` and `src/ui/dock/*`: the old `#topbar` stats, `#left-sidebar` and the sidebar «Nueva partida» block are gone, replaced by the P066 layout; «Guardar»/«Menú» survive in a small bottom-right session cluster outside the reference design — P066.
- `addLog` now writes `mm:ss` wall-clock timestamps and accepts an optional `'info' | 'warn'` kind (negative world events are yellow); the log reads the existing P053/P065 entries with a larger scrollback — P066.
- `render/canvas.ts` exposes a read-only `getTerrainCache()` for the minimap; no rendering behaviour changed — P066.

## [0.0.1] - 2026-10-03

### Added
- Repository bootstrap: package.json, tsconfig.json, vite.config.ts, .gitignore.
- Vite + TypeScript build pipeline (zero runtime dependencies).
- `base: './'` configured for itch.io iframe embedding.
- Canonical documentation set under docs/: GDD, ARCHITECTURE, ROADMAP, CONTRIBUTING, AGENT, OPEN_QUESTIONS.
- Original single-file prototype archived under docs/legacy/.

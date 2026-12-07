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

### Changed
- ICE mask now samples tile centers, not corners (`generator.petri.test.ts` assertions updated; D3 contract change) — P063-b3b4c.
- `render()` skips off-screen entities (measured −77.5% at zoom 2.5 with 1500 creatures; visual parity verified by pixel diff) — P063-g.
- Saves are stored per slot; the tile grid inside a slot is run-length encoded (13.7 MB → 172 KB at the Small preset), because five raw payloads do not fit the browser quota. The logical `SaveFile` shape is unchanged — P064.
- The sidebar «Nueva partida» now saves and returns to the main menu instead of clearing the save — P064.
- Added `jsdom` as a dev dependency for the menu flow tests; `vitest` still runs in the Node environment for every other suite — P064.

## [0.0.1] - 2026-10-03

### Added
- Repository bootstrap: package.json, tsconfig.json, vite.config.ts, .gitignore.
- Vite + TypeScript build pipeline (zero runtime dependencies).
- `base: './'` configured for itch.io iframe embedding.
- Canonical documentation set under docs/: GDD, ARCHITECTURE, ROADMAP, CONTRIBUTING, AGENT, OPEN_QUESTIONS.
- Original single-file prototype archived under docs/legacy/.

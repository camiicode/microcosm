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

### Changed
- ICE mask now samples tile centers, not corners (`generator.petri.test.ts` assertions updated; D3 contract change) — P063-b3b4c.
- `render()` skips off-screen entities (measured −77.5% at zoom 2.5 with 1500 creatures; visual parity verified by pixel diff) — P063-g.

## [0.0.1] - 2026-10-03

### Added
- Repository bootstrap: package.json, tsconfig.json, vite.config.ts, .gitignore.
- Vite + TypeScript build pipeline (zero runtime dependencies).
- `base: './'` configured for itch.io iframe embedding.
- Canonical documentation set under docs/: GDD, ARCHITECTURE, ROADMAP, CONTRIBUTING, AGENT, OPEN_QUESTIONS.
- Original single-file prototype archived under docs/legacy/.

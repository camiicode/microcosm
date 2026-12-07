# UI_SPEC.md - Sci-Fi Petri Dish HUD

## General Architecture

- **Overlay Layer:** Fixed full-viewport container (`100vw`, `100vh`) layered over the existing game `<canvas>` with `pointer-events: none` on the root wrapper and `pointer-events: auto` on interactive HUD panels.
- **Language:** All components, props, variables, types, and comments must be written strictly in English.
- **Responsive Approach:** Mobile-first using `min-width` breakpoints, optimized for desktop widescreen viewports (`1280px+`).

## Visual Style & Tokens

- **Theme:** Dark futuristic sci-fi laboratory glassmorphism.
- **Panel Background:** `rgba(10, 20, 32, 0.85)` with `backdrop-filter: blur(8px)`.
- **Borders & Glow:** `1px solid rgba(34, 211, 238, 0.55)` with subtle outer/inner glow `0 0 12px rgba(34, 211, 238, 0.25)`.
- **Chamfered Corners:** Use CSS `clip-path: polygon(...)` to create angled sci-fi corners on panels and buttons.
- **Color Palette:**
  - Primary Cyan Accent: `#22d3ee`
  - Active Button Fill: `rgba(34, 211, 238, 0.2)`
  - Text Primary: `#f8fafc`
  - Text Muted: `#94a3b8`
  - Warning Text: `#facc15`
  - Biome Colors: Forest `#22c55e`, Grassland `#eab308`, Mountains `#94a3b8`, Water `#0ea5e9`
- **Typography:** Clean geometric sans-serif (`Inter`, `Rajdhani`, or system sans) with `tabular-nums` for all counters and timers.

## Layout & Components Breakdown

1. **Top Center Resource Bar:**
   - Single chamfered horizontal pill containing two metrics separated by a vertical divider:
     - `DNA Points` (DNA icon + label + numeric value, e.g., `247`)
     - `Population` (Users icon + label + formatted value, e.g., `1.4K`)
2. **Top Right Simulation Controls:**
   - Chamfered horizontal toolbar with 5 square icon buttons: `Pause`, `Play` (highlighted active state), `Fast Forward (2x)`, `Max Speed (3x)`, and `Settings` (gear icon).
3. **Left Vertical Tool Dock:**
   - Vertical stack of 6 square chamfered buttons (`44px x 44px`) for main lab tools/menus (DNA/Genetics, Lab/Experiments, Population, Biomes, Terrain, Logs/Codex).
4. **Bottom Left Event Log:**
   - Wide chamfered panel (`~360px` width) displaying timestamped simulation logs (`00:12`), status icons, and messages (standard white text and yellow warning text). Scrollable list with subtle fade.
5. **Right Sidebar (2 Stacked Panels, `~260px` width):**
   - **Top Card (`Island Overview`):**
     - Header title + live minimap preview container (canvas/image snapshot).
     - Biome percentage breakdown list (`Forest`, `Grassland`, `Mountains`, `Water`) with colored dots and right-aligned percentages.
     - Horizontal divider followed by entity counters with icons (`Habitats`, `Settlements`, `Explorers`).
   - **Bottom Card (`Biome Distribution`):**
     - Header title + custom SVG Donut Chart on the left and color-coded legend with percentages on the right.

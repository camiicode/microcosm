# Microcosm — Contributing Guide

---

## 1. Cover / Metadata

| Field | Value |
| --- | --- |
| **Title** | Microcosm — Contributing Guide |
| **Version** | 0.2.0 |
| **Date** | 2026-12-07 |

This guide teaches a human contributor — primarily the author, plus any future collaborator — how to work on this repository without breaking its conventions.

---

## 2. Before You Start

1. **Read docs/GDD.md** — the source of truth for every design decision. Nothing ships that is not in the GDD first.
2. **Read docs/ARCHITECTURE.md** once it exists — it is the authoritative source for folder structure, layer dependency rules, file size limits, recipes, and the anti-pattern blacklist. This guide only summarizes.
3. **Understand the frozen scope rule** (docs/ROADMAP.md §6): Phases 0–8 deliver Dish 1 only. Dishes 2–6 do not enter MVP scope.
4. **Understand the zero-runtime-dependency rule** (docs/GDD.md §24): `dependencies` in `package.json` stays empty unless a dependency is strictly necessary and explicitly approved in the PR description.
5. **Check docs/OPEN_QUESTIONS.md** for open questions relevant to what you are about to change. Do not silently resolve an open question in code.

---

## 3. Environment Setup

### Required tools

| Tool | Version | Notes |
| --- | --- | --- |
| Node.js | 20 or newer | The author develops on Node 24 |
| npm | bundled with Node | **Canonical** package manager |
| pnpm | any recent | Allowed if preferred; **do not commit a `pnpm-lock.yaml`** unless agreed in advance in the PR |

### Steps

```bash
git clone <repository-url>
cd microcosm
npm install
npm run dev
```

Then open the local URL printed by Vite (default `http://localhost:5173`). The prototype should load and run.

Other scripts:

```bash
npm run build     # tsc --noEmit && vite build
npm run preview   # serve the production build locally
```

### Editor

Recommended: **VS Code** with these extensions:

- **TypeScript and JavaScript Language Features** (built in — no extension needed, but keep the workspace TS version pointed at the project's `typescript`)
- **ESLint** — optional, only if/when an ESLint config is adopted
- **Prettier** — optional, only if/when a Prettier config is adopted

TypeScript strictness is enforced by `tsconfig.json`, not by the editor; a clean editor does not prove a clean build. Always run `npm run build`.

---

## 4. Repository Layout

Top-level structure, in brief:

| Path | Purpose |
| --- | --- |
| `src/` | All game code. Subfolders: `core/` (config, state, loop, save), `world/` (terrain, generation, noise), `sim/` (entities, AI, factions, settlements), `render/` (canvas drawing), `ui/` (DOM panels, tools, log), `data/` (static data tables such as skills and tools) |
| `src/main.ts` | Orchestrator wiring the modules together |
| `docs/` | Canonical references: GDD, ARCHITECTURE, ROADMAP, CONTRIBUTING, AGENT, OPEN_QUESTIONS |
| `index.html` | Entry HTML for Vite |
| `vite.config.ts` | Vite config — `base: './'` is required for the itch.io iframe |
| `tsconfig.json` | Strict TypeScript configuration |
| `package.json` | Scripts and (empty) dependencies |

For the full tree, layer dependency rules, file size limits, and recipes, see **docs/ARCHITECTURE.md** (once written). Do not duplicate that content here.

---

## 5. Development Workflow

Every change is one prompt in docs/ROADMAP.md. Before starting a prompt, check the roadmap for its ID, scope, and acceptance criteria. When done, commit on the prompt's branch and fill the mandatory report block described in docs/PROMPT_CONVENTIONS.md.

When a prompt is completed, update its row in docs/ROADMAP.md to ✅ and add the commit hash **in the same commit**. The roadmap is the living record of progress; if it does not reflect the latest commit, the next contributor (or agent) will work on stale information.

### Branch model

```
master   ← release only, no direct pushes, protected
  ↑  (release PR, human-approved)
dev      ← integration branch, PR target for every prompt
  ↑  (PR, human-approved)
feat/P0NN-short-name   ← one branch per prompt
```

- **`master`** is release-only. Nobody commits or pushes to it directly; it advances only through a reviewed release PR from `dev`.
- **`dev`** is the integration branch and the base for every prompt branch. PRs from `feat/*` target `dev`.
- **Prompt branches:** `feat/P0NN-short-name`, lowercase, hyphen-separated — e.g. `feat/P067-docs`, `feat/P068-camera-framing`. A fix stacked on a parent uses `fix/P0NN-short-name`.
  - Historical branches used `<type>/<short-slug>` (e.g. `feat/camera-zoom`); new work uses the prompt ID.
- **Branch off `dev`.** Never commit directly to `master` or `dev`.
- **One logical change per branch.** A branch that fixes a bug AND refactors an unrelated module will be split.
- **The agent never pushes and never merges.** Agents commit on their branch; the human pushes, opens and approves the PR.

### PR flow

1. Agent (or contributor) commits on `feat/P0NN-*`.
2. Human pushes the branch and opens a PR against `dev` using `.github/PULL_REQUEST_TEMPLATE.md`.
3. Human reviews: acceptance criteria, diff scope, tests, real-input verification, docs row.
4. Human approves and merges. No auto-merge, no bot merge.
5. `dev` reaches `master` only through a release PR approved by the human.

The PR description must state:
  1. **What** changed (files, modules, behavior)
  2. **Why** (the GDD section, issue, or bug that motivates it)
  3. **How to test** (exact steps and commands — see section 8)

---

## 6. Commit Conventions

**Conventional Commits:** `<type>(<scope>): <subject> (P0NN)`

| Part | Rule |
| --- | --- |
| `type` | One of: `feat`, `fix`, `docs`, `chore`, `refactor`, `perf`, `test`, `style`, `balance` |
| `scope` | The module or folder: `sim`, `render`, `ui`, `core`, `world`, `data`, `docs`, `hud`, `cards`, or `repo` for repository-wide changes |
| `subject` | Imperative mood, lowercase, no trailing period |
| `(P0NN)` | The prompt ID from docs/ROADMAP.md, in parentheses at the end of the subject line |

**One prompt = one atomic commit**: its code, its tests and its documentation together. Body optional; wrap lines at 72 characters. Commit messages are written in **English**.

Five concrete examples:

```text
feat(camera): add pan and zoom across six lod levels (P040-b)
fix(save): preserve faction relations when reloading a run (P064-fix)
docs(gdd): clarify card frequency multipliers per difficulty mode (P055-c)
refactor(sim): extract era trigger evaluation into its own module (P061-a)
perf(render): batch fillrect calls by faction color (P063-g)
```

---

## 7. Code Style

The full rules live in **docs/ARCHITECTURE.md** (once written). Essentials:

| Rule | Value |
| --- | --- |
| TypeScript | `strict` mode; **no `any`**; **no `@ts-ignore`** |
| Semicolons | Yes |
| Quotes | Single quotes for strings; backticks for templates |
| Trailing commas | Yes, in multiline constructs |
| File naming | `camelCase.ts` |
| Type / interface / class naming | `PascalCase` |
| Module-level constants | `SCREAMING_SNAKE_CASE` (e.g., `FOOD_REGEN_BASE`) |
| Language | Code **identifiers** in English; **comments** may be in Spanish (the author's language); **docs** in English |
| TODO format | `// TODO(handle): description` — never a bare `// TODO` |

---

## 8. Definition of Done for a PR

A PR is not done until all of the following hold:

- [ ] **TDD:** new code is written test-first (red → green); the red run is quoted in the PR
- [ ] `npx vitest run` exits 0 (paste the counts)
- [ ] `npm run build` succeeds with **no TypeScript errors**
- [ ] **Real-input verification** for UI work: a real mouse click / real key press on a real browser surface, at the reference 1280×900. `dispatchEvent` alone does not count — P064 and P066 both passed synthetic events while the real UI was dead
- [ ] If the UI could not be seen or clicked, the PR says so explicitly ("not verified with real input") and does not claim otherwise
- [ ] **No new runtime dependency** was added, or its necessity is explicitly justified in the PR description and approved
- [ ] **Dev dependencies** are allowed only with a one-line justification in the commit body (e.g. `@types/node` for `node:fs` in a test)
- [ ] **No file exceeds the size limits** defined in docs/ARCHITECTURE.md. Until that document exists, keep every file under **400 lines** (working rule — Provisional: tradeoff: a hard cap forces premature splitting; a soft cap lets files rot)
- [ ] **Layer dependency rules are respected** (docs/ARCHITECTURE.md). If unsure, ask before importing
- [ ] If the change affects a GDD mechanic, **docs/GDD.md is updated in the same PR**, or a follow-up issue/entry is opened in docs/OPEN_QUESTIONS.md
- [ ] New TODOs use the `// TODO(handle): description` format; pre-existing bare TODOs touched by the PR are converted

---

## 9. How to Add a New Mechanic

1. **Write it in the GDD first.** Open a PR against docs/GDD.md describing the mechanic, its numbers, and its tradeoffs. No mechanic enters the code without first existing in the GDD.
2. If the design is uncertain, log it in docs/OPEN_QUESTIONS.md with a `Status: still open` line and wait for a decision.
3. Check docs/ROADMAP.md to confirm the mechanic belongs to the current phase — out-of-phase mechanics go to the backlog, not the branch.
4. Implement following the recipes in docs/ARCHITECTURE.md (system recipe, tool recipe, card recipe — once written). If a recipe does not exist for what you are building, request it before improvising.
5. Centralize every tunable number in config (`src/core/config.ts`) and add the row to docs/GDD.md §25 (Balance Levers).
6. Verify: `npm run build`, then manual play following the steps in section 8.

---

## 10. How to Report a Bug or Propose a Feature

### Bug report (informal template)

```text
What:       One-sentence summary
Where:      File/section or UI location
Expected:   What should happen
Actual:     What actually happens
Repro:      Numbered steps from a fresh `npm run dev`
Environment: OS, Node version, browser, save state (new run / year N)
```

### Feature proposal

- Link to the **docs/GDD.md section** that already specifies it.
- If the GDD does not specify it, open a discussion by adding an entry to **docs/OPEN_QUESTIONS.md** first (with `Status: still open`). Features do not get built from an issue alone.

---

## 11. Legal / Licensing

The project is released under the license declared in `LICENSE` in the repository root (default: **MIT**). Contributions are accepted under the same license unless stated otherwise in the PR description. The game is a free release on itch.io; there is no monetization or contributor CLA.

---

## 12. Changelog

| Version | Date | Summary |
| --- | --- | --- |
| 0.2.0 | 2026-12-07 | Branch model (`master` ← `dev` ← `feat/P0NN-*`), human-approved PR flow, TDD rule with the legacy test-after exception, real-input verification, dev-dependency justification, prompt tag in commits. |
| 0.1.1 | 2026-10-03 | Clone path corrected to "microcosm". |
| 0.1.0 | 2026-10-03 | First version. Setup, workflow, commit conventions, code style, PR definition of done, and contribution paths for mechanics and bugs. |

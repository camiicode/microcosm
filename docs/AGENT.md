# Microcosm — Agent Rules

## 1. Cover / Metadata

| Field | Value |
| --- | --- |
| **Title** | Microcosm — Rules for AI Agents |
| **Version** | 0.1.2 |
| **Date** | 2026-10-03 |

**Read this before touching any file.** This document is for AI agents (Claude Code, Cursor, Codex, Copilot Workspace, and any other agent) working in this repository. It is read at the start of every agent session. The rules below are imperative and non-negotiable.

---

## 2. Reading Order

Before writing ANY code, read in this order:

1. **docs/GDD.md** — source of truth for every design decision
2. **docs/ARCHITECTURE.md** — if present; layer rules, recipes, anti-patterns
3. **docs/ROADMAP.md** — which phase is current and what that phase delivers
4. **docs/OPEN_QUESTIONS.md** — known pitfalls; questions you may not silently resolve
5. **This file**

**If any of the first three are missing, STOP and report what is missing.** Do not proceed on assumptions.

---

## 3. Absolute Rules (Non-Negotiable)

- **R0.** Before starting any task, read docs/ROADMAP.md and docs/PROMPT_CONVENTIONS.md. Every task is associated with a prompt ID from the roadmap. Reports must follow the format in PROMPT_CONVENTIONS.md.
- **R1.** Do not install any runtime dependency without explicit approval recorded in the PR description. `package.json` `dependencies` stays empty by default.
- **R2.** Do not use `any`, `@ts-ignore`, `as unknown as X`, or `// eslint-disable`.
- **R3.** Do not change the folder structure without discussion.
- **R4.** Respect the layer dependency rules in docs/ARCHITECTURE.md. If unsure, ask before importing.
- **R5.** Do not add, remove, or rename files in `docs/` unless the task explicitly asks for it.
- **R6.** Do not write code that contradicts the GDD. If a GDD mechanic is unclear, log it in docs/OPEN_QUESTIONS.md and **STOP** rather than guessing.
- **R7.** Do not modify config defaults to "make it work". Configuration (`src/core/config.ts`, docs/GDD.md §25) is the balance surface; ask first.
- **R8.** Every new system, tool, or card must follow the recipes in docs/ARCHITECTURE.md (once written). If a recipe does not exist, request it before improvising.
- **R9.** All commits must follow Conventional Commits (docs/CONTRIBUTING.md §6): `<type>(<scope>): <subject>`.
- **R10.** TODO format: `// TODO(<handle>): <description>`. Never leave bare TODOs.
- **R11.** After completing a task and committing it, update docs/ROADMAP.md to mark the prompt you worked on as completed (✅) in the Completed Work table, with the commit hash. If the ROADMAP does not have a row for the prompt you worked on, add one in the correct block. This is part of the commit, not a follow-up.
- **R12.** Run `npm test` before declaring any task done. If the prompt touches sim/ or core/ pure logic, the change MUST come with tests. Report the exact test counts (passed / failed / total). Never mark a task complete with a failing test.

**Default branch:** this repository currently uses `master` as its default branch. The docs use "main" in some places as the canonical name; until the default branch is renamed, "main" refers to the current default branch. See docs/CONTRIBUTING.md §5 for the provisional note.

---

## 4. Language and Conventions

| Surface | Language |
| --- | --- |
| Documentation in `docs/` | English |
| Code identifiers (variables, functions, types, files) | English |
| Comments in code | May be Spanish (the author's preference) |
| Commit messages | English |

---

## 5. Scope Discipline

- Do only what the task asks. Do not refactor unrelated files.
- Do not "improve" code you were not asked to touch.
- If you spot a bug outside scope, **report it**; do not fix it in the same PR.

---

## 6. Handling Ambiguity

- If the task is ambiguous, produce a short **numbered list of the ambiguities** and ask before proceeding.
- If blocked, log the question in docs/OPEN_QUESTIONS.md with a `Status: still open` line and stop.
- **Never invent design decisions.** Design decisions belong to the GDD; your job is implementation of decisions that already exist.

---

## 7. Multi-Step Tasks

- For tasks with more than 3 steps, **publish a numbered plan first**, then execute one step at a time, reporting after each.
- After each step, verify against the task's checklist (if the task came with one).

---

## 8. Testing and Verification

- Before declaring a task complete, run `npm run build` and confirm **no TypeScript errors**.
- If the task touches runtime behavior, describe how to verify it manually (there is no automated test suite yet): start `npm run dev`, reproduce the scenario, state what to observe.
- **Do not mark a task complete if any checklist item fails.** Report the failure instead.

---

## 9. Reporting Back

All reports must follow the mandatory block defined in docs/PROMPT_CONVENTIONS.md. That file is the canonical source for the format. Do not invent a different format here or anywhere else.

At minimum, every report must include:

- Prompt worked on: P0XX (title)
- Status: ✅ / 🚧 / ❌
- Acceptance criteria satisfied (from the VERIFY checklist)
- Tests run
- Files changed (git diff --stat)
- Commit hash and push output
- Pending work or tasks carried to the next prompt
- Next recommended prompt according to ROADMAP v0.3.0
- Blocked by

The full block with the exact syntax and required fields is in docs/PROMPT_CONVENTIONS.md.

---

## 10. Anti-Patterns (Blacklist)

See docs/ARCHITECTURE.md §Anti-patterns (once written). At minimum, an agent must never:

- Use `Math.random()` instead of the seeded RNG.
- Mutate game state from UI event handlers.
- Import from a higher layer into a lower layer.
- Reach into the DOM from simulation code.
- Store game logic in `setTimeout` / `setInterval` (the fixed-timestep loop owns time).
- Add a dependency "for convenience".

---

## 11. Escalation

- If two rules conflict, prefer the one that **preserves user-visible behavior and existing save compatibility**.
- If a rule blocks the task entirely, **report and stop**; do not silently override it.

---

## 12. Changelog

| Version | Date | Summary |
| --- | --- | --- |
| 0.1.2 | 2026-10-03 | Default-branch note moved to a standalone paragraph after the rules list. |
| 0.1.1 | 2026-10-03 | Section 1 heading added; default-branch note added. |
| 0.1.0 | 2026-10-03 | First version. Reading order, 10 absolute rules, language rules, scope discipline, ambiguity handling, verification, reporting format, anti-pattern blacklist, escalation. |

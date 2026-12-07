# AGENTS.md — Microcosm rules for AI agents

**Read this file before touching any file in the repository.** It is read at the start of every agent session. The rules are imperative and are not optional. `CLAUDE.md` is not used; this file is the single source for agent behaviour. Design rules live in **docs/AGENT.md** and **docs/GDD.md**.

Quick checklist (details below):

- [ ] **Git** — branch `feat/P0NN-*` from `dev`; atomic Conventional Commit with `(P0NN)`; **never push, never merge**; never commit to `master`/`dev` directly.
- [ ] **Testing** — TDD for new code (red → green); legacy code is test-after; paste real command output; real input for UI checks, never `dispatchEvent` alone.
- [ ] **AI agents** — human approval on every PR; never overwrite human changes; never delete code without a dependency grep; no new dependencies without approval; stay in scope.
- [ ] **Docs** — update ROADMAP.md in the same commit (rule R11); mandatory report per `docs/PROMPT_CONVENTIONS.md`.

---

## 1. Cover / Metadata

| Field | Value |
| --- | --- |
| **Title** | Microcosm — Rules for AI Agents |
| **Version** | 1.0.0 |
| **Date** | 2026-12-07 |

This file supersedes the process parts of `docs/AGENT.md` (rules R0–R12 remain valid; this document adds the branch model, TDD, commit and verification rules). Where the two disagree on process, **this file wins**; where they disagree on design, `docs/GDD.md` wins.

---

## 2. Branch model

```
master   ← release only, no direct pushes, protected
  ↑  (release PR, human-approved)
dev      ← integration branch, PR target for every prompt
  ↑  (PR, human-approved)
feat/P0NN-short-name   ← one branch per prompt
```

- **`master`** is release-only. Nobody — human or agent — commits or pushes directly to it. It advances only when a release PR from `dev` is approved.
- **`dev`** is the integration branch and the base for every prompt branch. PRs from `feat/*` target `dev`, not `master`.
- **`feat/P0NN-short-name`** is cut from `dev` for exactly one prompt (e.g. `feat/P067-docs`, `feat/P068-camera-framing`). A fix stacked on a parent prompt uses its own branch: `fix/P0NN-short-name`.
- **One logical change per branch.** If a branch fixes a bug and refactors an unrelated module, split it.
- Delete the branch after merge (the human does this; the agent does not).
- `dev` does not exist yet in this repository (bootstrap pending). Until the human creates it, treat the default branch as integration and **still do not push**; open the PR against `dev` once it exists.

---

## 3. TDD is mandatory for new code

- **New code:** write the failing test first, run it, **paste the red output**, then implement until green. The report must show the red → green sequence.
- **Legacy code:** accepted as *test-after*. If a prompt touches an untested module, add tests for the behaviour you change in the same commit.
- **Never** weaken, skip or delete an existing assertion to make a suite pass. If a rule genuinely changed, change the test explicitly and say so in the report.
- Test commands: `npx vitest run` (or `npm test`) and `npm run build`. Both must exit 0 before a prompt is reported complete.
- jsdom is opt-in per test file (`// @vitest-environment jsdom`); the default environment is Node.

---

## 4. Commits

- **Atomic:** one prompt = one commit containing its code, its tests and its documentation. Unrelated housekeeping gets its own commit.
- **Conventional Commits**, with the prompt tag: `type(area): description (P0NN)`.
  - `type`: `feat`, `fix`, `docs`, `chore`, `refactor`, `perf`, `test`, `style`, `balance`.
  - `area`: `sim`, `render`, `ui`, `core`, `world`, `data`, `docs`, `repo`, `hud`, `cards`…
  - Example: `fix(hud): restore pointer-events on HUD panels (P066-fix)`.
- Never amend, rebase or rewrite a commit the human has already seen or merged.
- Never add `Co-Authored-By` or AI-attribution trailers unless the human asks for them.

---

## 5. Git operations an agent may not perform

- **Do not push.** Not to `master`, not to `dev`, not to a feature branch.
- **Do not merge.** Not locally, not through a PR, not with `--no-ff`, not automatically.
- **Do not open a release PR or tag a release.**
- **Do not force-push, reset, clean, or `git checkout --` over uncommitted work.**
- **The human approves every PR.** The agent's job ends when the commit exists and the report is written.

---

## 6. Scope discipline

- **Do not modify files outside the prompt's scope.** The prompt lists the files it may touch; anything else is out of scope.
- If you believe an out-of-scope file must change, **stop and ask in the mandatory report**. Do not make the change "while you are there".
- If you spot a bug outside scope, report it (and optionally log it in `docs/ROADMAP.md` §7); do not fix it in the same PR.
- Do not refactor, reformat or "improve" code you were not asked to touch.
- Do not add, rename or remove files in `docs/` unless the prompt asks for it.

---

## 7. Do not overwrite human changes

- Before editing, read the file. If it contains edits you did not make (uncommitted work, a newer human revision, a conflicting branch), **stop and report**.
- Do not resolve conflicts by picking "ours" or "theirs" wholesale; report the conflict.
- Do not revert a human commit, and do not revert your own passing change to make a later check green.

---

## 8. Do not delete code without checking dependencies

Before removing a symbol, file, CSS rule or asset:

1. Search for its usages (`rg`/grep for imports, call sites, selectors, `data-*` hooks).
2. Confirm nothing references it.
3. **Paste the search result in the report** as evidence.

If it is still referenced, keep it and report the conflict. "Looks unused" is not evidence.

---

## 9. Dependencies

- **Runtime dependencies stay empty.** `dependencies` in `package.json` must remain `{}`; a runtime dependency requires explicit human approval and a recorded justification.
- **Dev dependencies need a one-line justification in the commit body** (e.g. `@types/node` for `node:fs` in the pointer-events test).
- Do not swap the package manager. npm is canonical; never commit a `pnpm-lock.yaml` or `yarn.lock`.
- Do not install anything globally.

---

## 10. Verification must use real input

- A UI change is verified with a **real mouse click / real key press** on a real browser surface, not with `dispatchEvent` alone.
- `dispatchEvent` (or a synthetic `el.click()`) proves only that a handler runs; it does **not** prove the element is hit-testable, visible, or reachable. **P064 and P066 both passed `dispatchEvent` while the real UI was dead** — that is why this rule exists.
- For pointer work, confirm hit-testing first (`document.elementFromPoint(x, y)` must return the button) and then dispatch real input.
- If real input is impossible on the available surface (hidden preview tab, no browser), **say so explicitly** and mark the item as "not verified with real input". Never claim a real click you did not perform.
- If the UI cannot be seen, say the layout is unverified; do not describe how it "looks".

---

## 11. Do not fabricate results

- **Run the tests and paste the output.** Never write a test count you did not observe.
- Never claim a command passed that you did not run, or that you ran before your last edit.
- Report failures, skipped checks and blocked steps as such. An honest "not verified" is correct; an invented pass is a violation.
- When filtering output through a pipe, preserve the exit status (`set -o pipefail`) so a failure is not hidden.

---

## 12. Documentation ships with the change

- **R11:** after committing a prompt, update `docs/ROADMAP.md` in the same commit — mark the prompt ✅ with its hash, or add its row.
- A prompt that changes a documented mechanic updates `docs/GDD.md` in the same commit, or opens a follow-up in `docs/OPEN_QUESTIONS.md`.
- Balance numbers live in `src/core/config.ts` and are mirrored in GDD §25.
- Keep `CHANGELOG.md` `[Unreleased]` current: one line per user-visible change, with the prompt ID and hash.

---

## 13. Mandatory report

Every prompt ends with the block defined in **docs/PROMPT_CONVENTIONS.md**. At minimum:

```text
REPORT (mandatory):
- Prompt worked on: P0NN (title)
- Status: ✅ complete / 🚧 partial / ❌ blocked
- Acceptance criteria satisfied: [every VERIFY item with pass/fail]
- Tests run: [command + real output, including the red step for new code]
- Real-input verification: [what was clicked/typed, on which surface, or "not verified"]
- Files changed: [git diff --stat]
- Commit: [hash] — [message]
- Push: not performed (agents never push)
- Pending work carried to the next prompt: [list]
- Next recommended prompt according to ROADMAP v0.4.0: P0YY (title)
- Blocked by: [nothing / dependencies / question for the human]
```

A report that omits the diff stat, the test output or the real-input note is incomplete.

---

## 14. Language

| Surface | Language |
| --- | --- |
| Documentation in `docs/` | English |
| Code identifiers (variables, functions, types, files) | English |
| Comments in code | May be Spanish (the author's preference) |
| Commit messages | English |

---

## 15. Escalation

- If two rules conflict, prefer the one that **preserves user-visible behaviour and save compatibility**, and report the conflict.
- If a rule blocks the task, **report and stop**; do not silently override it.
- If the prompt is ambiguous, list the ambiguities and ask before proceeding.

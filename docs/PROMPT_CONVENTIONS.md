# Prompt Conventions

This document defines the rules every prompt passed to an AI agent must follow, and the format every agent report must use. The process rules live in **AGENTS.md** at the repository root; this file covers the prompt and report contract.

## Every prompt must

- Read `AGENTS.md` and `docs/ROADMAP.md` before starting, to identify which prompt ID it is working on and which milestone it belongs to.
- List the exact files to create or modify. Do not touch other files.
- State its dependencies (the prompts that must be merged first).
- Include a VERIFY section with pass/fail items.
- Include a COMMIT BLOCK that commits on the prompt branch and reports the commit hash. **Agents do not push and do not merge**; the human pushes and approves the PR.

## Every agent report must end with this block

```text
REPORT (mandatory):
- Prompt worked on: P0XX (title)
- Status: ✅ complete / 🚧 partial / ❌ blocked
- Acceptance criteria satisfied: [list every item from the prompt's VERIFY section with pass/fail]
- Tests run: [list each test command and its result, including the failing run for new code]
- Real-input verification: [what was clicked or typed, on which surface, or "not verified with real input"]
- Files changed: [git diff --stat output]
- Commit: [hash] — [message]
- Push: not performed (agents never push)
- Pending work or tasks carried to the next prompt: [list]
- Next recommended prompt according to ROADMAP v0.4.0: P0YY (title), assuming its dependencies are met.
- Blocked by: [nothing / dependencies / question for the human]
```

## Why

Traceability. Every prompt ends with a record of what was done, what was verified, and what comes next. Without it, the project drifts from the roadmap and the human cannot audit progress.

## Rules for the human

- One prompt = one branch (`feat/P0NN-short-name`) and one atomic commit (except when explicitly allowed to combine).
- Never skip the COMMIT BLOCK.
- Never let the agent commit "do not commit" prompts.
- The human pushes, reviews, approves and merges every PR. No auto-merges.
- If a report claims a real click that was not performed, or a test run that did not happen, the report is invalid: ask for the raw output.

## Rules for the agent

- **TDD** for new code: test first (red), then implement (green). Legacy code is accepted as test-after.
- **Do not push, do not merge.**
- **Do not overwrite human changes.** Stop and report them.
- **Do not delete code** without grepping for its imports/usages and pasting the result.
- **Do not invent results.** Run the tests and paste the output; report blocked checks as blocked.

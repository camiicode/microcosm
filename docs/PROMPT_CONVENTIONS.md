# Prompt Conventions

This document defines the rules every prompt passed to an AI agent must follow, and the format every agent report must use.

## Every prompt must

- Read docs/ROADMAP.md before starting, to identify which prompt ID it is working on.
- List the exact files to create or modify. Do not touch other files.
- Include a VERIFY section with pass/fail items.
- End with a COMMIT BLOCK that commits, pushes, and reports the commit hash and push output.

## Every agent report must end with this block

```text
REPORT (mandatory):
- Prompt worked on: P0XX (title)
- Status: ✅ complete / 🚧 partial / ❌ blocked
- Acceptance criteria satisfied: [list every item from the prompt's VERIFY section with pass/fail]
- Tests run: [list each test command and its result]
- Files changed: [git diff --stat output]
- Commit: [hash] — [message]
- Push: [output]
- Pending work or tasks carried to the next prompt: [list]
- Next recommended prompt according to ROADMAP v0.3.0: P0YY (title), assuming its dependencies are met.
- Blocked by: [nothing / dependencies / question for the human]
```

## Why

Traceability. Every prompt ends with a record of what was done, what was verified, and what comes next. Without it, the project drifts from the roadmap and the human cannot audit progress.

## Rules for the human

- One prompt = one commit (except when explicitly allowed to combine).
- Never skip the COMMIT BLOCK.
- Never let the agent commit "do not commit" prompts.

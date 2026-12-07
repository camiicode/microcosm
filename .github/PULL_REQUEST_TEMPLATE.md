## Prompt ID

<!-- e.g. P067-docs -->

## What

<!-- One paragraph: what this PR changes. -->

## Why

<!-- The roadmap prompt, GDD section, or bug that motivates it. -->

## Scope (files touched)

<!-- Paste `git diff --stat`. Anything outside the prompt's file list must be justified below. -->

## Verification

### Tests

<!-- Command and result, e.g. `npx vitest run` -> 328 passed, exit 0. Include the failing (red) run for new tests. -->

### Real-input check

<!-- What was clicked or typed, on which browser surface. `dispatchEvent` alone does not count. Write "not verified with real input" if it was impossible. -->

## Screenshots (if UI)

<!-- Before/after, at the reference 1280x900. -->

## Checklist

- [ ] TDD: the test was written first and failed before the implementation (red → green)
- [ ] Atomic commit: one prompt, one commit, Conventional Commits with `(P0NN)`
- [ ] Docs updated: `docs/ROADMAP.md` row marked ✅ with hash; GDD/CHANGELOG if the change is user-visible
- [ ] Scope respected: only the files named by the prompt
- [ ] No human changes overwritten; every deleted symbol was grepped for usages
- [ ] No new runtime dependency; any dev dependency is justified in the commit body
- [ ] `npx vitest run` and `npm run build` both exit 0

# Security Audit — Microcosm

Date: 2026-12-22
Prompt: P067-sec
Scope: investigation only. No game logic, HUD, sim, world, render or cards touched.

## 1. `npm audit` (full, dev deps included)

Command: `npm audit`
Result: **6 vulnerabilities — 3 moderate, 3 critical** (audit metadata: 0 info, 0 low, 0 high).

| Advisory ID(s) | Package | Severity | Runtime / Dev | Fixed version | Action taken |
| --- | --- | --- | --- | --- | --- |
| GHSA-82fw-gwwq-j7x9, GHSA-qxg6-89mg-rqv8 | @vitest/mocker | moderate | Dev | vitest 5.1.2 | Patched in P067-sec-bump (see §7) |
| GHSA-67mh-4wv8-2f99 | esbuild | moderate | Dev | vite 8.4.5 | Patched in P067-sec-bump (see §7) |
| GHSA-5gmw-xhrv-c9v3, GHSA-85c8-ppgw-ccpr | tinypool | critical | Dev | vitest 5.1.2 | Patched in P067-sec-bump (see §7) |
| GHSA-4w7w-66w2-5vf9, GHSA-v6wh-96g9-6wx3, GHSA-698v-4r3x-3vcv, GHSA-r825-w8mm-5pxw, GHSA-587h-7wmj-h5pm, GHSA-9jrq-w75r-8gcw, GHSA-rq7h-c2jc-7f22, GHSA-fx2h-pf6j-xcff, GHSA-p4f5-76q4-ffq7 | vite | critical (max) | Dev | vite 8.4.5 | Patched in P067-sec-bump (see §7) |
| (transitive via vite) | vite-node | moderate | Dev | vitest 5.1.2 | Patched in P067-sec-bump (see §7) |
| GHSA-5xrq-8626-4rwp, GHSA-82fw-gwwq-j7x9 | vitest | critical (max) | Dev | vitest 5.1.2 | Patched in P067-sec-bump (see §7) |

Note: `@vitest/mocker`, `tinypool`, `vite-node` and `vitest` are transitive through `vitest`; `esbuild` is transitive through `vite`.

## 2. `npm audit --production` (runtime deps only)

Command: `npm audit --production`
Result: **found 0 vulnerabilities**.

Rationale: `package.json` has no `dependencies` (zero runtime dependency principle). All advisories are in devDependencies (vitest, vite and their transitive deps). No runtime dependency was added or upgraded.

## 3. Fix policy applied

- No `npm audit fix` and no `npm audit fix --force` was run.
- Every available fix is a **major** version bump (vitest 2.1.9 → 5.1.2, vite 5.4.21 → 8.4.5). Per project rules, major bumps are not applied here; they are proposed as a separate prompt.
- Dev-dependency patch/minor bumps: none available in this audit.
- Runtime dependencies: none present; no change made.

## 4. PR #1 (dependabot) investigation

- PR: #1 "chore(deps): bump the npm_and_yarn group across 1 directory with 3 updates" (OPEN, author dependabot).
- Failing check: `test-and-build (20.x)` — FAIL (24s).
- Root cause: `TypeError: Map.groupBy is not a function` thrown by the vitest reporter while running under Node 20.x. `Map.groupBy` is not available in Node 20 (added in Node 21+). The PR upgrades vitest to 5.1.2 / vite to 8.4.5, whose reporter uses `Map.groupBy`. CI pins Node 20.x in `.github/workflows/ci.yml`.
- Additional risk: major version upgrades (vite 5 → 8, vitest 2 → 5) may break build/test APIs; not verified locally because installing them is out of scope for this prompt.
- Fix decision: NOT applied here (major bump + CI Node change). Proposed follow-up: a dedicated prompt to upgrade dev deps and bump CI Node to 22.x/24.x, with full test + build verification. `.github/workflows/ci.yml` is out of scope for P067-sec.
- Local baseline on current deps: `npx vitest run` → 49 files passed, 348 tests passed, 3 skipped (exit 0). `npm run build` → exit 0.

## 5. Repo state audit (local vs remote)

- Local branch: `master`, ahead of `origin/master` by 9 commits.
- `origin/master` tip: `241aa84` (P063-d). Local `master` tip: `d03601f` (P067-arbol).
- Commits P064 (`f32a114`), P064-fix (`9f0a5bc`), P065 (`e4160db`), P066 (`23cc9e0`), P066-fix (`6ea7437`), P067-docs (`41d66a9`), P067-arbol (`d03601f`) exist locally on `master` only; `git cat-file -t` confirms each object exists locally; `git branch --contains` shows only `master`.
- `origin/dev` tip is also `241aa84` (same as origin/master). No `dev` branch exists locally.
- No `feat/P0NN-*` branch exists locally or remotely.
- No push, merge, rebase or force was performed. Human decides whether to push local master.
- Uncommitted local changes present and left untouched: modified `.gitignore`, untracked `docs/design/skill-tree-target.png`, `reporte-agente.md`, `reporte-repo.md`.

## 6. Answered questions

- Are P064–P067 commits in local master? Yes.
- In origin/master? No.
- In another branch? No (only local master).
- Dangling? No (reachable from master).
- Unpushed local master ahead of origin/master? Yes, by 9 commits.
- Is there a dev branch? Remote only (`origin/dev`), at `241aa84`.
- Is there a feat/P0NN-* branch? No.

## 7. Dev-dependency bump (P067-sec-bump)

Applied: vitest 2.1.9 → 5.1.2, vite 5.4.21 → 8.4.5 (and transitive @vitest/*, vite-node, esbuild, tinypool). `npm audit` and `npm audit --production` both report 0 vulnerabilities. CI Node bumped 20.x → 22.x to satisfy vitest 5 (`Map.groupBy`).

Verification: `npx vitest run` → 49 files passed, 348 tests passed, 3 skipped (exit 0). `npm run build` → exit 0.

Note: the sync CPU-heavy determinism test in `src/world/__tests__/generator.determinism.test.ts` now exceeds vitest 5's enforced 5 s timeout; `testTimeout` raised to 60000 ms in `vite.config.ts` (config only, no test or src change).

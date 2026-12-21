# YouTube Factory — Rename + Flat Layout — Design

**Date:** 2026-12-21
**Status:** Approved and implemented

## Intent and why

The shared multi-channel dashboard lives in its own folder at the highest level of
`<repo>\`, next to the channel projects (`pumper-papst`,
`wissens-walter`). The human wants the factory's components visible at first glance:
the factory folder is named `youtube-factory` throughout and the `src/` level is dropped
so every component folder sits at the factory root.

## Goals

- Factory folder named `youtube-factory/`; all code, config, tests, page strings,
  READMEs, scripts and docs refer to `youtube-factory` / "YouTube Factory".
- Factory layout flattened — `channels/ cli/ comments/ dashboard/ promo/ stats/ youtube/`
  plus `paths.ts` and `smoke.test.ts` directly in `youtube-factory/` (no `src/`).
- Top-level workspace keeps the channels as siblings: `youtube-factory/`,
  `pumper-papst/`, `wissens-walter/`.
- Channel projects keep working: their imports/shim/scripts point at
  `../../../youtube-factory/<area>/...` and `../youtube-factory/cli/dashboard.ts`.
- All factory tests + `tsc --noEmit` pass; pumper-papst `tsc` and affected tests pass;
  channel discovery still finds both channels.

## Non-goals

- Monorepo / `channels/` / `packages/` layout (separate draft spec at
  `docs/superpowers/specs/2026-12-21-monorepo-restructure-design.md`), npm workspaces,
  moving channel pipelines.
- Changing any dashboard/stats/comment behaviour, secrets handling or git history.

## Approaches considered

- **A (chosen):** rename the factory folder and move everything from `src/` up to the
  factory root; update the few root-sensitive paths (`FACTORY_ROOT`, tsconfig/vitest
  includes, npm scripts, spawned CLI paths in tests, channel-project imports).
- **B (rejected):** keep `src/` and add top-level grouping folders — more nesting, not
  the requested overview.

## What changed

- `channels/config.ts`: `FACTORY_ROOT = resolve(import.meta.dirname, '..')` (was `../..`).
- `package.json`: name `youtube-factory`, description "YouTube Factory — ...", scripts
  `tsx cli/dashboard.ts` and `tsx cli/youtube-auth.ts`.
- `tsconfig.json`: include `**/*.ts`, exclude `node_modules`, `.secrets`, `.cache`.
- `vitest.config.ts`: include `**/*.test.ts`, exclude `node_modules/**`, `.cache/**`,
  `.secrets/**`.
- `dashboard/page.html`: title, eyebrow and fatal message use "YouTube Factory" /
  `youtube-factory`.
- Tests: `cli/*.test.ts` spawn `cli/...`; discover/integration fixtures use
  `youtube-factory` as the factory folder name.
- pumper-papst: 9 import/shim lines and the `dashboard` script repointed to
  `../../../youtube-factory/` and `../youtube-factory/cli/dashboard.ts`.
- wissens-walter: `dashboard` script repointed to `../youtube-factory/cli/dashboard.ts`.
- README + factory spec/plan + workspace draft spec: naming replaced.
- Memory: YouTube Factory entry added.

## Verification

- `youtube-factory`: `npx tsc --noEmit` exit 0; `npx vitest run` 23 files / 133 tests pass.
- `pumper-papst`: `npx tsc --noEmit` exit 0; `vitest run src/promo src/stats/success.test.ts`
  11 files / 60 tests pass.
- `discoverChannels()` from the factory returns `pumper-papst`, `wissens-walter`, no errors.
- Running `../youtube-factory/cli/dashboard.ts --channel nope --no-open` from both channel
  projects reports both known channels (delegation + discovery work from channel cwd).

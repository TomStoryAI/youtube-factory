# ADR-0001: One monorepo with npm workspaces

- **Status:** accepted (retrospective)
- **Date:** 2026-12-21
- **Context:** Channels, shared factory code, wikis and agent tooling lived in separate folders and
  repositories; shared code was copied between channels and `node_modules` was linked with
  Windows junctions. Cross-cutting changes (e.g. a security fix in token handling) had to be
  repeated per copy.
- **Decision:** keep everything in one repository (`channels/<slug>/`, `packages/platforms/`,
  `apps/dashboard/`, `wiki/`, `.claude/`, `docs/`) with npm workspaces and a single root lockfile
  and `node_modules`. One `npm install`, one `npm run check`.
- **Consequences:** shared changes are atomic across code, tests and docs; CI runs one command for
  everything; history and review happen in one place. Trade-off: large monorepo clone; workspace
  dependency hoisting must stay compatible with native deps (Remotion, sharp, playwright-core),
  verified in CI on Linux and Windows.
- **Alternatives considered:** separate repositories per channel (duplication, coordination cost);
  npm workspaces only for `apps/`+`packages/` with standalone channel installs (three installs and
  junction-like friction for contributors).

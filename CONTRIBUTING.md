# Contributing

## Setup

Requirements: Node 22 (see `.nvmrc`), npm 10+, ffmpeg/ffprobe on `PATH` for episode builds.

```bash
npm install
npm run check      # typecheck + lint + tests (incl. hook tests) + wiki:check
npm run dashboard  # http://127.0.0.1:4317
```

## Workspace layout

- `apps/dashboard` — local dashboard app.
- `packages/platforms` — shared library (channel/upload tools, channel discovery, stats,
  comments, YouTube OAuth).
- `packages/pipeline` — shared episode pipeline (schema, plan, timeline, audio, captions, QA,
  generic CLIs and helper tools); channels bind it through `pipeline.config.ts`.
- `channels/<slug>` — channel projects (Remotion look, channel-specific features, content);
  scripts run inside the channel folder.
- `wiki/` and `channels/<slug>/docs/wiki/` — OKF-v0.3 knowledge bundles.

## How changes are made

1. **Spec first** for non-trivial changes: `docs/superpowers/specs/YYYY-MM-DD-<topic>-design.md`.
2. **Plan**: `docs/superpowers/plans/YYYY-MM-DD-<topic>.md`, bite-sized tasks with tests.
3. **TDD**: write the failing test, watch it fail, implement, watch it pass.
4. **Keep `npm run check` green** in every commit.
5. **Wiki**: record shared learnings in `wiki/<page>.md` + `wiki/log.md`, channel-specific ones in
   `channels/<slug>/docs/wiki/` + its `log.md`. Rules: `.claude/rules/wiki.md`.
6. **ADRs** for architecture decisions: `docs/architecture/decisions/`.
7. **Human gates** apply to channel production (G1–G5); do not bypass them.

## Secrets & data hygiene

Never commit `.secrets/`, tokens, Chrome profiles, real comment ledgers, scraped third-party
snapshots, raw shot images or final MP4s. See `SECURITY.md` and `.claude/rules/secrets.md`.

## Pull requests

Use the PR template and make sure CI (Linux + Windows) is green. Before pushing from Claude Code,
run the security review and record the audit with
`node .claude/hooks/security-audit-gate.mjs --pass`.

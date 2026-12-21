# ADR-0003: Local-first, single-operator architecture

- **Status:** accepted
- **Date:** 2026-12-21
- **Context:** One operator runs several channels from one machine. A hosted service would add
  authentication, hosting cost, secret storage in the cloud and latency for data that already
  exists locally (configs, ledgers, media, Chrome sessions).
- **Decision:** the dashboard and all tooling run locally on `127.0.0.1`, read state from files
  in the repo, call platform APIs directly with locally stored tokens, and drive browser
  automation through local Chrome profiles. No database, no backend, no user accounts.
- **Consequences:** zero infrastructure cost and full data control; the security model is the
  localhost hardening in `apps/dashboard` and gitignored secrets. Trade-off: not multi-user or
  remote-accessible; state is machine-bound and backups are manual.
- **Alternatives considered:** hosted web dashboard with OAuth login (much larger attack surface,
  costs, and duplicated state); Electron desktop app (packaging overhead without benefit over a
  local browser tab).

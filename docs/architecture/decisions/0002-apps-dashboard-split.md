# ADR-0002: Dashboard as its own app, shared logic in packages/factory

- **Status:** superseded by ADR-0008 for the package name (`packages/factory` became
  `packages/platforms`); the dashboard/library split remains in force
- **Date:** 2026-12-21
- **Context:** The dashboard HTTP server, its page and its CLI lived inside `packages/factory`
  next to the library code (collectors, comments, OAuth) that channels also import. The README
  and module layout made it hard to see what is a runnable app versus a shared library.
- **Decision:** `apps/dashboard` (`@youtube-factory/dashboard`) owns the HTTP server, web UI
  (`page.html`, `page.css`, `page.js`), CLI and dashboard tests. `packages/factory`
  (`@youtube-factory/factory`) remains the shared library and is imported via subpath exports
  (`@youtube-factory/factory/<module>`). The dashboard depends on the library, never the reverse.
- **Consequences:** a clear app/library boundary, smaller mental model for newcomers, and a
  natural place for dashboard-specific security controls (Host/Origin checks, CSP, headers).
  Trade-off: one more workspace and a subpath-exports contract to maintain.
- **Alternatives considered:** keep dashboard under `packages/factory/dashboard` (already had a
  folder but no package boundary); move stats/comments into the dashboard (breaks channel CLIs
  that import them).

# ADR-0008: Platforms package and channel template

- **Status:** accepted
- **Date:** 2026-12-22
- **Context:** The shared library `packages/factory` held channel discovery, stats collectors,
  comments, promo history and YouTube OAuth, while the YouTube/Instagram/TikTok upload tools
  lived in `packages/pipeline/tools`. The `factory` name did not say what it owned and the
  pipeline package still contained platform upload tools. Channel creation was manual copy
  work and `channel.json` relied on a Wissens-Walter default. Package names and import
  directions were not enforced, so boundaries drifted.
- **Decision:** rename `packages/factory` to `packages/platforms`
  (`@youtube-factory/platforms`) and move all platform code there: channel config/CLI,
  YouTube/Instagram/TikTok upload tools and the shared Instagram/promo/stats features from
  Pumper Papst. `packages/pipeline` stays channel- and platform-agnostic (`pipeline` imports
  neither `platforms` nor channels; `platforms` may import `pipeline`; dashboard and channels
  may import both). Add a neutral shared look, `templates/channel/` and
  `npm run channel:new -- <slug> "<Name>"` to create a renderable sample channel without
  accounts, and enforce the import/name boundaries with tests. This supersedes the package
  naming in ADR-0002: the dashboard split stays, but `packages/factory`
  (`@youtube-factory/factory`) becomes `packages/platforms` (`@youtube-factory/platforms`).
- **Consequences:** platform concerns have one obvious home and upload tools no longer live in
  the episode pipeline; a new channel can be generated and proven in CI. Trade-off: one
  migration touching imports, scripts, docs and the lockfile, and shared packages must keep
  their dependency directions clean (checked by a test). Local secrets in
  `packages/factory/.secrets` must be moved manually to `packages/platforms/.secrets` by the
  owner.
- **Alternatives considered:** patch release bugs only (leaves boundaries unclear); split into
  two repositories, framework and channels (release/versioning overhead, splits shared wiki);
  keep `packages/factory` name (hides platform ownership); generator that copies a real channel
  (leaks brand content and looks).

# YouTube Factory — Channel Boundaries — Design

**Date:** 2026-12-22
**Status:** Draft (awaiting human approval)

## Intent and why

YouTube Factory should make a new channel cheap: one command creates a channel that renders a
sample video without any accounts, while the existing channels keep their look and behaviour.
Today three release bugs get in the way of that, and the code boundaries between shared
packages and channels are unclear: `packages/factory` mixes platform integrations with
channel-facing tooling, `packages/pipeline` contains upload tools that belong to platforms, and
shared features still live inside Pumper Papst.

## Approaches considered

- **Option A — patch only.** Fix the three release bugs (channel resolution, `%TEMP%` profile
  paths, Remotion resolution after a normal install) and stop.  Low risk and fast, but the
  unclear package boundaries stay: `pipeline` still owns upload tools, platform code still sits
  in the channel package, and adding a channel remains manual copy work. Rejected.
- **Option B — reshape inside one repo (chosen).** Keep one repository and one root install,
  fix the release bugs first, then make the boundaries explicit: rename `packages/factory` to
  `packages/platforms`, move all platform/upload code there, keep `pipeline` free of platform
  and channel imports, extract a neutral shared look, add `templates/channel/` plus
  `npm run channel:new`, and enforce the boundaries with tests in CI. The real channels stay in
  the repo as examples. This fixes the unclear boundaries without the cost of maintaining two
  repositories.
- **Option C — split into two repos.** One repo for the shared framework (`pipeline` +
  `platforms` + template) and one repo for the actual channels. It isolates channels from the
  framework, but requires versioned package releases, cross-repo changes for shared fixes,
  duplicated CI/setup and splitting the shared wiki. Rejected: the monorepo already gives
  atomic changes and a single `npm check`, and the problem is package boundaries, not the repo
  count.

## Decision

Adopt **Option B**. Existing channels stay in the repository as examples. Work is split into
four phases:

1. **Phase 1 — release bugs.** Channel resolution from `cwd`/`CHANNEL` with no hardcoded
   default; upload tools stop on channel/account mismatches; `%TEMP%` and other `%NAME%`
   variables expand in Chrome profile paths; one Remotion CLI resolver works from a normal
   root install and honours `renderEntry`, `compositionId` and `format.maxEpisodeSec`.
2. **Phase 2 — clear boundaries.** `packages/platforms` (`@youtube-factory/platforms`)
   replaces `packages/factory`; platform/upload tools, Instagram/promo/stats features move
   there; `pipeline` imports neither `platforms` nor channels; one shared wiki check; tests
   fail on forbidden imports and real channel names in shared code.
3. **Phase 3 — creating a channel.** A neutral shared look in `packages/pipeline/look/`, a
   template in `templates/channel/`, and `npm run channel:new -- <slug> "<Name>"` that creates
   a channel, neutral assets and a 4-second `dry-run` sample. CI proves the flow with
   `npm run test:new-channel`.
4. **Phase 4 — documentation.** A newcomer path in the README, a neutral episode-factory skill
   with human gates G1–G5, and moving channel-specific wiki pages out of the shared wiki.

## Boundaries

- `pipeline` imports neither `platforms` nor any channel.
- `platforms` may import `pipeline`.
- The dashboard and channels may import both.
- Channel TypeScript imports shared code via package subpath exports, not relative
  `../../packages/` paths.
- Shared non-test code does not mention real channel names or brand strings.

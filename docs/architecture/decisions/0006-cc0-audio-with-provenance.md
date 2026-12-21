# ADR-0006: CC0/public-domain audio with SOURCES.md provenance

- **Status:** accepted (retrospective)
- **Date:** 2026-12-21
- **Context:** Shorts channels need music beds and sound effects that can be published on
  YouTube, Instagram and TikTok without attribution disputes or takedowns, and the public repo
  must not redistribute unlicensed material.
- **Decision:** keep a per-channel audio library (`content/library/audio/music|sfx`) with only
  CC0 or public-domain files, each documented in a `SOURCES.md` (work, author, source URL,
  license, retrieval date, processing). Per-episode copies are derived artefacts and are
  gitignored; web reference images are local-only.
- **Consequences:** clean rights story, reproducible provenance, and a small public repository.
  Trade-off: sourcing new assets requires manual license checks; the CC0 pool is limited and may
  sound generic.
- **Alternatives considered:** commercial stock libraries (cost/licence restrictions);
  platform-provided music (not downloadable for cross-posting); AI-generated audio (licensing
  and quality still evolving).

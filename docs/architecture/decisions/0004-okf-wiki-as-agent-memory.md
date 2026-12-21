# ADR-0004: OKF-v0.3 wiki bundles as the shared agent memory

- **Status:** accepted (retrospective)
- **Date:** 2026-12-21
- **Context:** Agents were re-deriving the same YouTube lessons (hooks, sound design, release
  steps, platform quirks) in every session, and knowledge was duplicated into skills and prompts.
  Long prompts and large context files wasted tokens.
- **Decision:** one shared bundle (`wiki/`) and one bundle per channel
  (`channels/<slug>/docs/wiki/`) in OKF v0.3 format: root `index.md` with frontmatter, concept
  pages with typed metadata, trust tiers and `log.md`; a machine validator
  (`npm run wiki:check`) enforces structure and links. Agents read the index first, then only the
  needed pages, and write new learnings back to the wiki instead of into prompts.
- **Consequences:** context cost drops, knowledge survives sessions and is reviewable in git.
  Trade-off: discipline is required (patch pages selectively, update `generated.at`/`status`);
  the validator is a custom script that must be kept in sync with the rules.
- **Alternatives considered:** knowledge in CLAUDE.md/AGENTS.md only (too large, bloats every
  prompt); knowledge in skills (duplicated, not discoverable by other agents).

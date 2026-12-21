# ADR-0005: Human approval gates in the production pipeline

- **Status:** accepted (retrospective)
- **Date:** 2026-12-21
- **Context:** Publishing is public, agents can make confident mistakes (wrong look, wrong voice,
  bad hook), and platform terms require human involvement for account actions.
- **Decision:** the episode pipeline stops at explicit human gates: G1 script/look/characters,
  G2 images, G3 voice, G4 final cut + QA report, G5 upload. Promo comments default to
  `requireApproval: true`; account creation and captcha/SMS verification are manual. A single
  human "go" at G5 releases all connected platforms.
- **Consequences:** the operator keeps editorial control and legal responsibility; mistakes are
  caught before spending API credits on uploads. Trade-off: throughput is bounded by human
  availability and gates rely on skill/rule discipline rather than hard code locks.
- **Alternatives considered:** fully automated publishing (unacceptable brand and ToS risk);
  per-platform approval prompts (slower, no extra safety over one explicit go).

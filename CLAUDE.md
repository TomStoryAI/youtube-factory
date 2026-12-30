# CLAUDE.md

@AGENTS.md

## Claude Code specifics

- `.claude/rules/manager.md` has no path scope on purpose: the owner's highest order loads in every session.
- Rules live in `.claude/rules/` (`channels.md`, `factory.md`, `git-push.md`, `manager.md`, `secrets.md`,
  `wiki.md`); they are loaded by path scope.
- Project skills: `viral-film` (the manager's fixed pipeline, `npm run viral`),
  `episode-factory` (channel-neutral episode production with gates G1–G5),
  `stupid-what-if-episode` (drawn comedy episodes written as data, no animation code),
  `pumper-papst-factory` (Pumper Papst episode rules from script to QA-passing MP4) and
  `pumper-papst-promo` (channel-voice comment promotion). All defer to `wiki/` for learnings.
- A `PreToolUse` hook (`.claude/hooks/security-audit-gate.mjs`) blocks `git push` until a passed
  security audit is recorded for the current `HEAD`:
  `node .claude/hooks/security-audit-gate.mjs --pass` after running the `security-review` skill.
  Hook tests: `npm run test:hooks`.
- Long design work follows the spec → plan → execute flow; specs are in `docs/superpowers/specs/`,
  plans in `docs/superpowers/plans/`.

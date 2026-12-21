# CLAUDE.md

@AGENTS.md

## Claude Code specifics

- Rules live in `.claude/rules/` (`channels.md`, `factory.md`, `git-push.md`, `secrets.md`,
  `wiki.md`); they are loaded by path scope.
- Project skills: `pumper-papst-factory` (episode production from script to QA-passing MP4) and
  `pumper-papst-promo` (channel-voice comment promotion). Both defer to `wiki/` for learnings.
- A `PreToolUse` hook (`.claude/hooks/security-audit-gate.mjs`) blocks `git push` until a passed
  security audit is recorded for the current `HEAD`:
  `node .claude/hooks/security-audit-gate.mjs --pass` after running the `security-review` skill.
  Hook tests: `npm run test:hooks`.
- Long design work follows the spec → plan → execute flow; specs are in `docs/superpowers/specs/`,
  plans in `docs/superpowers/plans/`.

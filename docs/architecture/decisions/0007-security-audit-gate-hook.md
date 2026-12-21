# ADR-0007: Pre-push security audit gate as a Claude Code hook

- **Status:** accepted (retrospective)
- **Date:** 2026-12-21
- **Context:** An agent session repeatedly commits and pushes; a rushed push could leak secrets,
  tokens or personal data that were never committed before. A written rule alone is easy to skip.
- **Decision:** a `PreToolUse` hook (`.claude/hooks/security-audit-gate.mjs`) inspects Bash and
  PowerShell commands, detects `git push` (including wrappers, subshells, command substitution,
  aliases and `xargs`), and denies the call unless a marker for the current `HEAD` SHA exists in
  the git dir. The workflow: run the security review, fix findings, run tests, record `--pass`.
  Any new commit invalidates the marker. The command parser is covered by unit tests.
- **Consequences:** every push through Claude Code is tied to a reviewed commit; the marker is
  local and never committed. Trade-off: the hook is a workflow guard, not a sandbox (manual
  terminal pushes and other tools are not intercepted); shell parsing can never be exhaustive,
  so the parser is hardened and tested instead of assuming one syntax.
- **Alternatives considered:** server-side branch protection only (no local secret review step);
  pre-commit hooks with husky (no control over whether an agent actually reviews); CI secret scans
  alone (detect leaks after push, public repos expose them immediately).

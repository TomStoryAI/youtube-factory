# Security Audit Gate (PreToolUse hook)

`.claude/settings.json` registers a `PreToolUse` hook on `Bash|PowerShell` that
intercepts every `git push` (also compound commands like `git add ... && git
push`) and **denies it** until a security audit is recorded for the current
`HEAD`.

## Workflow

1. Push attempt is blocked with instructions.
2. Run the `security-review` skill on the outgoing changes.
3. Fix confirmed findings, run `npm test`, commit. If `HEAD` changed, re-run the
   review on the final `HEAD`.
4. Record the passed audit for the current `HEAD`:

   ```bash
   node .claude/hooks/security-audit-gate.mjs --pass
   ```

5. Retry `git push` — it goes through for this `HEAD`.

The marker is stored in the git dir (`<git-dir>/security-audit.json`), never
committed, and bound to the `HEAD` SHA: any new commit or amend invalidates it
automatically. Each worktree has its own git dir, so each worktree must be
audited separately.

## Helper commands

| Command | Purpose |
|---|---|
| `node .claude/hooks/security-audit-gate.mjs --status` | Show whether current HEAD is audited |
| `node .claude/hooks/security-audit-gate.mjs --pass` | Record a passed audit for current HEAD |
| `node .claude/hooks/security-audit-gate.mjs --revoke` | Remove the marker |

Note: this hook only gates pushes executed through Claude Code's Bash or
PowerShell tools. Manual pushes typed in a terminal are not intercepted.

# Render Guard (PreToolUse hook)

`render-guard.mjs` (same matcher) **denies** commands that start `blender.exe` directly. Too many Blenders at once took
the whole computer down on 2026-12-22. `channels/pysio/tools/blender/guard.py` limits them for the whole machine; the hook
only makes sure nobody goes around it. Allowed: `kit.py ...`, `guard.py blender ...`, `guard.py check ...`.

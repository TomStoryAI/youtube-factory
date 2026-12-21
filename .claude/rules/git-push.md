# Git Push & Security-Audit-Gate

Ein `git push` aus Claude Code (Bash/PowerShell) wird von
`.claude/hooks/security-audit-gate.mjs` blockiert, bis ein bestandenes Audit für den
aktuellen `HEAD` gespeichert ist:

1. `security-review`-Skill auf die ausgehenden Änderungen anwenden.
2. Befunde fixen, `npm test`, ggf. committen (neuer `HEAD` → Audit ungültig).
3. `node .claude/hooks/security-audit-gate.mjs --pass` ausführen.
4. `git push` erneut ausführen.

Das Marker-File ist lokal (`<git-dir>/security-audit.json`) und wird nie committet.
Details: `.claude/hooks/README.md`.

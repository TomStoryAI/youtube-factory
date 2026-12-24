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

**Fertige Folgen gehen nach `main`** (User-Regel 2026-12-24: „make sure that after we built
episodes stuff gets pushed to main"): Sobald eine Folge gebaut ist (Code, Plan, Skript, Docs/Wiki
committet), wird das Ergebnis nach dem Audit-Gate nach `main` gepusht — nicht auf einem
Neben-Branch oder nur im Worktree liegen lassen.

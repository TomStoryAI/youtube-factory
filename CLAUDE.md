# CLAUDE.md — YouTube Factory Monorepo

Monorepo für YouTube-Shorts-Kanäle: `channels/<slug>/` (Kanäle),
`packages/factory/` (geteilte Factory: Dashboard, Stats, Kommentare, OAuth),
`wiki/` (geteiltes Wissen), `.claude/` (Hooks, Skills, Rules).

## Wiki zuerst (Context sparen)

Das Wiki ist das Gedächtnis dieses Repos. Lies es, bevor du Code oder lange Docs liest:

1. Öffne zuerst `wiki/index.md` — die Übersicht aller geteilten Erkenntnisse (Hooks,
   Produktion, Release, Plattformen, Formate).
2. Lies nur die Seiten, die du für die Aufgabe wirklich brauchst (Grep/Read-Ausschnitt
   statt ganzer Dateien): `wiki/context-und-token-sparen.md`.
3. Kanal-spezifisches Wissen: `channels/<slug>/docs/wiki/index.md` und
   `channels/<slug>/content/`.

## Gelerntes zurück ins Wiki

- Geteilte Erkenntnisse → `wiki/<seite>.md` + Eintrag in `wiki/log.md`.
- Kanal-spezifische Erkenntnisse → `channels/<slug>/docs/wiki/` + dortiges `log.md`.
- Nie Gelerntes in Skills oder Prompts duplizieren — Skills verweisen aufs Wiki.
- Bestehende Seiten selektiv patchen, nichts aus Vorlagen neu schreiben.
- OKF-v0.3-Format: `.claude/rules/wiki.md`; nach Wiki-Änderungen `npm run wiki:check`.

## Befehle (Repo-Root)

```bash
npm run dashboard      # Multi-Channel-Dashboard (127.0.0.1:4317)
npm run wiki:check     # OKF-v0.3-Check für alle Kanal-Wikis + wiki/
npm run typecheck      # tsc in packages/factory, pumper-papst, wissens-walter
npm run test           # vitest in packages/factory, pumper-papst, wissens-walter
npm run check          # alles
```

Kanal-Scripts und npm-Befehle immer im Kanalordner ausführen:
`cd channels/<slug> && npm run …`. Nie Secrets oder Artefakte committen:
`.claude/rules/secrets.md`. Vor `git push` das Security-Audit-Gate beachten:
`.claude/rules/git-push.md`.

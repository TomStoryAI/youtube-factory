# CLAUDE.md — YouTube Factory Monorepo

## Wiki zuerst (Context sparen)

Das Wiki ist das Gedächtnis dieses Repos. Lies es, bevor du Code oder lange Docs liest,
und lies **gezielt**:

1. Öffne zuerst `wiki/index.md` — die Übersicht aller geteilten Erkenntnisse (Hooks,
   Produktion, Release, Plattformen, Formate).
2. Lies nur die Seiten, die du für die Aufgabe wirklich brauchst (Grep/Read-Ausschnitt
   statt ganzer Dateien). Regeln für sparsames Arbeiten:
   `wiki/context-und-token-sparen.md`.
3. Kanal-spezifisches Wissen (Ton, Gags, Regeln, Entscheidungen, Bibel) liegt im
   Kanal-Wiki: `channels/<slug>/docs/wiki/index.md` und `channels/<slug>/content/`.

## Gelerntes zurück ins Wiki

- Geteilte Erkenntnisse → `wiki/<seite>.md` + Eintrag oben in `wiki/log.md`.
- Kanal-spezifische Erkenntnisse → `channels/<slug>/docs/wiki/` (+ dortiges `log.md`).
- Nie Gelerntes in Skills oder Prompts duplizieren — Skills verweisen aufs Wiki.
- Jedes Wiki-Bundle (`wiki/` und `channels/<slug>/docs/wiki/`) ist ein OKF-v0.3-Bundle:
  Root-`index.md` trägt `okf_version: "0.3"`, `title`, `description`; jede andere
  Nicht-Index-`.md` ist ein Konzept mit YAML-Frontmatter (mindestens `type`, dazu
  `title`, `description`, `tags`, `sources` mit `repo:…`-Pfaden, `generated: {by, at}`,
  `status: draft`). Unterordner-`index.md` und `log.md` haben kein Frontmatter;
  Log-Daten `## YYYY-MM-DD`, neueste oben.
- Nach Wiki-Änderungen: `npm run wiki:check` (prüft alle Kanal-Wikis und `wiki/`).
- Bestehende Seiten selektiv patchen, nichts aus Vorlagen neu schreiben.

## Aufbau

- `channels/<slug>/` — je Kanal: `channel.json`, `content/`, `episodes/`, `src/`, `tools/`,
  `docs/wiki/`. Kanal-Scripts und npm-Befehle immer im Kanalordner ausführen
  (`cd channels/pumper-papst && npm run …`).
- `packages/factory/` — geteilte Factory: Dashboard, Stats, Kommentare, YouTube/OAuth.
  Findet Kanäle unter `channels/` (jeder Ordner mit `channel.json` oder
  `channels/*/channel.json`).
- `.claude/` — Hooks (Security-Audit-Gate vor `git push`) und Skills.

## Befehle (Repo-Root)

```bash
npm run dashboard      # Multi-Channel-Dashboard (127.0.0.1:4317)
npm run wiki:check     # OKF-v0.3-Check für alle Kanal-Wikis + wiki/
npm run typecheck      # tsc in packages/factory, pumper-papst, wissens-walter
npm run test           # vitest in packages/factory, pumper-papst, wissens-walter
npm run check          # alles
```

## Regeln

- Niemals `.secrets/`, `.chrome-profiles/`, `.cache/`, `build/`, `node_modules/`,
  `archive/`, finale MP4s oder Rohbilder committen.
- Keine Tokens in HTML/JSON/Logs/Commits.
- Secrets: `packages/factory/.secrets/` (shared Read-Token + OAuth-Client),
  `channels/<slug>/.secrets/` (Kanal-Tokens).

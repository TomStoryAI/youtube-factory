# YouTube Factory

Ein Monorepo für alles, was wir mit YouTube machen: alle Shorts-Kanäle, das geteilte
Wissen und die gemeinsame Factory (Dashboard, Stats, Kommentare, OAuth).

## Aufbau

```text
youtube-factory/ (dieses Repo)
  wiki/                  Geteiltes Wissen (OKF-Wiki): Hooks, Produktion, Release, Plattformen, Formate
  channels/
    pumper-papst/        Bibelparodie-Gym-Shorts — eigener Kanal + Humor-Wiki (docs/wiki/)
    wissens-walter/      Wissens-Shorts (DACH) — eigener Kanal + docs/wiki/
    pysio/               Kinder-Serie „Pysio" (PL/DE/EN) — eigener Kanal + docs/wiki/
    deepbuildlab/        Deep Build Lab — englischer Tech-Kanal (DeepSeek) + docs/wiki/
  packages/
    factory/             YouTube Factory: Dashboard, Stats, Kommentare, YouTube-Auth (geteilt)
  .claude/               Hooks (Security-Audit-Gate), Skills (pumper-papst-factory, pumper-papst-promo) + Rules (rules/)
  archive/               Lokale Altbestände (nicht in Git)
  docs/superpowers/      Repo-weite Specs und Pläne
```

## Wiki zuerst

Das gemeinsame Gedächtnis liegt in [`wiki/index.md`](wiki/index.md). Jeder Kanal hat
zusätzlich sein eigenes OKF-v0.3-Wiki unter `channels/<slug>/docs/wiki/index.md`
(Konzepte mit Frontmatter, `log.md` für Änderungen).

- Erst `wiki/index.md` lesen, dann **nur** die Seiten, die für die Aufgabe nötig sind
  (Details: [`wiki/context-und-token-sparen.md`](wiki/context-und-token-sparen.md)).
- Neu Gelerntes gehört ins Wiki — geteilt nach `wiki/`, kanalspezifisch ins Kanal-Wiki —
  nicht in Skills oder Prompts. Regeln: [`wiki/lessons.md`](wiki/lessons.md).

## Kanäle

| Kanal | Ordner | Plattformen | Was |
|---|---|---|---|
| Pumper Papst | `channels/pumper-papst/` | YouTube, Instagram, TikTok | Bibelparodie trifft Gym-Humor |
| Wissens-Walter | `channels/wissens-walter/` | YouTube (IG/TikTok offen) | Wissen, Psychologie, Mythen-Check (DACH) |
| Pysio | `channels/pysio/` | — | 2D-Cartoon-Kinderserie (ElevenLabs/Seedance) |
| Deep Build Lab | `channels/deepbuildlab/` | YouTube (Kanal noch anzulegen; IG/TikTok offen) | DeepSeek/Tech-Shorts (Englisch), Pine-&-Paper-Look |

Jeder Kanal liegt unter `channels/<slug>/`; die Factory findet ihn über
`channels/<slug>/channel.json` (pumper-papst, wissens-walter, deepbuildlab). Pysio hat
noch keine `channel.json` und ist daher noch nicht im Dashboard angebunden.

## Befehle (Repo-Root)

```bash
npm run dashboard        # startet das Multi-Channel-Dashboard (http://127.0.0.1:4317)
npm run wiki:check       # prüft alle Kanal-Wikis + wiki/ auf OKF-v0.3-Konformität
npm run typecheck        # tsc --noEmit in packages/factory + pumper-papst + wissens-walter + deepbuildlab
npm run test             # vitest in packages/factory + pumper-papst + wissens-walter + deepbuildlab
npm run check            # alles zusammen
```

Kanal-Scripts laufen im Kanalordner, z. B. `cd channels/pumper-papst && npm run episodes`
oder `cd channels/pumper-papst && npm run dashboard`.

## Secrets & lokale Daten

Niemals committen (per `.gitignore` ausgeschlossen): `.secrets/` (Tokens, OAuth-Clients),
`.chrome-profiles/` (eingeloggte Chrome-Profile), `.cache/`, `build/`, `node_modules/`,
`archive/`, finale MP4s, Roh-/Pick-Shots, Art-Experimente. Diese bleiben nur lokal.

- Shared YouTube-Read-Token + OAuth-Client: `packages/factory/.secrets/`
- Kanal-Tokens: `channels/<kanal>/.secrets/` (z. B. `instagram-token.txt`, `youtube-oauth.json`)
- `node_modules`-Junctions: `packages/factory/node_modules`,
  `channels/wissens-walter/node_modules` und `channels/deepbuildlab/node_modules` zeigen auf
  `channels/pumper-papst/node_modules`.

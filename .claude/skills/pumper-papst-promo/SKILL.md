---
name: pumper-papst-promo
description: Use when promoting Pumper Papst with YouTube comments — maintain the OKF humor wiki in channels/pumper-papst/docs/wiki, find target videos, draft German comments in the channel's voice, review/post them through channels/pumper-papst/content/promo/queue.md, and fold decisions back into the wiki (shared learnings go to wiki/ at the repo root).
---

# Pumper Papst — Promo Comments & Humor Wiki

Alle Befehle im Kanalordner `channels/pumper-papst/` ausführen (alle Pfade in
diesem Skill sind relativ dazu). Dieses Skill orchestriert die AI-Schritte
(Wiki pflegen, Ziele wählen, Kommentare entwerfen, lernen); die CLIs unter
`../../packages/platforms/cli/promo-*.ts` erledigen alles Deterministische (Suche,
Guardrails, Posten).

Vorher lesen: `docs/wiki/index.md`, `docs/wiki/voice/`, `docs/wiki/rules/`,
`content/promo/config.json`. Geteiltes Wissen über alle Kanäle (Hooks, Release,
Context-Sparen) liegt im Repo-Root unter `wiki/` — erst `wiki/index.md`, dann
nur die nötigen Seiten lesen.

## Harte Gates

- **Nie `npm run promo:post -- --send` ausführen**, bevor der Mensch in
  `content/promo/queue.md` selbst ein Urteil (`approve`, `edit: …`,
  `reject: …`) gesetzt hat. Ein Urteil in der Queue ist die Posting-Freigabe.
- **Nie `verified`-Events im Namen des Menschen schreiben**, ohne dass er im
  Chat ausdrücklich „ok" zu den gezeigten Wiki-Änderungen gesagt hat. Keine
  human-Bestätigung erfinden.
- **Nie Begründungen für `reject` erfinden** — nur das protokollieren, was der
  Mensch geschrieben hat.
- **Nie ohne `npm run wiki:check` (im Repo-Root) nach Wiki-Änderungen weitergehen.**
- **Nur innerhalb des Workflows schreiben**: `docs/wiki/`, `content/promo/`,
  `content/promo/queue.md`. Keine anderen Dateien anfassen.
- **Nicht auf Kommentare antworten, nicht auf eigene Videos kommentieren.**
- Vor jeder Wiki-Änderung die betroffene Datei lesen; menschliche Hand-Edits
  sind autoritativ und werden nie überschrieben.

## Einmalige Einrichtung (Mensch)

1. `npm run promo:auth` — öffnet die Google-Autorisierung (Desktop-Client-JSON
   unter `.secrets/youtube-client.json`, siehe Fehlermeldung des CLIs).
2. `npm run promo:find` — sucht Zielvideos und schreibt
   `content/promo/targets.json`.

## Ablauf

### 1. Wiki bauen / aktualisieren / lernen

Quellen lesen: `episodes/*/script.md`, `episodes/*/spoken.md`,
`content/channel/*.md`, `content/bible/look.md`, `content/voice.md`,
`content/promo/history.jsonl` (falls vorhanden).

- Bestehende Konzepte unter `docs/wiki/` **selektiv patchen**: erst lesen,
  dann ändern. Kein Neuschreiben aus einer Vorlage. Menschliche Edits bleiben.
- Wenn der Agent ein Konzept ändert: `generated.by` setzen
  (`claude-code/<aktuelles Modell>`), `generated.at` auf jetzt (RFC 3339 UTC)
  und `status: draft`.
- Entscheidungen aus `history.jsonl` als neues Konzept
  `docs/wiki/decisions/<YYYY-MM-DD>-batch-<nn>.md` (Typ `Decision Log`)
  zusammenfassen: pro Kandidat Ziel, Text, Urteil (`approved` / `edited` /
  `rejected`), menschlicher Grund, finale Textfassung, ggf. Likes/Replies;
  darunter destillierte „Lesson"-Zeilen.
- Wiederkehrende Lessons in `voice/`, `gags/` oder `rules/` einarbeiten und
  von dort auf das Decision-Log verlinken (`/decisions/…md`).
- Ordner-`index.md` aktualisieren (Einträge `* [Title](file.md) - description`,
  kein Frontmatter), Root-`docs/wiki/index.md`-Frontmatter erhalten.
- `docs/wiki/log.md`: Eintrag oben unter `## <YYYY-MM-DD>` ergänzen (neueste
  Daten oben, keine künftigen Daten).
- Im Repo-Root `npm run wiki:check` ausführen; bei Violations stoppen und melden.
- Dem Menschen eine kurze deutsche Diff-Zusammenfassung zeigen und auf ein
  ausdrückliches „ok" warten. Erst dann auf den bestätigten Konzepten
  `verified: [{ by: "human:<humanId aus config.json>", at: <jetzt> }]`
  ergänzen und `status: stable` setzen.

### 2. Ziele finden & Kommentare entwerfen

- `npm run promo:find` → Tabelle in `content/promo/targets.json`.
- Die 3–5 passendsten Ziele wählen (Thema passt zu Gym-/Bodybuilding-Humor
  oder Bibel-Memes, frisch, Kommentare offen).
- Für jedes Ziel `npm run promo:context -- <url>` lesen (Titel, Beschreibung,
  Top-Kommentare). Bei `comments disabled` oder thematisch unpassend: skip.
- `docs/wiki/rules/`, `voice/`, `gags/` lesen.
- 1–2 Kommentare pro Ziel auf Deutsch entwerfen: max. 200 Zeichen, 1–2 Sätze,
  trockener Prediger-Ton, keine Links, keine Eigenwerbung, keine Emojis,
  kein Duplikat/Fast-Duplikat aus `history.jsonl`.
- In `content/promo/queue.md` eintragen (bestehende Einträge nicht anfassen,
  keine `verdict`-Werte setzen, `status: pending`):

```markdown
## c-2026-12-15-01
- target: https://www.youtube.com/shorts/XXXXXXXXXXX
- title: Video title
- text: Wer Leg Day skippt, wird von Gott geskippt.
- verdict:
- status: pending
```

  IDs fortlaufend `c-<YYYY-MM-DD>-<nn>` (Kollisionen mit vorhandenen IDs
  vermeiden). Der Mensch kann auch selbst eine Video-URL vorgeben: dann per
  `promo:context` prüfen und genauso in die Queue eintragen.

### 3. Review (Mensch)

Dem Menschen `content/promo/queue.md` nennen. Er setzt pro Eintrag
`- verdict:` auf `approve`, `edit: <neuer Text>` oder `reject: <Grund>`.
Auf seine Rückmeldung warten.

### 4. Posten

- `npm run promo:post` (Dry-Run) ausführen und Ausgabe zeigen.
- Wenn freigegebene Einträge existieren und der Mensch posten will:
  `npm run promo:post -- --send`.
- Kommentar-IDs und Ziellinks berichten. `deferred (rate/one-per-run)` bleibt
  bewusst in der Queue und wartet auf einen späteren Lauf (mind. 20 Minuten
  Abstand, max. 3 pro Tag, ein Kommentar pro Lauf).
- `BLOCKED`-Einträge bleiben `pending`; Text in der Queue korrigieren lassen
  oder neu entwerfen, dann erneut Dry-Run.

### 5. Statistik

Nach dem Posten `npm run promo:stats` ausführen; Likes/Replies landen in
`content/promo/history.jsonl` und fließen in den nächsten Lern-Schritt ein.

## OKF-Konzept-Vorlage (docs/wiki)

```markdown
---
type: Humor Rule
title: Kurzer Titel
description: Ein Satz, der das Konzept erklärt.
tags: [voice]
sources:
  - id: ep001-spoken
    resource: repo:channels/pumper-papst/episodes/001-die-arche-des-bizeps/spoken.md
generated:
  by: claude-code/<model-id>
  at: "2026-12-15T10:00:00Z"
status: draft
---

# Kurzer Titel

Deutscher Inhalt mit konkreten Beispielzeilen.
```

Typen: `Humor Rule`, `Running Gag`, `Character`, `Episode`, `Comment Rule`,
`Decision Log`. Menschliche Bestätigung ergänzt:

```yaml
verified:
  - by: "human:owner"
    at: "2026-12-15T12:00:00Z"
status: stable
```

## Befehle

| Befehl | Zweck |
|---|---|
| `npm run promo:auth` | Einmalige YouTube-OAuth-Anmeldung |
| `npm run promo:find` | Zielvideos suchen |
| `npm run promo:context -- <url>` | Video + Top-Kommentare lesen |
| `npm run promo:post` | Dry-Run der Queue |
| `npm run promo:post -- --send` | Freigegebene Kommentare posten |
| `npm run promo:stats` | Likes/Replies zu geposteten Kommentaren holen |
| `npm run wiki:check` (Repo-Root) | OKF-v0.3-Konformität + Trust-Tiers + `repo:`-Quellen prüfen |

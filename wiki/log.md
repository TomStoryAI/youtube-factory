# Log

## 2026-12-22

**Struktur** Kanalspezifische Seiten aus dem geteilten Wiki in die Kanal-Wikis verschoben:
`growth-007`, `analyse-2026-12-20`, `marketing-100k` und `own-comments` nach
`channels/pumper-papst/docs/wiki/factory/`, `format-strategy` nach
`channels/wissens-walter/docs/wiki/`. Links, `repo:`-Quellen und Code-Verweise angepasst.

**Struktur** Ein gemeinsamer `npm run wiki:check` prüft `wiki/` und alle Kanal-Wikis, inklusive
Existenz aller `repo:`-Quellen. Veraltete Quellpfade (verschobene Tools/Features, lokale
`history.jsonl`/`targets.json`-Dateien) korrigiert oder durch getrackte Dateien ersetzt.

**Struktur** Gemeinsame Bibliothek von `packages/factory/` in `packages/platforms/`
(`@youtube-factory/platforms`) umbenannt; `repo:`-Quellpfade in den Wiki-Seiten auf
`packages/platforms/…` aktualisiert. Bestehende lokale `.secrets/` werden manuell vom alten
Pfad in den neuen Paketordner verschoben.

## 2026-12-21

**Struktur** Repo öffentlichkeitsfähig aufgeräumt: npm-Workspaces, Dashboard als eigene App
(`apps/dashboard/`), gemeinsame Factory (`packages/factory/`), Security-Fixes im lokalen Server
und OAuth-Callback, CI/Lint/Security-Workflows. Engineering-Doku liegt jetzt unter
`docs/architecture/` (Überblick, NFRs, Security-Modell, ADRs) und ist im Index verlinkt.

**Struktur** Kanal-Code-Duplikate zusammengeführt: Die gemeinsame Episoden-Pipeline (Schema,
Plan, Timeline, Audio, Captions, QA, generische CLIs) und die Upload-/CDP-/Channel-Tools liegen
jetzt einmal in `packages/pipeline/`. Jeder Kanal hat nur noch `pipeline.config.ts` (Formatgrenzen
+ Brand-Templates), seinen Remotion-Look (`src/render/`) und Kanal-Features (Promo, Instagram,
Stats, Evidence).

**Release** Predigt 008 „Bresus — Die wahre Weihnachtsgeschichte" auf YouTube,
Instagram und TikTok veröffentlicht (Links im Kanal-Log). Neue Lektion in
[Ein Go für alle Plattformen](multi-platform-release.md): pumper-papst hat ein
dauerhaftes Release-Profil `%TEMP%\pumper-release-profile` auf Port `9231`; die
Release-Tools defaulten darauf, `9222`/`gemini-cdp-profile` ist nicht mehr der
Release-Port. Stale Chrome-Instanzen können das Profil locken (nur mit
menschlichem OK beenden).

**Struktur** OKF-v0.3-Angleichung für alle Wiki-Bundles: Pysio-Konzepte mit
Frontmatter und `log.md` ergänzt; Wissens-Walter-Wiki um kanalspezifische
OKF-Konzepte (Look, Stimme, Kommentarton, Quellenregel, Episoden 001/002)
erweitert; `repo:`-Quellpfade im Pumper-Papst-Wiki auf
`channels/pumper-papst/…` vereinheitlicht und fehlende Quellpfade hier
(`packages/factory/…`) korrigiert. Veraltete `docs/wiki/factory/`-Verweise in
Episoden-/Kanal-Dokumenten auf `wiki/` umgestellt. `npm run wiki:check` prüft
jetzt alle Kanal-Wikis und `wiki/`.

**Struktur** Repo aufgeräumt: Die alten Root-Kopien (`pumper-papst/`, `pysio/`,
`wissens-walter/`) sind entfernt; Kanäle und Episoden liegen nur noch unter
`channels/<slug>/`. `channels/wissens-walter/` ist flach (`channel.json`, `assets/`,
`setup-brief.html` direkt im Kanalordner; kein verschachteltes `channels/` mehr) und
enthält den neueren Arbeitsstand von Episode 002 (YouTube-Release, neue Musik,
Renderer-Updates).

**Sounddesign** Predigt 008 „Bresus": `choir` am Anfang auf menschliches Feedback
entfernt (Originalwortlaut: „nimm den anfangs sound RAUS aus dem finalen
video."), `plan.json`/`episode.json` angepasst, `episode:build -- 008 --force`,
QA ok. Details in [Sounddesign in der Factory](sound-design.md).

**Struktur** Geteiltes Wissen auf die oberste Repo-Ebene nach `wiki/` verschoben
(eigener OKF-v0.3-Bundle, flach): die 14 Factory-Seiten aus
`channels/pumper-papst/docs/wiki/factory/` sowie `format-strategy.md` und
`channel-automation.md` aus `wissens-walter`. Links und `repo:`-Quellpfade auf die
Monorepo-Pfade (`wiki/…`, `channels/pumper-papst/…`) umgestellt; die Kanal-Wikis
verlinken auf dieses Wiki. Neues Verzeichnis ist das gemeinsame Gedächtnis für alle
Kanäle — Context sparen: erst [index.md](index.md), dann nur die nötigen Seiten.

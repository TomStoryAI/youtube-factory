# Log

## 2026-12-21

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

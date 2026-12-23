# Pysio — Weihnachtsbaum-Abenteuer

2D-Cartoon-Serie für ein YouTube-Kinderkanal. Aktuelle Produktion: **Episode 001 — Gdzie jest moja
marchewka? / Wo ist meine Karotte?** (Polnisch + Deutsch, mit Untertiteln).

Die Bilder entstehen seit 2026-12-22 komplett in **Blender** (`tools/blender/`), ohne Bildgenerator.
Stimmen und Untertitel kommen später dazu. Ältere Versuche liegen lokal unter
`archive/pysio-2026-12-18/` und `archive/pysio-2026-12-22/`.

Geteiltes Wissen über alle Kanäle (Hooks, Release, Plattformen, Context-Sparen) liegt im
Wiki auf Repo-Ebene: [`../../wiki/index.md`](../../wiki/index.md); das Kanal-Wiki unter
[`docs/wiki/index.md`](docs/wiki/index.md).

## Stand (2026-12-22)

Folge 001 ist komplett animiert (sechs Szenen, Full HD), noch stumm: `film.stumm.mp4`. Als Nächstes: Review des Nutzers, dann
Stimmen auf Polnisch und Deutsch, dann Geräusche und Musik. Kostenpflichtige Stimmen erst nach Zustimmung zu den Kosten; bisher
wurde keine Stimme erzeugt. Welche Szene was hat, zeigt `kit.py status`.

**Neue Folge oder Szene:** [`docs/wiki/new-episode.md`](docs/wiki/new-episode.md). Frühere Fassungen und Entscheidungen:
[`docs/wiki/production-pipeline.md`](docs/wiki/production-pipeline.md).

## Ordner

```
content/bible/         pysio.md (Figur), look.md (Stil), tree-house.md (verbindlicher Bauplan des Hauses)
content/voice.md       Stimmen-Besetzung (noch offen)
docs/wiki/             Anleitung, Entscheidungslog, Log
tools/blender/         Baukasten: kit.py (ein Befehl für alles), Figur, Bewegungen, Räume, Prüfungen
sets/                  Bilder der Räume (lokal, von allen Szenen genutzt)
episodes/001-gdzie-jest-moja-marchewka/
  episode.json         Szenen in ihrer Reihenfolge
  script.md            Überblick und Regeln; der Text steht in den Szenen
  spoken.*.md          alle Sprechtexte, aus den Szenen geschrieben
  scenes/<szene>/      script.md, scene.py, voice/, pictures/, preview.mp4, clip.mp4, old/
  storyboard.html      Storyboard V4 mit Grundrissen (älter als der Film, noch mit Küche)
  review-elevenlabs.md überholt (alter Videoweg)
  work/art/lookdev/raw/   12 Look-Bilder (nur Stilvorlage, nicht löschen!)
```

## Hinweis zum Namen

Der Schneemann heißt **Pysio**. Whisper/Diktat schreibt manchmal *Pico*, *Pitcher* oder *Picher* —
gemeint ist immer Pysio.

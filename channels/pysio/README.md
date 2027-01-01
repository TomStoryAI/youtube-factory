# Pysio — Weihnachtsbaum-Abenteuer

**Der Schneemann heißt in den Filmen seit 2026-12-30 Tuli**; Ordner und Code behalten den Arbeitsnamen Pysio.

2D-Cartoon-Serie für ein YouTube-Kinderkanal. Aktuelle Produktion: **Episode 001 — Gdzie jest moja
marchewka? / Wo ist meine Möhre?** (Polnisch + Deutsch, mit Untertiteln).

Die Bilder entstehen seit 2026-12-22 komplett in **Blender** (`tools/blender/`), ohne Bildgenerator. Ältere Versuche liegen lokal unter
`archive/pysio-2026-12-18/` und `archive/pysio-2026-12-22/`.

Geteiltes Wissen über alle Kanäle (Hooks, Release, Plattformen, Context-Sparen) liegt im
Wiki auf Repo-Ebene: [`../../wiki/index.md`](../../wiki/index.md); das Kanal-Wiki unter
[`docs/wiki/index.md`](docs/wiki/index.md).

## Stand (2027-01-01)

Folge 001 ist fertig (225 s, Full HD, 60 Bilder pro Sekunde) und seit 2027-01-01 öffentlich auf [TomStorAIStudios](https://www.youtube.com/@TomStorAIStudios),
gekennzeichnet als „speziell für Kinder“ und mit KI-Hinweis: [Deutsch](https://www.youtube.com/watch?v=qAJOo872_CU),
[Polnisch](https://www.youtube.com/watch?v=9ps76hTlzzo). Dazu drei Shorts je Sprache, geschnitten mit `tools/shorts/short.py`. Was wann kam, steht im
[Log](docs/wiki/log.md). Kostenpflichtige Stimmen nur nach Zustimmung zu den Kosten.

**Neue Folge oder Szene:** [`docs/wiki/new-episode.md`](docs/wiki/new-episode.md). Frühere Fassungen und Entscheidungen:
[`docs/wiki/production-pipeline.md`](docs/wiki/production-pipeline.md).

## Ordner

```
content/bible/         pysio.md (Figur), look.md (Stil), tree-house.md (verbindlicher Bauplan des Hauses)
content/voice.md       Stimmen-Besetzung
content/channel/       Titel, Texte und Vorschaubilder für YouTube
docs/wiki/             Anleitung, Entscheidungslog, Log
tools/blender/         Baukasten: kit.py (ein Befehl für alles), Figur, Bewegungen, Räume, Ton, Prüfungen
tools/shorts/          Shorts aus dem fertigen Film
tools/title/           Schriftzug des Films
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

Der Arbeitsname ist **Pysio**, im Film heißt der Schneemann Tuli. Whisper/Diktat schreibt manchmal *Pico*, *Pitcher* oder *Picher* —
gemeint ist immer Pysio.

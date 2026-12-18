---
type: Workflow Rule
title: Sounddesign in der Factory
description: Was der Mensch bei Sounds und Musik erwartet — Originalwortlaut aus dem Feedback zu Predigt 004, welche Cues wann funktioniert haben und wie neue Sounds beschafft werden.
tags: [factory, sound, sfx, feedback]
sources:
  - id: sfx-sources-004
    resource: repo:episodes/004-broses-und-die-10-kraftakte-teil-2/work/audio/sfx/SOURCES.md
  - id: fetch-sfx
    resource: repo:tools/fetch-sfx.mjs
generated:
  by: claude-code/deepseek-flash
  at: "2026-12-17T12:50:00Z"
verified:
  - by: human:owner
    at: "2026-12-17T15:55:00Z"
status: stable
---

# Sounddesign in der Factory

Vom Menschen freigegeben am 2026-12-17 („perfection."). Die Lessons leben im
Wiki, nicht im Skill (Mensch: „du hast dinge im skill hinterlegt anstatt sie
einfach ins wiki zu legen") — der Skill bleibt die reine Arbeitsanweisung.

## Menschliches Feedback (Originalwortlaut)

- 2026-12-16: „die sounds sind wieder nicht originell das anbeten ist doof am
  anfang braucht es einen erschrecker sound und dann einen männlichen kick
  sound wie er auf die spritze trifft"
- 2026-12-16: „ne mann is immer noch schlecht der anfang is nich witzig genug
  die leute werden nich bleiben und der erste sound is auch nich gut ich
  glaube wir brauchen andere bilder und witzigere sachen.... momentan ist es
  erst später lustig"
- 2026-12-16: „Kuscheltier-Sounds (Schaf, Schlange, Elefant, Quietschteil,
  Schnuppern) kamen sehr gut an." (im Handoff festgehalten, vom Menschen
  bestätigt)
- 2026-12-17: „fast ok aber wenn broses in die spritze springt sollte n
  witziger yaaaaa ton oder so kommen und der erste sound is doof. im zweiten
  bild sollte so ein doofe hö? oder so kommen"
- 2026-12-17: „perfection but the wheymen is cut out just have it in one
  sample and shorten the end a bit."
- 2026-12-17: „auf kurs ....... wheymen.... warum ist das so auf kurs wheymen
  sofort"
- 2026-12-17: „jetzt noch den stöhnsound weg. und dafür n albernes weinen bei
  die brosianer weinten" · „den "weinen" sound noch so 10db leiser."
- 2026-12-17: „Almost good the first sound is a girl moaning or so. its a
  woman voice take that out in the last edit there was a kiss at the start.
  take that instead"
- 2026-12-17: „perfection."

## Regeln

- **Erster Sound = Witz des Hooks.** Ein Cartoon-`boing` trägt den Hook
  nicht. In V5 steckte im ersten Bild ein langer nasser Männerkuss (`kiss`).
  Als in V8 der `huh`-Cue bei Shot 02 der erste hörbare Sound wurde, sagte der
  Mensch: „Almost good the first sound is a girl moaning or so. its a woman
  voice take that out in the last edit there was a kiss at the start. take
  that instead" — der „Stöhnsound" war also `huh` (Frauenstimme), nicht der
  Kuss. Seit V9: `kiss` wieder bei Shot 01, `huh` entfernt.
- **Albernes Weinen bei „Die Brosianer weinten."** (Shot 14): `cry`
  („Crying Male", aslamshoev, 1,9 s) auf Wunsch des Menschen „noch so 10db
  leiser" → `gainDb: -20`.
- **Sound muss die genau gezeigte Handlung treffen.** Beim Sprung/Elbow-Drop
  von oben: langgezogenes „yaaaa" (`yaaa`, Tarzan-Schrei) beim Absprung,
  `man-kick` erst beim Aufprall (`+1.45` s) — nicht beides gleichzeitig am
  Shot-Anfang.
- **Doofe Zwischenrufe dürfen sein.** Auf ein Crowd-Bild passt ein trockenes,
  fragendes „Huh?" (`huh`).
- **Kein lauter SFX über ein Schlüsselwort.** Feedback 2026-12-17: „perfection
  but the wheymen is cut out just have it in one sample and shorten the end a
  bit." Der `bass-drop` (−6 dB) lag bei +0.2 s auf „Wheymen." und übertönte das
  Wort ab der Hälfte. Schlüsselwörter („Wheymen.") erst vollständig aussprechen
  lassen, danach den Drop setzen (V6: +0.75 s) und das Outro kürzen (Endcard
  statt 4,8 s nur noch ~3,3 s).
- **Keine künstliche Pause vor „Wheymen."** Feedback 2026-12-17: „auf kurs
  ....... wheymen.... warum ist das so auf kurs wheymen sofort". Der Take wird
  ungeschnitten verwendet — „auf Kurs Wheymen." direkt hintereinander wie in
  Folge 003; kein eingefügter Stille-Block zwischen den Wörtern (V7: Video
  51,5 s, Endcard 48,2–51,5 s, `bass-drop` bei 47,55 s).
- **Wiederkehrende Kuscheltier-Sounds** (Schaf, Schlange, Elefant,
  Quietschteil, Schnuppern) sind gesetzt und bleiben.
- Keine generischen Standard-Sounds; abgelehnt wurden `jumpscare` und
  `boing`. Stimmen/Laute (Kuss, „Huh?", „Yaaaa") funktionieren besser als
  synthetische Effekte — bei Stimm-Cues aber Geschlecht/Ton prüfen (eine
  weibliche „Huh?"-Stimme wirkte wie „a girl moaning").
- **Gain-Richtwerte:** Standard −10 dB, `bass-drop` −6 dB, albernes Weinen /
  leise Neben-Sounds −20 dB.
- **Ausklang/Endcard im letzten Shot:** ~3–3,5 s, nicht 4–5 s.

## Beschaffung (Fact)

- `tools/fetch-sfx.mjs` sucht CC0-Sounds über die Openverse-API (Freesound)
  und schreibt `SOURCES.md`. Preview-URLs laden gelegentlich mit HTTP 502 —
  dann Kandidaten wiederholen oder andere nehmen.
- Aufbereitung wie im Skript: Stille am Anfang schneiden (bei leisen Stimmen
  wie `huh` Schwelle −65 dB statt −45 dB, sonst wird der Anlaut
  abgeschnitten), 0,15 s Fade-out, 48 kHz Stereo MP3 192 kbps,
  Peak-Normalisierung auf −3 dBFS.
- Kurze Vocal-Cues lassen sich vor dem Einbau mit lokalen Whisper
  (`.cache/whisper/main.exe`, `ggml-small.bin`) gegenprüfen.
- Pro Episode 6–9 Cues ist die Richtschnur; Sounds aus demselben Ordner
  dürfen nicht doppelt verwendet werden. Auf ausdrücklichen Wunsch des
  Menschen (V5: 10 Cues, `man-kick` zusätzlich zu `yaaa`) wird erweitert.

## Verwendete Cues Predigt 004 (V9)

| Shot | Cue | Klang |
|---|---|---|
| 01 | `kiss` | NPX Male Long Wet Kiss 1 |
| 04 | `yaaa` + `man-kick` | Tarzan-Schrei + Kick-Drum-Hard |
| 06 | `sheep-bleat` | Schaf |
| 07 | `snake-hiss` | Schlange |
| 08 | `elephant-trumpet` | Elefant |
| 09 | `squeaky-toy` | Quietschteil |
| 12 | `sniff` | Schnuppern |
| 14 | `cry` (−20 dB) | Crying Male (albernes Weinen) |
| 16 | `slap` | Handkante |
| 18 | `bass-drop` (−6 dB) | Wheymen |

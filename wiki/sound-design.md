---
type: Workflow Rule
title: Sounddesign in der Factory
description: Was der Mensch bei Sounds und Musik erwartet — Originalwortlaut aus dem Feedback zu Predigt 004, welche Cues wann funktioniert haben und wie neue Sounds beschafft werden.
tags: [factory, sound, sfx, feedback]
sources:
  - id: sfx-sources-004
    resource: repo:channels/pumper-papst/episodes/004-broses-und-die-10-kraftakte-teil-2/work/audio/sfx/SOURCES.md
  - id: fetch-sfx
    resource: repo:packages/pipeline/tools/fetch-sfx.mjs
  - id: human-2026-12-23
    resource: chat:2026-12-23
generated:
  by: claude-code/deepseek-flash
  at: "2026-12-23T08:30:00Z"
verified:
  - by: human:owner
    at: "2026-12-17T15:55:00Z"
status: draft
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
- 2026-12-23: „merke die auch für die nächsten episoden. wir wollen IMMER
  wieder neue lustige sounds und ich wills nich immer wiecer sagen. da sollen
  ein paar shcöne überraschungen kommen."
- 2026-12-23: „warum rufst du elvenlabs für witzige sounds auf? Eigentlich
  ist elevenlabs nur für voice gedacht"
- 2026-12-23 (Predigt 010): „jetzt sind zu wenige sounds drin lange pausen
  ohne sounds. der sound bei 50 is richtig scheisse und das philister lachen
  sollte anders sein"

## Regeln

- **Jede Episode braucht neue, lustige Sounds — Dauerregel, nicht jedes Mal
  neu sagen lassen (2026-12-23).** Episode-übergreifend gilt: Pro Predigt
  aktiv frische, witzige Cues besorgen/erfinden, nicht den Standard-Satz aus
  dem Scaffold-`sfx/`-Ordner oder dieselben Cues der Vorepisode
  wiederverwenden (jede Datei weiterhin höchstens einmal pro Episode). Dazu
  gehören **ein paar schöne Überraschungen**: unerwartete Situationswitze und
  alberne Lautmalereien passend zur Handlung (Tier-/Stimm-/Cartoon-Foley,
  quietschende Gegenstände, trockene Zwischenrufe, absurde Kontraste), nicht
  nur der naheliegende Standard-Cue. Kreative Quellen aktiv nutzen:
  Openverse/Freesound (`tools/fetch-sfx.mjs`, CC0) oder eigene Aufbereitung
  lizenzfreier Sounds; Vorschläge mit Begründung im Plan/Handoff festhalten,
  damit der Mensch die Überraschung sieht. Mindestens die Hälfte der Cues soll
  neu für die Episode sein.
- **Sounddichte: keine langen Pausen ohne Cue (2026-12-23, Predigt 010).**
  Der Mensch: „jetzt sind zu wenige sounds drin lange pausen ohne sounds."
  Richtschnur: ca. 1 Cue pro Shot (rund 18–22 Cues bei 23 Shots), Lücken
  zwischen Cues höchstens ~2–3 s, außer Shot 01 bleibt am Anfang ruhig. Auch
  Zwischen-Shots bekommen einen kleinen Situations-Sound, nicht nur die
  offensichtlichen Action-Shots.
- **Cue-Auswahl streng prüfen (2026-12-23).** Ein generischer `sad-trombone`
  bei ~50 s wurde abgelehnt („der sound bei 50 is richtig scheisse"); ein
  Zwei-Männer-Lachen passte nicht zu „Die Philister lachten" („das philister
  lachen sollte anders sein") → durch ein großes Gruppenlachen ersetzt. Bei
  Menschenmengen echte Crowd-/Gruppen-Cues nehmen; traurige Klischees lieber
  mit einem absurden, spezifischen Sound lösen.
- **ElevenLabs ist ausschließlich für die Stimme da (2026-12-23).** SFX nie
  über ElevenLabs/MCP generieren (auch nicht als „SFX“-Node) — der Mensch:
  „warum rufst du elvenlabs für witzige sounds auf? Eigentlich ist elevenlabs
  nur für voice gedacht." Neue Sounds ausschließlich über CC0/Freesound
  (`tools/fetch-sfx.mjs`) oder lizenzfreie eigene Aufbereitung holen.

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
- **`shimmer` nicht mehr verwenden (Klingeln):** Der 3-s-Cue ist ein hohes,
  durchgehendes Klingeln und wurde vom Menschen zweimal abgelehnt. Predigt 005:
  „`shimmer` (Klingeln bei Petersilie) entfernt" (Handoff 2026-12-18).
  Predigt 006, Feedback 2026-12-19 (Originalwortlaut): „ok bei ca sekunde 40
  is son nerviges ringring mach das noch weg son klingeln oder so." → `shimmer`
  bei Shot 14 (43,64 s) aus `plan.json` und `episode.json` entfernt, neu gebaut,
  QA ok. Für „göttliche Erscheinung"-Momente lieber ohne SFX lassen; die Orgel
  trägt.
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

## Verwendete Cues Predigt 007 „Jona und das Cardio" (2026-12-19)

Menschliches Feedback (Originalwortlaut): „ok sieht gut aus jetzt noch ein paar
frische witzige sounds und ab gehts." — sieben neue CC0-Cues über Freesound
beschafft (Preview-MP3 direkt aus der Freesound-Seite, da Openverse 429 war),
je Datei einmal, Quellen in `work/audio/sfx/SOURCES.md`:

| Shot | Cue | Klang |
|---|---|---|
| 01 | `wheel-squeak` (−8) + `thunder` (−12) | quietschendes Riesen-Hamsterrad + Gottes Stimme |
| 02 | `gravel-steps` (−12) | Jona läuft im Sand |
| 05 | `whale-moan` (−8) | Wal singt aus der Tiefe |
| 06 | `gulp` (−8) | Cartoon-„Gulp" — der Wal schluckt |
| 07 | `belly-gurgle` (−14) | Walbauch rumort |
| 08 | `crickets` (−11) | peinliche Stille bei „Kein Laufband." |
| 10 | `run-wet` (−11) | nasse Füße patschen auf der Stelle |
| 11 | `grunt` (−10) | Angestrengtes Stöhnen bei „Das ist Cardio." |
| 12 | `splash` (−10) + `slap` (−8) | Wasserschwall + Landung im Sand |
| 13 | `choir` (−10) | Beine-Reveal |
| 15 | `bass-drop` (−6, nach „Wheymen.") | Segen |

- **Erster Sound = Witz des Hooks:** Shot 01 startet mit `wheel-squeak` auf dem
  großen hölzernen Hamsterrad, `thunder` folgt bei +0,75 s — der visuelle Witz
  bekommt zuerst den Ton.
- **`bass-drop` nach Wortende:** „Wheymen." läuft 40,03–40,83 s; der Drop steht
  in `episode.json` auf 41,05 s (nach dem Wort), Endcard auf 44,0 s.
- **Freesound-Direktzugriff (Fact):** Bei Openverse-429 liefert die
  Freesound-Seite `https://freesound.org/people/<author>/sounds/<id>/` die
  `-hq.mp3`-Preview-URL im HTML; damit lassen sich die CC0-Kandidaten direkt
  herunterladen.

## Verwendete Cues Predigt 008 „Bresus — Die wahre Weihnachtsgeschichte" (2026-12-20)

Menschliches Feedback (Originalwortlaut): „is schon ziemlich geil. render mal
bis zum mp4. schau nach kreativen soundbeilagen." — 14 verschiedene Cues, jede
Datei einmal (15 Einsätze), Quellen in `work/audio/sfx/SOURCES.md`:

| Shot | Cue | Klang |
|---|---|---|
| 02 | `boxing-bell` (−12) | Ringglocke auf „letzter Pass" (Gym-Runde) |
| 03 | `strain-groan` (−10) | Maria stöhnt beim Pumpen |
| 06 | `thunder` (−12) | Grollen unter Gabriels Stimme |
| 07 | `iron-clank` (−14) | Hammer/Amboss für Josefs Tischler-Werkstatt |
| 08 | `footsteps` (−12) | Eselsschritte nach Bethlehem |
| 10 | `slap` (−8) | Josef klopft auf die Hantelbank |
| 11 | `grunt` (−10, +0,1 s) + `shofar` (−10, +4,1 s) | letztes Drücken + Schofar auf „Bresus." |
| 12 | `squeaky-toy` (−12) | Quietschteil auf „Ein Baby. Mit Bizeps." |
| 14 | `fire-whoosh` (−14) | Lichtstrahl des Sterns |
| 15 | `sniff` (−12, +2,8 s) | Schnuppern an „Wheyrauch." |
| 17 | `sleigh-bells` (−10, +0,05 s) + `bass-drop` (−6, +2,8 s) | Schlittenglocken auf „Frohe Wheynachten." + Drop nach „Wheymen." |

- **Anfangssound entfernt (2026-12-21):** Menschliches Feedback (Originalwortlaut):
  „nimm den anfangs sound RAUS aus dem finalen video." → `choir` bei Shot 01
  (0,1 s, −10 dB) aus `plan.json` entfernt, `episode:timeline -- 008 --force`,
  `episode:build -- 008 --force`, QA ok. Shot 01 ist jetzt ohne SFX; der erste
  hörbare Cue ist `boxing-bell` auf Shot 02 (3,55 s). Es bleiben 13 Cue-Dateien,
  jede einmal. Lehre: Ein feierlicher Chor am Anfang ist kein Witz-Sound — der
  Hook trägt hier Bild, Text und Orchestermusik allein.
- **Openverse 429 (Fact, 2026-12-20):** `tools/fetch-sfx.mjs` bekam bei
  sechs Suchen in Folge HTTP 429; auch einzelne Wiederholungen nach Minuten
  blieben 429. `sleigh-bells` kam als einziger frischer Cue durch; der Rest
  wurde aus vorhandenen CC0-Cues früherer Predigten übernommen (`boxing-bell`
  005, `squeaky-toy`/`sniff` 004, `iron-clank` Bibliothek). Bei erneutem 429
  also nicht hämmern: direkt vorhandene Cues prüfen oder Freesound-Seite
  nutzen.

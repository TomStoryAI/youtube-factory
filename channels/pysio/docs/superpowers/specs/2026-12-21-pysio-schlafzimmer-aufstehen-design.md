# Design: Pysio — Schlafzimmer-Sequenz „Aufstehen, Nase suchen & Rausgehen" (gezeichnete Phasen)

**Datum:** 2026-12-21 · **Status:** freigegeben (Nutzer, 2026-12-21, mit Ergänzung Nase-Suche + Karotten-Idee) · **Episode:** 001 — *Gdzie jest moja marchewka? / Wo ist meine Karotte?*

## 1. Absicht & Warum

Der Nutzer hat unter drei Prototypen (`episodes/001-gdzie-jest-moja-marchewka/work/art/aufstehen-proto/`) den
**A-Weg „Gezeichnete Phasen"** gewählt („Das sieht wirklich super aus"). Jetzt sollen die Schlafzimmer-Beats
**perfekt** werden — als Bewegung auf der Schlafzimmer-Platte („die Bewegungen auf ein Bild mappen in seinem
Schlafzimmer"): **Pysio wacht auf, sucht prominent seine verschwundene Nase, bekommt den Schreck, fragt uns,
denkt daran, wo seine Karotte sein könnte (Spielzimmer-Idee mit Gedankenblase), steht aus dem Bett auf und
geht zur runden Treppentür hinaus.**

Warum der A-Weg: Der gescheiterte Pilot (`work/art/pilot-aufstehen/`) war an der Puppe gescheitert — Arme aus
zwei winzigen Einzelteilen mit 2-Gelenk-IK („fliegende Fäustlinge", Ellbogen-Flips), ein harter Z-Ebenen-Sprung
(„Arme erscheinen unter der Decke") und der Wechsel zwischen gezeichneten Cels und Rig mit wandernder
Formschlüssel-Decke („Decke komplett am falschen Ort, reingemogelt"). Im A-Weg ist **jede Phase eine
vollständige, gezeichnete Figur**; es gibt keine losen Glieder, kein IK, keine Ebenen-Tricks, keine
Decken-Formschlüssel. Blender ist nur noch deterministische Bühne: Timing, Halteposen, Ganz-Cel-Bewegung
(Stauchen/Strecken, Bogen, Überschwinger), Overlays.

## 2. Ziele

1. **Eine durchgehende Schlafzimmer-Sequenz**, ca. **35 s**, 1920×1080, 24 fps, H.264-MP4, **stumm**
   (keine ElevenLabs-Aufrufe), entlang Skript Beat 03–05A/B:
   Schlafen → Aufwachen (Blinzeln) → Gähnen & Strecken → Decke greifen und herunterziehen → Aufsitzen →
   **Wangen tätscheln (links, rechts, beide) → Nasenstelle antippen (nichts da) → hastiges, besorgtes
   Tasten → Blick auf die leeren Fäustlinge → Schreck „Oh!" → Blicke links/rechts/unten → fragt uns
   („Habt ihr meine Karotte gesehen?!", Mund bewegt) → Lauschen/Nicken → Idee: Blick nach oben, Fäustling
   zeigt hoch, Gedankenblase mit dem Spielzimmer (Teppich, Regale, rotes Feuerwehrauto), „Vielleicht ist
   sie oben? In meinem Spielzimmer!" (Mund bewegt), Blase platzt → dreht sich eifrig zur Tür, nimmt den
   Schal → Bettkante, Abdrücken, Landung → watschelt zur runden Treppentür und verschwindet hinter dem
   Türpfosten.
2. **Die Nase-Suche ist das Herzstück und prominent** (Beat 03B/03C + Beat 04): klar lesbare Posen,
   ausdrucksstarke Gesichter, die Karotten-Idee mit Gedankenblase deutlich erkennbar.
3. **Die Figur liest sich in jedem Frame als ein Körper** — on-model, kinderfreundlich, keine fliegenden
   oder auftauchenden Glieder, keine Hände aus dem Nichts (Skript-Regel: erst sichtbar greifen, dann
   bewegt sich das Objekt), keine Sprünge der Decke, keine Karotte sichtbar.
4. **Lebendige „alte-Disney"-Bewegung**: Antizipation vor jeder großen Aktion, Squash & Stretch,
   Bögen, Überschwinger + Nachfedern, Atmung in Haltephasen, nie tote Holds.
5. **Deterministisch & kleinschrittig**: Alles aus Skripten + einmalig erzeugten Zeichnungen reproduzierbar;
   jede Phase wird als eigener kleiner Vorschau-Clip geprüft, bevor sie in die Gesamtsequenz wandert.
6. **Wiederverwendung, wo es trägt:** Die im Pilot bewährten Dinge (Platte, Tür-Maske, Aussteig-/
   Watschel-Cels, Platzierungen, Schal-Teile) werden kopiert und weiterbenutzt; nichts am Pilot-Ordner
   geändert.

## 3. Nicht-Ziele

- Keine weiteren Räume, keine Treppe hoch (Beat 05C) und kein Spielzimmer als eigene Szene — das
  Spielzimmer erscheint nur **in der Gedankenblase**. Keine Stimmen/Musik/Ton, kein Lip-Sync auf echte
  Aufnahmen (Mundbewegung folgt den geplanten Skript-Fenstern, später gegen Aufnahmen nachziehbar).
- Keine Karotte (auch nicht als Spitze unterm Kissen — die ist Beat 02/10), kein rotes Auto.
- Keine Änderung an Lookdev, Storyboard, Skript, Figuren-Design.
- Kein neuer Puppen-Rig, kein IK, keine zweiteiligen Arme, keine Decken-Shape-Keys.
- Kein Zwischen-Sprech von NARRATOR als Figur (nur Pysio bewegt den Mund, und nur auf seinen Sätzen).
- C-Overlays nur dort, wo sie in Prüfung/Gate sichtbar helfen; kein Overlay-Zoo.

## 4. Anti-Ziele (Fehlschlag, auch wenn es technisch läuft)

- Figur wirkt off-model (andere Proportionen, falsche Knopfzahl, Nase, fehlender/falscher Schal).
- Sichtbare Lücken/Nahtstellen an Schulter/Hals, abgelöste Teile, Z-Ebenen-Pops.
- Hände/Fäustlinge erscheinen aus dem Nichts oder berühren die Wange/Decke, ohne dass der Fäustling
  vorher sichtbar dort ist.
- Mund bewegt sich außerhalb von Pysios Sätzen oder steht still während seiner Sätze.
- Decke springt oder wirkt „reingemogelt"; zwei verschiedene Decken gleichzeitig sichtbar.
- Gleitende Füße, Roboter-Interpolation, Dia-Show-Gefühl in den Haltephasen; Nase-Suche wirkt wie ein
  Anhängsel statt wie ein Höhepunkt.
- Flackern/Drift der Platte außerhalb von Bett/Decke/Figur/Blase.

## 5. Verbindliche Grundlagen & Grenzen

- Repo ist seit 2026-12-21 ein Monorepo: Kanal-Ordner `channels/pysio/` (Inhalte `content/`, Doku
  `docs/`, Episoden `episodes/`). Alle Pfade unten relativ zu `channels/pysio/`.
- Skript: `episodes/001-gdzie-jest-moja-marchewka/script.md` — Beat 03 (Shots 03A–03C), Beat 04
  (04A–04D), Beat 05A/05B; Planungszeiten der Pysio-Sätze: „Habt ihr meine Karotte gesehen?!"
  (0:56.6–0:59.7), „Vielleicht ist sie oben? In meinem Spielzimmer!" (1:07.0–1:09.8); Regel „Hands never
  appear out of nowhere"; Karotte in Beat 03–05 nicht sichtbar.
- Look: `content/bible/look.md`; Figur: `content/bible/pysio.md` + `work/art/lookdev/_pysio.txt`; Raum:
  `content/bible/tree-house.md`. Lookdev-Bilder (`work/art/lookdev/raw/`) sind Kanon; `05-ask-viewer.jpg`
  (Frage an uns), `12-thinking-bubbles.jpg` (Gedankenblase) und `06-under-autko.jpg` (Spielzimmer, mit
  Feuerwehrauto statt Auto) sind Stil-/Bildvorlagen.
- Pysio-Lock: 3 Schneebälle (Kopf ~40 %), grüne Bommelmütze, rot-orange karierter Schal mit Fransen
  (Ende vorn links), rote Fäustlinge mit Bündchen + Daumen, genau 4 Kohleknöpfe (2+2), Mund aus 6
  Kohlepunkten + Mundwinkelstrichen (äußere Punkte bei offenem Mund sichtbar), ohne Nase (glatte weiße
  Stelle), rosa Wangen, Sepia-Tusche `#2B2118`.
- **Kein Schal im Bett** (wie `lookdev/raw/03-bedroom-wide.jpg`); der Schal liegt sichtbar auf dem
  Bettpfosten und wird beim Aufstehen genommen; ab der Bettkante trägt Pysio ihn (wie `01-portrait-b.jpg`).
- Kein Geld, keine ElevenLabs-Aufrufe. Gemini nur über eigenen Chrome `:9333` (Profil
  `%TEMP%\pysio-sprite-chrome`); Nutzer-Chrome `:9222` nie anfassen. Gemini-Bilder sparsam: Tageslimit
  beachten, bei „Limit erreicht" hart stoppen und nach Reset weitermachen (s. 7.7).
- Werkzeuge: Blender 4.5.9 LTS portabel (`<TOOLS>/blender-4.5.9-windows-x64/blender.exe`),
  Python 3.7 (`<PYTHON>/python.exe`) + Pillow/numpy/scipy, Node 22, ffmpeg.
- Bestehende Ordner `work/art/lookdev/`, `work/references/`, `work/prototypes/`, `work/art/blender-poc/`,
  `work/art/gemini-anim-poc/`, `work/art/sprite-kit/`, `work/art/pilot-aufstehen/`,
  `work/art/aufstehen-proto/` werden **nur gelesen/kopiert, nie geändert**.

## 6. Wege (Prototypen verglichen, entschieden)

| | Weg | Prototyp | Befund | Entscheidung |
|---|---|---|---|---|
| A | **Gezeichnete Phasen:** jede Phase ein vollständiges Cel, Blender macht Timing + Ganz-Cel-Bewegung | `work/art/aufstehen-proto/A_gezeichnet/` | on-model, sehr ausdrucksstark, keine losen Teile; Schwäche: Bildwechsel an Phasengrenzen, keine Sekundärbewegung in Holds | **gewählt** |
| B | Vereinfachte Papierpuppe (einteilige Arme, kein IK, feste Ebenen) | `work/art/aufstehen-proto/B_puppe/` | überraschend geschlossen, aber Puppenstarre bleibt, kein echtes Aufstehen ohne Beine (Hüpfer), Füße rutschen | verworfen |
| C | Hybrid: A + Overlays (Gesichtstausch, Bommel-Wackeln) | `work/art/aufstehen-proto/C_hybrid/` | sieht fast gleich aus wie A; Overlays funktionieren, kosten aber Pflegeaufwand pro Phase | **selektiv als Zugabe zu A** (Gesichtstausch für Mimik/Mundbewegung in Haltephasen) |

**Entscheidung (Nutzer, 2026-12-21):** Weg **A**; C-Trick (Gesichtstausch) gezielt für Mimik und
Mundbewegung auf denselben Körper-Cels.

## 7. Design

### 7.1 Ordner & Ergebnisse

Neu (nichts Bestehendes ändern): `episodes/001-gdzie-jest-moja-marchewka/work/art/schlafzimmer-aufstehen/`

```
prompts/              neue Gemini-Prompts je Chatkette (Wachen/Aufsitzen, Schauspiel, Gedankenblase)
assets/raw_gemini/    neue Rohbilder (1344×756) + Logs
assets/plate/         Kopien: plate_bedroom_1080p.png, door_fg_mask.png
assets/cels/          kopierte bewährte Cels (edge_sit, edge_push, land, walk_1..4) + neue Gezeichnete
assets/overlays/      Gesichtsvarianten-Masken, Gedankenblase, Schal-Schwung, ggf. Bommel
assets/props/         Kopien: scarf_lying.png, scarf_swing.png
tools/                gemini_gen.mjs (Kopie), cut_parts.py (Kopie), align/place-Skripte,
                      make_anim.py (Key-Tabellen oben), build_scene.py, make_sheets.py, qa_checks.py, encode.sh
renders/frames/       PNG-Frames der Gesamtsequenz
renders/previews/     Zwischen-Renderings der Phasen-Clips (Clips A–E)
out/                  schlafzimmer_aufstehen_1080p_24fps.mp4, .blend, sheet_Gesamt.jpg, posters
qa/                   Overlays gegen Lookdev 03 / 05 / 12 / Platte, Filmstreifen je Beat, QA-Bericht
README.md             Methode, Zeitleiste, Reproduktion, ehrliche Grenzen
```

### 7.2 Zeitleiste (Startwerte, 24 fps, ~35 s / ~850 Frames; Feinjustage am Bild)

| Seg | t (s) | Aktion (Skript-Bezug) | Technik |
|---|---|---|---|
| S1 | 0,0–1,4 | Schläft im Bett; Decke hebt/senkt sich (2 ruhige Atemzüge) (03A) | Cel `lie_sleep`; Ganz-Cel-Atmung (Scale ~1,015 um Auflagepunkt) |
| S2 | 1,4–2,4 | Aufwachen: Augen öffnen sich langsam, Doppel-Blinzeln (03A) | C-Gesichts-Overlay (`lie_awake`-Variante) + Ganz-Cel-Squash |
| S3 | 2,4–3,9 | Großes verschlafenes Gähnen; beide Fäustlinge hoch zum Strecken, Bommel hebt sich (03A) | neues Cel `yawn_stretch` + Ganz-Cel-Stretch/Overshoot |
| S4 | 3,9–5,4 | Arme sinken; rechter Fäustling greift sichtbar die obere Deckenkante und zieht die Decke langsam herunter auf den Schoß; linker Fäustling bleibt sichtbar (03A) | neues Cel `pull` (Fäustling an Deckenkante, Decke schon ein Stück gerutscht), davor/danach `yawn_stretch`/`sit_1`; Ablauf per Filmstreifen |
| S5 | 5,4–7,2 | Setzt sich langsam auf, lehnt sich vor; Decke liegt zerknüllt auf dem Schoß; Überschwinger + Nachfedern (03A) | neue Cels `sit_1` → `sit_2` → `sit_3` (gleiche Kette/Decke) + Ganz-Cel-Stretch/Bogen |
| S6 | 7,2–9,7 | Beide Fäustlinge tätscheln sanft die Wangen: linke Wange, rechte Wange, beide (03B) | neue Cels `pat_left` → `pat_right` → `pat_both` + kleine Hüpfer/Squash je Pat |
| S7 | 9,7–11,7 | Rechter Fäustling zur Gesichtsmitte (Nasenstelle): ein langsamer Pat, Halt, noch ein Pat — nichts da, glatter weißer Schnee (03B) | neues Cel `tap_nose` + Gesichts-Overlay (neugierig → irritiert) |
| S8 | 11,7–13,7 | Schnelleres, besorgtes Tasten: pat-pat-pat auf Wangen und Mitte; Brauen hoch, Blicke links/rechts (03B) | schneller Wechsel `pat_both`/`tap_nose`, Gesichts-Overlays besorgt + Blick links/rechts |
| S9 | 13,7–15,5 | Fäustlinge schweben; Blick auf die leeren Fäustlinge, dann hoch; Halt (03B) | Cel `hover` + Gesichts-Overlay Blick runter/hoch |
| S10 | 15,5–16,8 | Schreck: Augen weit, Brauen hoch, rundes „Oh", kleiner Körper-Pop, Bommel hüpft (03C) | neues Cel `shock` + Ganz-Cel-Pop (Squash/Stretch) |
| S11 | 16,8–18,3 | Schneller Blick links, rechts, auf die Fäustlinge (03C) | Gesichts-Overlays auf `shock`/`hover` |
| S12 | 18,3–21,8 | **Fragt uns:** beide Fäustlinge gespreizt zur Seite, Kopf schräg, besorgte Brauen; Mund bewegt sich („Habt ihr meine Karotte gesehen?!", ~3,1 s) (04A–B) | neues Cel `ask` + Mund-Overlays (zu / halb offen / weit offen) |
| S13 | 21,8–24,6 | Lauscht, Mund zu, kleiner hoffnungsvoller Nicker (04C, NARRATOR dazwischen — stumm) | Cel `ask` mit zu-Mund, Nicken per Ganz-Cel-Rotation |
| S14 | 24,6–28,6 | **Idee:** Blick nach oben; ein Fäustling zeigt hoch; weiche Gedankenblase erscheint über ihm mit dem Dachspielzimmer (runder Teppich, Regale mit Spielzeug, rotes Feuerwehrauto); Mund bewegt sich („Vielleicht ist sie oben? In meinem Spielzimmer!", ~2,8 s); Blase platzt am Ende; aufgeregtes Gesicht (04D) | neues Cel `think` + Mund-Overlays + Blase `bubble_playroom` (Pop-in mit Überschwinger, Halt, Pop aus) |
| S15 | 28,6–30,2 | Dreht sich eifrig zur runden Treppentür; nimmt den Schal vom Bettpfosten und wirft ihn sich um (04D-Ende) | Cel `swing_edge` (Dreh zur Kante, Decke bleibt liegen, ohne Schal) + `scarf_swing`-Overlay; statische Decken-Knäuel-Ebene `bed_blanket` liegt darunter |
| S16 | 30,2–31,4 | Sitzt auf der Bettkante, Füße baumeln kurz, lehnt sich vor (Antizipation), Fäustlinge stemmen sich ab (05A) | `edge_sit` → `edge_push` (kopiert, mit Schal) |
| S17 | 31,4–32,6 | **Abdruck + Landung**: kleiner Bogen, Landung mit Squash, Arme hoch, Settle (05A) | `edge_push` → `land` (kopiert) + Ganz-Cel-Bogen/Squash |
| S18 | 32,6–35,4 | **Rausgehen**: watschelt in 3/4-Ansicht zur runden Treppentür (4er-Zyklus ~10–12 fps), wird zur Tür hin kleiner (1,0 → 0,62), verschwindet hinter dem rechten Türpfosten (Tür-Maske), Halt (05A; 05B-Halbdrehung „Ich suche sie!" optional, wenn Budget/Cel es hergeben) | `walk_1..4` (kopiert), Pfad/Skalierung wie Pilot, `door_fg_mask` |

### 7.3 „Ein Bild" — Platte & Platzierung

- **Eine** Hintergrundplatte: Kopie von `work/art/pilot-aufstehen/assets/plate/plate_bedroom_1080p.png`
  (1920×1080, Lookdev-03-Aufbau: Bett links mit **gemaltem, glatt ausgebreitetem weiß-cremefarbenem Duvet**
  und einem Kissen, Rundfenster, runde Treppentür rechts, Spielzeug-Ecke; kein Pysio, keine Karotte, kein
  rotes Auto). Das gemalte Platten-Duvet ist **dieselbe Decke**, die Pysio in den In-Bett-Cels über sich
  hat — kein zweites Bettzeug. Die Platte wird **nicht** herein-/herausgezoomt (feste Kamera; der Pilot
  wurde so abgenommen); „Nähe" zur Kamera in Beat 04 entsteht nur über Pysios Pose/Größe im CEL.
- Die Platte ist in allen Frames außerhalb von Bett/Decke/Figur/Blase **pixelgleich**. Der Bettbereich
  (gemaltes Duvet + gezeichnete Cel-Decke + Figur) und die Blasenregion sind von der Pixelgleichheits-
  Prüfung ausgenommen.
- Alle Cels werden in **Platten-Pixelkoordinaten** platziert (Anker + Skalierung je Cel in einer Tabelle).
  Bewährte Platzierungen aus `pilot-aufstehen/assets/pysio/poses/_place.json` und der Walk-Pfad aus
  `pilot-aufstehen/tools/make_anim.py` werden für die kopierten Cels übernommen; neue Cels (`lie_sleep`,
  `yawn_stretch`, `pull`, `sit_*`, `pat_*`, `tap_nose`, `hover`, `shock`, `ask`, `think`, `swing_edge`,
  `bed_blanket`, `bubble_playroom`) werden per Overlay gegen `lookdev/raw/03-bedroom-wide.jpg`,
  `05-ask-viewer.jpg`, `12-thinking-bubbles.jpg` und die Platte kalibriert und visuell geprüft.

### 7.4 Cels & Overlays

**Grundregel:** Jede Phase ist eine vollständige Zeichnung von Pysio (inkl. allem, was er in dieser Pose
berührt/trägt: Decke auf dem Schoß, Schal, Fäustling an Wange/Decke). Kein Rig, kein IK, keine
Einzelglieder, keine Z-Ebenen-Sprünge. Bewegung innerhalb einer Phase = Ganz-Cel-Transformationen
(Position, Rotation, Scale um einen Auflage-/Kontaktpunkt) + Sichtbarkeitswechsel zwischen Cels.
**Skript-Regel Hände:** Wo ein Fäustling ein Objekt (Decke, Wange) berührt, ist er im Cel sichtbar dort
gezeichnet; kein Heranwachsen aus dem Nichts.

**Neue In-Bett-Kette — EINE Gemini-Chatkette** (frischer Chat mit Referenz
`work/art/lookdev/raw/03-bedroom-wide.jpg`, dann `--keep`; flaches Teal `#2BA6A6`; Prompts nach den
bewährten Vorlagen `pilot-aufstehen/prompts/30..32` + Regie-Anweisungen aus `script.md` 03A–04D; ohne
Bett/Zimmer; ohne Nase, ohne Schal, ohne Karotte). Alle In-Bett-Bilder entstehen in derselben Kette, damit
Figur **und Decke** (cremeweiß, wie Lookdev 03 / Platten-Duvet) über alle Phasen identisch sind.
Körper-Cels (jeweils vollständige Figur, gleiche Größe/Lage im Frame wie `sit_3`):
1. `lie_sleep` — schläft, dicke cremeweiße Decke bis zum Kinn, Augen zu; Kopf so, dass er auf dem
   Plattenkissen aufliegen kann.
2. `yawn_stretch` — großes Gähnen (Mund weit offen, äußere Mundpunkte sichtbar), beide Arme hochgereckt
   mit Fäustlingen, Decke bis zur Brust.
3. `pull` — halb aufgerichtet, rechter Fäustling am oberen Deckenrand, zieht die Decke herunter; linke
   Hand sichtbar; Decke in Bewegung (Schulter/Brust frei, Knöpfe sichtbar).
4. `sit_1` — halb aufgerichtet, lehnt sich vor, Decke auf dem Schoß.
5. `sit_2` — fast aufrecht, Decke auf dem Schoß, Hände darauf.
6. `sit_3` — aufrecht sitzend, Decke ordentlich auf dem Schoß, freundliches, waches Lächeln.
7. `pat_left` — ein Fäustling tätschelt die Wange (Bildseite wie im Skript „links, rechts, beide",
   ein Fäustling an der Wange, Kopf leicht geneigt, Mund kleines Lächeln/neugierig).
8. `pat_right` — der andere Fäustling an der anderen Wange.
9. `pat_both` — beide Fäustlinge an beiden Wangen (herzig, Augen fröhlich oder offen).
10. `tap_nose` — rechter Fäustling tippt an die Nasenstelle (Gesichtsmitte), Brauen fragend, Mund flach.
11. `hover` — beide Fäustlinge offen schwebend vor dem Körper, Blick auf die leeren Hände.
12. `shock` — Augen weit, Brauen hoch, rundes „Oh", Arme leicht nach außen, Körper-Pop-Pose.
13. `ask` — beide Fäustlinge weit nach beiden Seiten gespreizt, Kopf schräg, besorgte Brauen (Vorlage
    `05-ask-viewer.jpg` für Ausdruck/Haltung).
14. `think` — Blick nach oben, ein Fäustling zeigt nach oben, hoffnungsvolles Gesicht (Vorlage `04D`).
15. `swing_edge` — Dreh/Schwung zur Bettkante (rechts), noch ohne Schal; die Decke ist nicht mehr bei ihm.
16. `bed_blanket` — nur das zurückbleibende Decken-Knäuel (ohne Pysio, ohne Bett) als statisches Cutout,
    gleiche Farbe/Falten wie die Cel-Decke aus 1–14.

**Gesichtsvarianten (C-Trick, gleiche Chatkette, `--keep`-Edit „nur das Gesicht ändern"):** nur Augen/
Mund/Brauen ändern, Kopfgröße/-lage pixelgleich; Overlay per Diff-Maske (weich, keine Rechteckkanten,
wie Prototyp C). Mindestens:
- `lie_awake` (Variante zu `lie_sleep`: Augen offen, sanftes Lächeln) → Aufwachen/Blinzeln,
- zu `tap_nose`: irritiert/besorgt, Blick links, Blick rechts,
- zu `pat_both`/`hover`: besorgt, Blick nach unten,
- zu `ask`: Mund zu (Lauschen), Mund halb offen, Mund weit offen (für „Habt ihr meine Karotte gesehen?!"),
- zu `think`: Mund halb offen, Mund weit offen (für „Vielleicht ist sie oben? In meinem Spielzimmer!"),
- ggf. `shock` mit kleinerem Mund für die Blicke danach.
Zielumfang der Gesichtsvarianten: so wenige wie möglich, so viele wie für lesbare Mimik/Mundbewegung
nötig (Richtwert 6–10; im Plan als Prioritätenliste).

**Gedankenblase:** eigenes Cutout `bubble_playroom` — weiche, handgezeichnete weiße Wolken-Blase mit
Tuschekontur und kleinen „Gedankenpunkten" zum Kopf; Inhalt: Dachspielzimmer (runder bunter Teppich,
Regale mit Spielzeug, **rotes Spielzeug-Feuerwehrauto** auf dem Teppich, Rundfenster mit Schnee; kein
Pysio, keine Karotte, keine Schrift). Frischer Gemini-Chat mit Referenzen `06-under-autko.jpg` (Raum) +
`12-thinking-bubbles.jpg` (Blasen-Stil) + Charakter-/Stil-Suffix; Auswahl nach Overlay/Stil-Check.

**Bewährte Cels (Kopien aus `work/art/pilot-aufstehen/assets/pysio/`):** `poses/edge_sit`, `poses/edge_push`,
`poses/land`, `walk/walk_1..4` (mit Schal). Die alten `poses/situp_1..3` liegen nur als Not-Rückfall
(wärmerer Beige-Ton) bereit.

**Overlays (C-Trick, nur wo nötig):** Gesichtsvarianten (s. o.); `scarf_swing.png` als kurzes
Schwing-Overlay (2–3 Frames) beim Schal-Umwerfen; Gedankenblase mit Pop-in/Pop-out über Ganz-Cel-Scale.
Kein Bommel-Wackeln, solange es nicht an einer konkreten Stelle nötig ist (Kosten/Nutzen).

**Decke (Lehre aus dem Pilot — Ein-Duvet-Regel):** Es gibt genau **eine** Decke: das gemalt glatt
ausgebreitete cremeweiße Duvet der Platte ist dieselbe Decke, die in den neuen In-Bett-Cels (`lie_*`,
`yawn_stretch`, `pull`, `sit_*`, `pat_*`, `tap_nose`, `hover`, `shock`, `ask`, `think`, alle aus einer
Chatkette) mitgezeichnet ist (bis zum Kinn → heruntergezogen → auf den Schoß rutschend). Die gezeichneten
Cel-Decken dürfen das gemalte Platten-Duvet überdecken. Sobald Pysio zur Kante schwingt (`swing_edge`,
`edge_sit`, `edge_push`, `land`, `walk_*`), liegt `bed_blanket` (gezeichnetes Knäuel, gleiche Kette,
gleiche Farbe) statisch als zurückgelassene Decke auf dem Bett — von da an unverändert bis zum Schluss;
das glatte Platten-Duvet bleibt drumherum sichtbar. Nie Formschlüssel, nie Morph, kein Farbwechsel, nie
zwei verschiedene Decken. Der Wechsel passiert nur einmal, motiviert durch die Bewegung, per Filmstreifen
geprüft.

**Schal:** Im Bett keiner (Lookdev 03). `scarf_lying.png` liegt statisch am Bettpfosten (wie Pilot). Beim
Aufstehen (S15) wird er genommen: `scarf_swing`-Overlay und danach Cels mit Schal (`edge_sit` usw.).

### 7.5 Blender-Bühne & Bewegung (deterministisch)

- Welt = 1080p-Pixel, orthografische Kamera 1920×1080, feste Kamera, EEVEE Next, Emission-Shader,
  View Transform „Standard", 1 Einheit = 1 px (bewährte Technik aus Prototyp A / Pilot).
- Ebenen (z): Platte 0 < `bed_blanket` 10 < Cels 30 < Gesichts-/Schal-Overlays 40 < Gedankenblase 45 <
  Tür-Maske 60. Feste Reihenfolge, nur Sichtbarkeits-Keys (CONSTANT) für Cel-/Overlay-Wechsel; alle
  Transform-Keys pro Frame gebacken (LINEAR).
- Key-Tabellen (lesbar oben in `tools/make_anim.py`): je Beat Cel-Folge, Root-Position (Bogen), Rotation,
  Scale (Squash & Stretch), Auflagepunkt; dazu Atmung in Holds, Timing der Gesichts-Overlays und der
  Mundwechsel innerhalb der Skript-Fenster. Antizipation vor jedem großen Wechsel (kurz gegenläufig
  stauchen/lehnen), knackige Bögen, Überschwinger + 2–3 Nachschwinger, Landung mit Squash, Pat-Bewegungen
  mit kleinem Mitwippen des Körpers. Holds nie tot (Atmung, leichtes Wiegen, Blinzeln).
- Kein Schatten-Zusatz nötig: die Platte hat gemalte Schatten; Pysio-Cels stehen wie im Pilot direkt auf
  der Platte. Falls eine Phase ohne Kontakt „schwebt", wird das über die Platzierung/Auflagepunkt gelöst.

### 7.6 Prüfungen & Freigabe-Gates

- **Gate 1a — Bauteile Wachen/Aufsitzen:** `lie_sleep`, `lie_awake`, `yawn_stretch`, `pull`, `sit_1..3`,
  `swing_edge`, `bed_blanket` geprüft (Knopfzahl, Mund, Schal-Regel, kein Text, keine Nase, keine
  Extra-Glieder, nichts abgeschnitten); Overlays gegen Lookdev 03 und Platte (Kopf auf Kissen, Decke auf
  Matratze, Bettkante, Decken-Knäuel); Kontaktbogen.
- **Gate 1b — Bauteile Nase-Suche & Idee:** `pat_left/right/both`, `tap_nose`, `hover`, `shock`, `ask`,
  `think` + Gesichtsvarianten (Passung per Diff/Overlay), `bubble_playroom` (Inhalt: Spielzimmer mit
  Feuerwehrauto, keine Karotte, kein Text); Kontaktbögen.
- **Gate 2 — Bewegung in kleinen Clips (Nutzer-Freigabe je Clip):**
  - Clip A: S1–S5 (Schlafen → Aufwachen → Gähnen/Strecken → Decke ziehen → Aufsitzen),
  - Clip B: S6–S11 (Wangen tätscheln → Nasenstelle → besorgtes Tasten → leere Hände → Schreck → Blicke),
  - Clip C: S12–S14 (Frage an uns → Lauschen → Idee mit Gedankenblase),
  - Clip D: S15–S17 (Schal/Dreh zur Kante → Abdrücken → Landung),
  - Clip E: S18 (Rausgehen zur Treppentür, hinter dem Pfosten verschwinden).
  Je Clip: kurzes MP4 + Filmstreifen (jeder 2.–4. Frame in den Übergängen) + Kontaktbogen.
- **Gate 3 — Gesamtsequenz:** MP4 1920×1080, 24 fps, H.264, `.blend`, README, Gesamt-Filmstreifen.
- **Automatische QA:** alle Frames 1920×1080; Bereich außerhalb von Bett/Decke/Figur/Blase pixelgleich
  zur Platte; keine leeren/doppelten Frames; Cel-Wechsel nur innerhalb der geplanten Frames; Mund-
  Overlays nur innerhalb der Pysio-Satzfenster; am Ende ist Pysio vollständig hinter dem Türpfosten.

### 7.7 Risiken & Ausweichwege

| Risiko | Ausweichweg |
|---|---|
| Gemini-Tageslimit blockt die neue Kette | **Harter Stopp**, Nutzer informieren, nach Limit-Reset weitermachen — kein Bau mit verworfener Technik (Rig/Shape-Keys). Reihenfolge/Priorität: erst Wachen/Aufsitzen (Gate 1a), dann Schauspiel (Gate 1b), dann Blase. Zwischen-Rückfall für Vorschau-Clips wären die alten `situp_*`-Cels (wärmerer Beige-Ton, im README als Kompromiss vermerkt), vor Gate 3 durch neue `sit_*` ersetzt. |
| Lange Chatkette driftet (Figur/Decke verändert sich über 15+ Edits) | Jedes Bild nach Erzeugung sichtbar prüfen (Read), Vergleich mit `sit_3`/`lie_sleep` per Overlay; grobe Ausreißer sofort in derselben Kette mit `--keep` nachbessern; falls die Kette unrettbar driftet: zweite Kette mit `sit_3` als Referenzbild für das Schauspiel (Stil-Check per Overlay) |
| Gesichts-Overlay passt nicht pixelgenau | Same-Chat-Edit direkt nach dem Basisbild; Passung per Diff prüfen (wie Prototyp C: außerhalb Gesicht ≈ 0); Maske weich (Diff → dilate → blur); sonst Variante verwerfen statt flicken |
| Gezeichnetes Cel-Duvet und gemaltes Platten-Duvet wirken wie zwei Decken | Prompt auf genau die Platten-/Lookdev-03-Farbe und Faltenstil (cremeweiß, weich) schärfen; Overlay gegen Platte und 03 prüfen; notfalls das gemalte Duvet im Bettbereich mit einem gezeichneten Decken-Cel abdecken (Bettbereich ist von der Pixelgleichheits-QA ausgenommen) |
| Mundbewegung wirkt wie Aufklappen statt Sprechen | 3 Mundstufen (zu/halb/weit) im Rhythmus der Satzfenster wechseln (2–4 Frames je Silbenbetonung), mit leichter Kopf-Neigung/Blinzeln kombinieren; Timing-Tabelle aus Skript-Fenstern; später gegen echte Aufnahmen nachziehen |
| Gedankenblase wirkt aufgesetzt oder off-model | Blase in eigener kurzer Kette mit Lookdev-12-Stil; Farben/Strichstärke gegen Lookdev 06/12; Pop-in mit Überschwinger (Scale 0→1,08→1,0), Halt, Pop-out; im Clip C prüfen |
| `pull`-Übergang (Decke ziehen) wirkt als Bildwechsel | Zusätzliches Zwischen-Cel in derselben Kette, falls nötig (Decke weiter unten, Fäustling noch am Rand); Fäustling-Kontakt zur Deckenkante muss in jedem Frame stimmen; im Clip A prüfen |
| Neue In-Bett-Kette passt nicht durchgehend (Decke/Proportion) | Alle In-Bett-Bilder entstehen in EINER Chatkette; ein misslungenes Bild wird nur in dieser Kette (`--keep`) nachgebessert, nicht in neuem Chat |
| Watscheln wirkt steif (4 Cels) | Bewährte Pilot-Einstellung übernehmen (10–12 fps, Perspektiv-Skalierung); optional Tempo/Timing feinjustieren; kein Neubau im ersten Durchgang |
| Landung → Watscheln (Frontansicht → 3/4) wirkt als Schnitt | Kurzer Settle-Hold auf `land`, dann Watsch-Cel mit kleinem Hüpfer starten; wie im Pilot (dort als stimmig abgenommen) |
| 05B-Halbdrehung an der Tür („Ich suche sie!") fehlt im Ein-Platten-Konzept | Optionales Extra: neues Cel `door_turn` (3/4-Ansicht, halb zurückgedreht, ein Fäustling erhoben, Mund-Overlay) nur wenn Budget und Gate 2 es hergeben; sonst bleibt es beim bewährten Hinauswatscheln |

## 8. Entscheidungen von Claude (bitte beim Lesen mitprüfen)

1. **Neuer Ordner** `work/art/schlafzimmer-aufstehen/`; Pilot- und Prototyp-Ordner bleiben unangetastet
   (Kopien der bewährten Assets). Basis ist der Monorepo-Pfad `channels/pysio/`.
2. **Scope:** kompletter Schlafzimmer-Bogen Beat 03–05A/B inkl. **prominenter Nase-Suche** (03B/03C) und
   **Karotten-Idee mit Gedankenblase** (04D); die Frage an uns (04A–C) ist Teil davon. Kein Treppenaufstieg
   (05C), kein Spielzimmer als Szene.
3. **Platte:** die bewährte Pilot-Platte wird übernommen (keine neue Platte); feste Kamera, kein Zoom.
4. **Bewährte Cels** (`edge_sit`, `edge_push`, `land`, `walk_1..4`) werden wiederverwendet; die gesamte
   In-Bett-Kette (Wachen/Aufsitzen/Schauspiel, ~16 Körper-Cels + Gesichtsvarianten + `bed_blanket`) wird
   in EINER neuen Gemini-Chatkette gezeichnet; die Gedankenblase in einer eigenen kurzen Kette; alte
   `situp_1..3` nur als Not-Rückfall.
5. **Schal-Regel:** kein Schal im Bett; Schal liegt am Bettpfosten und wird beim Aufstehen genommen.
6. **Ein-Duvet-Regel:** Das gemalte Platten-Duvet und die gezeichnete Cel-Decke sind dieselbe Decke
   (cremeweiß); Cel-Decken dürfen das Platten-Duvet überdecken; zurückgelassenes Knäuel als statisches
   Cutout `bed_blanket`; keine Shape-Keys, kein Morph. Der Bettbereich ist von der Pixelgleichheits-QA
   ausgenommen.
7. **C-Overlays gezielt:** Gesichtstausch für Aufwachen, Mimik und Mundbewegung (Pysio-Sätze nach
   Skript-Fenstern), Schal-Schwung, Gedankenblase; kein Bommel-Overlay und keine weiteren Spielereien.
8. **Gemini-Limit = harter Stopp:** kein Weiterbau mit verworfener Technik; nach Reset weitermachen.
9. **Fünf Phasen-Clips (A–E) in Gate 2**, damit die Nase-Suche und das Rausgehen einzeln beurteilt werden
   können; die 05B-Halbdrehung an der Tür ist optionales Extra.

## 9. Offen für den Bau

Prompt-Formulierungen der neuen In-Bett-Phasen und der Gedankenblase, exakte Anker/Skalierungen der neuen
Cels, Fein-Timing der Beats und Mundwechsel, exakte Key-Werte für Antizipation/Überschwinger,
Prioritätenliste und genauer Umfang der Gesichtsvarianten, konkrete QA-Schwellen, Name der Ausgabedateien.

# Pysio Pilot „Aufstehen & die verschwundene Nase" — Bauplan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ein ~27,5-s-Pilotfilm (1080p, 24 fps, stumm), in dem Pysio im Lookdev-Schlafzimmer aufwacht, aufsteht, seine fehlende Nase bemerkt, verzweifelt sucht, uns fragt, aus dem Bett steigt und zur Treppentür watschelt — Pysio exakt im Lookdev-Aussehen, bewegt mit dem Hybrid-Rig in Blender.

**Architecture:** Eine Gemini-Hintergrundplatte + einzeln mit Nano Banana erzeugte, freigestellte Teile (Rig-Teile, pixelgenaue Kopfzustände, gezeichnete Cels für Aufsitzen/Aussteigen/Watscheln). Ein JSON-getriebenes Blender-Skript (`build_scene.py`, aus dem POC abgeleitet) baut Szene, Keyframes, 2-Gelenk-Arm-IK, Kopfwechsel, Cels und Decken-Formschlüssel und rendert deterministisch.

**Tech Stack:** Gemini-App via eigenem Chrome/CDP (Port 9333), Node 22 (`gemini_gen.mjs`), Python 3.7 + numpy/scipy/Pillow (`cut_parts.py`, `align_heads.py`, `qa_checks.py`, `rigmath.py`), Blender 4.5.9 LTS headless (EEVEE Next, Emission, ortho), ffmpeg.

**Spec:** `docs/superpowers/specs/2026-12-20-pysio-pilot-aufstehen-design.md`

## Global Constraints

- Projektordner: `episodes/001-gdzie-jest-moja-marchewka/work/art/pilot-aufstehen/` (alle Pfade unten relativ dazu). Bestehende Ordner `work/art/lookdev/raw/`, `work/references/`, `work/prototypes/`, `work/art/blender-poc/`, `work/art/gemini-anim-poc/`, `work/art/sprite-kit/` **nie** ändern, nur lesen/kopieren.
- Keine ElevenLabs-Aufrufe, 0 Credits. Eigener Chrome nur Port 9333 (Profil `%TEMP%\pysio-sprite-chrome`); Nutzer-Chrome 9222 nie anfassen.
- Bild-Prompts: Charakter-Block aus `lookdev/_pysio.txt` + Nase-ab-Satz („PYSIO HAT KEINE KAROTTENNASE — an der Stelle der Nase nur glatter weißer Schnee.") + Stil-Suffix **wörtlich** aus `content/bible/look.md`. Keine Studio-/Markennamen (kein „Disney", „Asterix" …), keine Schrift in Bildern. Chroma-Hintergrund flaches Teal `#2BA6A6`.
- Pysio-Lock: 3 Schneebälle (Kopf ~40 %), grüne Bommelmütze, Schal rot-orange kariert mit Fransen (Ende vorn links), rote Fäustlinge mit Bündchen + Daumen, **genau 4 Kohleknöpfe (2+2)**, Ruhemund **6 Kohlepunkte** + Mundwinkelstriche (äußere Punkte bleiben bei offenem Mund sichtbar), ohne Nase glatte weiße Stelle. Im Bett **kein Schal** (wie `03-bedroom-wide.jpg`). Karotte im Pilot **nirgends** sichtbar. Kein rotes Auto.
- Film: 1920×1080, 24 fps, ~27,5 s (660 Frames), stumm. Platte 1920×1080 (1344×756 → Lanczos). Blender: 1 Einheit = 1 px, ortho, Emission, View Transform „Standard", Autoren-Koordinaten „top coords" (x rechts, y nach unten).
- Z-Ordnung: Platte 0 < Körper/Pose-Cels 20–25 < Decke 30 < Kopf 40 < Arme 50 (25 hinter der Decke) < vordere Tür-Maske 60.
- Freigabe-Gates: **Gate 1** (Task 8, Bauteile) und **Gate 2** (Task 14, Bewegung) — jeweils anhalten und Nutzer fragen. Kein `git commit` ohne ausdrückliche Nutzerfreigabe.
- Werkzeugpfade: Blender `<TOOLS>/blender-4.5.9-windows-x64/blender.exe`; Python `<PYTHON>/python.exe`; in Git Bash `BL="<TOOLS>/blender-4.5.9-windows-x64/blender.exe"`.
- KI-Bilder nie als „bestanden" melden ohne Sichtprüfung (Kontaktbogen/Overlay lesen); Ausschuss nach `qa/_reject/` verschieben, nie löschen.

## Review Focus

1. **Kopfzustand springt beim Wechsel:** Ein Same-Chat-Edit verschiebt sich um einige Pixel → Gesicht „zuckt" bei jedem Blinzeln. Erwartung: alle Kopfzustände liegen innerhalb ±2 px auf `head_rest.png` (Task 4).
2. **Teal-Saum an weichen Kanten:** Freisteller mit grünem/hellem Halo zerstören die Tuschekontur. Erwartung: Randpixel-Check in `qa_checks.py cutouts` besteht (Task 3, 4, 6, 7).
3. **Stilbruch am Übergang Cel → Rig:** `situp_3` und der Rig-Zustand zu Beginn von P7 (Kopf `rest`, Decke `settle`, Handlage) müssen deckungsgleich sein; sonst springt Pysio beim Rückwechsel (Task 6 Overlay, Task 11 Still bei t=10,3 s).
4. **Arm-IK klappt oder streckt:** Bei fast gestreckten Armen (Wange tippen, Mund)
   darf der Ellbogen nicht umspringen und der Arm nicht unnatürlich lang werden. Erwartung: `solve_two_bone` klemmt auf max. 98 % Reichweite, Filmstreifen P7–P10 ohne Knick (Task 9, 12).
5. **Tür am Ende:** Bei Skalierung 0,62 passt Pysio unter den ~410 px hohen Bogen, und die Tür-Maske verdeckt ihn sauber am rechten Pfosten, ohne die Wand zu beschneiden (Task 5 Maskencheck, Task 13 Stills t=26,0/26,8/27,3 s).

---

### Task 1: Werkstatt & Tool-Check

**Files:**
- Create: `episodes/001-gdzie-jest-moja-marchewka/work/art/pilot-aufstehen/{prompts,assets/raw_gemini,assets/plate,assets/pysio/heads,assets/pysio/poses,assets/pysio/walk,assets/props,tools,out,renders/frames,qa/_reject}` (Ordner)
- Create: `tools/gemini_gen.mjs` (Kopie aus `../blender-poc/tools/gemini_gen.mjs`), `tools/cut_parts.py` (Kopie aus `../blender-poc/tools/cut_parts.py`)
- Create: `qa/tool_check.md`, `assets/manifest.json`

**Interfaces:**
- Produces: `assets/manifest.json` mit Grundgerüst `{"pilot":"pysio-pilot-aufstehen","fps":24,"duration_s":27.5,"resolution":[1920,1080],"assets":[]}`; `tools/gemini_gen.mjs --prompt <f> --out <png> [--ref <img>] [--keep] [--timeout 240]`; `tools/cut_parts.py <src_dir> <dst_dir> [--names a.png,b.png] [--t0 18] [--t1 60]`.

- [ ] **Step 1: Ordner und Werkzeugkopien anlegen** (`cp` der beiden Dateien; `mkdir -p` aller Ordner).
- [ ] **Step 2: Eigenen Chrome starten und Tool-Check ausführen.** Falls `curl -s http://127.0.0.1:9333/json/version` leer: `"/c/Program Files (x86)/Google/Chrome/Application/chrome.exe" --remote-debugging-port=9333 --user-data-dir="$TEMP/pysio-sprite-chrome" https://gemini.google.com/app &` (Hintergrund), 10 s warten, `curl -s http://127.0.0.1:9333/json/list | grep -c gemini.google.com` ≥ 1.
- [ ] **Step 3: Weitere Werkzeuge prüfen:** `"$BL" --version` (4.5.9), `<PYTHON>/python.exe -c "import numpy, scipy, PIL; print('ok')"`, `node --version` (22), `ffmpeg -version`.
- [ ] **Step 4: Ergebnis in `qa/tool_check.md` festhalten** (Datum, Versionen, Chrome-Status, ob Gemini eingeloggt wirkt — falls nicht eingeloggt: stoppen und Nutzer bitten, sich im 9333-Fenster anzumelden).

### Task 2: Hintergrundplatte Schlafzimmer

**Files:**
- Create: `prompts/00_plate_bedroom.txt`, `tools/run_gen_plate.sh`, `assets/raw_gemini/plate_bedroom.png`, `assets/plate/plate_bedroom_1080p.png`, `qa/01_plate_vs_lookdev.jpg`, `tools/qa_checks.py`

**Interfaces:**
- Produces: `assets/plate/plate_bedroom_1080p.png` (1920×1080 RGB, leeres Schlafzimmer, Kissen + Bett statisch, keine Decke, kein Pysio, kein Auto, keine Karotte); `qa_checks.py` mit Unterbefehlen `plate`, `cutouts <dir>`, `heads`, `door_mask`, `static_region`, `grip_follow`, `frames` (Exit-Code 0 = bestanden, Ausgabe `OK <check>` / `FAIL <check>: <grund>`).

- [ ] **Step 1: Prompt schreiben.** Inhalt: leeres Schlafzimmer wie Referenz `../lookdev/raw/03-bedroom-wide.jpg` (über `--ref`), Aufbau der bewährten POC-Platte (`../blender-poc/assets/plate_empty_room_1080p.png` als Kompositionsvorbild im Prompt beschreiben: ganzes Bett links, Rundfenster Mitte, runde Treppentür rechts); Bett LEER, ein großes weißes Kissen am Kopfende, KEINE Decke, KEIN Pysio, KEIN rotes Auto, KEINE Karotte, Spielzeug-Ecke links unten (Dino, Bausteine, Brettspiel ohne Schrift), untere ~12 % ruhiger Holzboden, + Stil-Suffix wörtlich aus `look.md`.
- [ ] **Step 2: `tools/run_gen_plate.sh`** = `node tools/gemini_gen.mjs --prompt prompts/00_plate_bedroom.txt --out assets/raw_gemini/plate_bedroom.png --ref ../lookdev/raw/03-bedroom-wide.jpg --timeout 240`; ausführen (bei Fehlschlag/off-model: Prompt präzisieren, neuer Lauf, Fehlversuch nach `qa/_reject/`).
- [ ] **Step 3: Auf 1920×1080 bringen** (Lanczos, RGB → `assets/plate/plate_bedroom_1080p.png`; Skript `tools/prep_plate.py`). Falls das neue Bild schlechter ist als die POC-Platte: POC-Platte übernehmen und das in `qa/tool_check.md` vermerken.
- [ ] **Step 4: `tools/qa_checks.py plate` implementieren und laufen lassen:** Datei existiert, Größe exakt 1920×1080, Modus RGB. Erwartet: `OK plate`.
- [ ] **Step 5: Sichtprüfung:** `qa/01_plate_vs_lookdev.jpg` (Platte | `03-bedroom-wide.jpg` | POC-Platte nebeneinander) erzeugen und ansehen: Stil, Palette, Tusche, Möbel gemäß `tree-house.md`, kein Auto, ein Kissen, kein Pysio, kein Text.
- [ ] **Step 6: In `assets/manifest.json` eintragen** (`kind:"plate"`, Quelle, Prompt).

### Task 3: Pysio-Rig-Teile (stehend, ohne Nase)

**Files:**
- Create: `prompts/10_torso.txt`, `11_arm_upper.txt`, `12_forearm_relaxed.txt`, `13_forearm_grip.txt`, `14_forearm_open.txt`, `15_foot.txt`, `16_scarf_worn.txt`, `17_scarf_lying.txt`, `18_scarf_swing.txt`, `tools/run_gen_parts.sh`, `tools/prep_cutouts.sh`
- Create: `assets/raw_gemini/{torso,arm_upper,forearm_relaxed,forearm_grip,forearm_open,foot,scarf_worn,scarf_lying,scarf_swing}.png`, `assets/pysio/{torso,arm_upper,forearm_relaxed,forearm_grip,forearm_open,foot,scarf_worn,scarf_lying,scarf_swing}.png` (+ `_mirror.png` für `arm_upper`, `forearm_*`, `foot`), `qa/02_parts_sheet.jpg`, `qa/03_parts_vs_master.jpg`

**Interfaces:**
- Produces: freigestellte RGBA-Teile in `assets/pysio/` (tight crop wie `cut_parts.py`), Anker in `manifest.json` (`pivot` = top-coords im Teilbild). Bedeutungen: `torso` (mittlerer+unterer Schneeball, 4 Knöpfe), `arm_upper` (Schnee-Oberarm, Pivot = Schulter), `forearm_*` (Unterarm+Fäustling; Pivot = Ellbogen), `foot` (Pivot = Fußmitte unten), `scarf_worn` (um den Hals, Ende vorn links), `scarf_lying` (zusammengelegt), `scarf_swing` (wehend).

- [ ] **Step 1: Prompts schreiben** — jeder mit Charakter-Block, Nase-ab-Satz, Teal-Hintergrund („einfarbiger flacher blaugrüner Hintergrund #2BA6A6, keine Szene, kein Boden, kein Schatten"), Stil-Suffix. `torso`: „nur der mittlere und untere Schneeball mit genau vier runden Kohleknöpfen (zwei auf dem mittleren, zwei auf dem unteren), ohne Kopf, ohne Arme, ohne Schal". `forearm_*`: „nur ein Arm: kurzes Schnee-Ärmchen mit rotem Fäustling, geripptem Bündchen und sichtbarem Daumen; [relaxed: entspannt geschlossen | grip: fest zupackend, Faust geschlossen | open: offen gespreizt, Handfläche zu uns]". `scarf_*` wie in Design 7.4.
- [ ] **Step 2: `tools/run_gen_parts.sh`:** frischer Chat `--ref ../lookdev/raw/01-portrait-b.jpg` mit `12_forearm_relaxed.txt`, alle weiteren mit `--keep`; am Ende `ls -la assets/raw_gemini`.
- [ ] **Step 3: Freistellen:** `<PYTHON>/python.exe tools/cut_parts.py assets/raw_gemini assets/pysio --names torso.png,arm_upper.png,forearm_relaxed.png,forearm_grip.png,forearm_open.png,foot.png,scarf_worn.png,scarf_lying.png,scarf_swing.png`; Spiegelungen per `prep_cutouts.py` (PIL `ImageOps.mirror`, `_mirror.png`).
- [ ] **Step 4: `qa_checks.py cutouts assets/pysio` implementieren und laufen lassen:** jede PNG ist RGBA, Alpha-Deckung 5–70 %, Anteil halbtransparenter Randpixel mit Teal-Nähe (Distanz < 30 zu `#2BA6A6`) < 8 %. Erwartet: `OK cutouts`.
- [ ] **Step 5: Sichtprüfung:** `qa/02_parts_sheet.jpg` (alle Teile auf Schachbrett/Farbe mit Namen) und `qa/03_parts_vs_master.jpg` (Torso/Fäustling/Schal neben Ausschnitten von `01-portrait-b.jpg`). Lock prüfen: 4 Knöpfe, Daumen, Bündchen, Schal-Fransen.
- [ ] **Step 6: Pivots/Anker in `manifest.json` eintragen.**

### Task 4: Kopf-Bibliothek (17 Zustände, pixelgenau)

**Files:**
- Create: `prompts/20_head_rest.txt` … `prompts/2x_*.txt` (Zustände: `rest, sleep, blink, half, awake, yawn, stretch, worried, hm, oh, shocked, look_left, look_right, look_down, talk_medium, talk_wide, sad`), `tools/run_gen_heads.sh`, `tools/align_heads.py`
- Create: `assets/raw_gemini/head_<state>.png`, `assets/pysio/heads/head_<state>.png` (volle 1344×756 RGBA, **nicht** beschnitten), `assets/pysio/heads/_align.json`, `qa/04_heads_sheet.jpg`, `qa/05_heads_alignment.jpg`

**Interfaces:**
- Produces: `assets/pysio/heads/head_<state>.png` alle 1344×756 RGBA, gleiche Lage; `_align.json` `{state:{dx,dy,score}}`; gemeinsamer Kopf-Pivot `pivot_head` (top-coords auf 1344×756, in `manifest.json`).

- [ ] **Step 1: Prompt `20_head_rest.txt`** (Basis): Pysio-Kopf wie `01-portrait-b.jpg` (über `--ref`), **ohne Karottennase** (glatter weißer Schnee), grüne Bommelmütze, Wangen, offene Augen mit Pupillen nach vorn, neutrale Brauen, Ruhelächeln aus genau 6 Kohlepunkten mit Mundwinkelstrichen; auf Teal, nur der Kopf. Erzeugen.
- [ ] **Step 2: Die 16 Edit-Prompts** („Gleiches Bild, gleicher Kopf, gleiche Mütze, gleicher Bommel, gleiche Größe, gleiche Position, gleicher Teal-Hintergrund — ändere NUR den Gesichtsausdruck: … Nichts anderes ändern.") für alle Zustände; `tools/run_gen_heads.sh`: Basis ohne `--keep`, alle anderen mit `--keep`.
- [ ] **Step 3: Freistellen ohne Beschnitt:** `cut_parts.py` mit `--crop 0 0 1344 756` (neue Option: kein Tight-Crop, volle Bildfläche) → `assets/pysio/heads/`. (Alternativ kleines Skript `prep_heads.py`, das ohne Crop freistellt.)
- [ ] **Step 4: `tools/align_heads.py --dir assets/pysio/heads --ref head_rest.png`** implementieren: Alpha-Phasenkorrelation (numpy FFT) jedes Zustands gegen `head_rest`; Verschiebung ≤ 2 px → `dx=dy=0`; sonst Bild um `(-dx,-dy)` verschieben (Kanten transparent auffüllen) und Werte in `_align.json`.
- [ ] **Step 5: `qa_checks.py heads`:** alle 17 Dateien 1344×756 RGBA; nach Alignment Restversatz ≤ 2 px (Phasenkorrelation); Alpha-Deckung 10–60 %; kein Teal-Saum. Erwartet: `OK heads`.
- [ ] **Step 6: Sichtprüfung:** `qa/04_heads_sheet.jpg` (17 Zustände beschriftet, auf Plattenfarbe) und `qa/05_heads_alignment.jpg` (Überlagerung `head_rest` 50 % + `head_yawn`, `head_shocked`, `head_sad`: Mütze/Wangen müssen deckungsgleich sein, nur Gesicht ändert sich). Lock je Zustand prüfen (6 Punkte, äußere Punkte bei offenem Mund, keine Nase). Ausschuss → `qa/_reject/`.
- [ ] **Step 7: `pivot_head` bestimmen** (Halsmitte/Kinnpunkt auf `head_rest`) und in `manifest.json` eintragen.

### Task 5: Decke & Tür-Maske

**Files:**
- Create: `tools/prep_mask.py`, `assets/plate/door_fg_mask.png`, `assets/props/blanket.png`, `qa/06_blanket_qa.jpg`, `qa/07_door_mask_qa.jpg`
- Modify: `tools/qa_checks.py` (Unterbefehl `door_mask`)

**Interfaces:**
- Produces: `assets/plate/door_fg_mask.png` (1920×1080 RGBA, Alpha nur 0/255, deckt den rechten Mauerpfosten/Sturz der Treppentür, Türöffnung transparent); `assets/props/blanket.png` (Decke; Basis/Formschlüssel-Werte für `animation.json`).

- [ ] **Step 1: Decke vorbereiten:** `../blender-poc/assets/cutouts/blanket.png` nach `assets/props/blanket.png` kopieren; `blanket`-Block aus `../blender-poc/animation.json` (grid, basis, grip_uv, states, shape_keys, breath_scale_y) als Startwerte übernehmen und an die neue Platte anpassen (Basis-Rechteck messen: Decke liegt im Ruhezustand auf dem Bett, Kante unter Pysios Kinn).
- [ ] **Step 2: Tür-Maske bauen** (`tools/prep_mask.py`: Polygonzug in Top-Coords um den rechten Pfosten/Sturz der Tür auf der Platte — Koordinaten aus der Platte ablesen, z. B. per Vorschau-PNG mit Raster; Maske = Plattenpixel innerhalb des Polygons, außen Alpha 0).
- [ ] **Step 3: `qa_checks.py door_mask`:** 1920×1080 RGBA, Alpha nur {0,255}, alle deckenden Pixel bei x ≥ 1350, kein deckendes Pixel im Türinneren (Rechteck der Öffnung in `animation.json` unter `qa.door_opening`), deckende Fläche 4–15 % des Bildes. Erwartet: `OK door_mask`.
- [ ] **Step 4: Sichtprüfung:** `qa/06_blanket_qa.jpg` (Decke über der Platte in `drape`-Stellung, Deckung mit Kissen/Bett), `qa/07_door_mask_qa.jpg` (Platte + Maske rot eingefärbt: nur Pfosten/Sturz, Öffnung frei).

### Task 6: Gezeichnete Cels — Aufsitzen & Aussteigen

**Files:**
- Create: `prompts/30_situp_1.txt`, `31_situp_2.txt`, `32_situp_3.txt`, `33_edge_sit.txt`, `34_edge_push.txt`, `35_land.txt`, `tools/run_gen_poses.sh`
- Create: `assets/raw_gemini/{situp_1,situp_2,situp_3,edge_sit,edge_push,land}.png`, `assets/pysio/poses/<name>.png`, `qa/08_poses_sheet.jpg`, `qa/09_situp3_vs_rig.jpg`, `qa/10_poses_in_plate.jpg`

**Interfaces:**
- Produces: sechs Cel-Freisteller in `assets/pysio/poses/` mit `pivot` in `manifest.json` (Bezugspunkt: untere Mitte des Schneekörpers bzw. bei `edge_*`/`land` die Fußmitte). `situp_*` enthalten die Schoßdecke; `edge_*`/`land` ohne Decke/Bett.

- [ ] **Step 1: Cels erzeugen (zwei Chats):** Chat 1 `--ref ../lookdev/raw/03-bedroom-wide.jpg`: `situp_1` (halb aufgerichtet, Decke rutscht vom Körper, beide Fäustlinge an der Decke), `situp_2` (fast aufrecht, Decke auf dem Schoß), `situp_3` (aufrecht, Decke zusammengeschoben auf dem Schoß, Hände darauf, Kopf `rest`, Blick nach vorn) — jeweils `--keep`. Chat 2 `--ref ../lookdev/raw/01-portrait-b.jpg`: `edge_sit` (sitzt an der vorderen Bettkante, Beine/Füßchen hängen herunter, Hände stützen neben sich), `edge_push` (lehnt sich vor, drückt sich mit den Händen ab, Füße setzen auf), `land` (Landung auf dem Boden: Knie leicht gebeugt, Ärmchen hoch, Schal in Schwung, Gesicht entschlossen-freudig). Alle ohne Nase, ohne Bett, auf Teal.
- [ ] **Step 2: Freistellen** mit `cut_parts.py` nach `assets/pysio/poses/`; `qa_checks.py cutouts assets/pysio/poses`.
- [ ] **Step 3: Sichtprüfung `qa/08_poses_sheet.jpg`:** Lock je Cel (4 Knöpfe wo sichtbar, 6-Punkt-Mund wo geschlossen, keine Nase, Schal/Fransen, Fäustlinge mit Daumen), Stil kongruent zu den Rig-Teilen. Ausschuss → `qa/_reject/`.
- [ ] **Step 4: Einpassung in die Platte** (`tools/prep_poses.py`): Pivots so setzen, dass `situp_1..3` über dem Bett liegen (Schoßdecke an der Decken-Basis) und `edge_sit` an der vorderen Bettkante, `land` auf dem Boden davor; Kontrollbild `qa/10_poses_in_plate.jpg` (alle sechs auf der Platte mit Beschriftung).
- [ ] **Step 5: `situp_3` gegen den Rig-Endstand prüfen:** `qa/09_situp3_vs_rig.jpg` — `situp_3` 50 % überlagert mit einem Vorschau-Render des Rigs in P7-Startpose (Kopf `rest`, Decke `settle`, Hände auf der Decke). Abweichungen bei Kopflage/Größe/Deckenkontur als Sollwerte fürs Rig (Task 11) notieren; `situp_3` nur dann neu erzeugen, wenn es in sich fehlerhaft ist.

### Task 7: Gezeichnete Cels — Watschel-Zyklus (3/4)

**Files:**
- Create: `prompts/40_walk_1.txt` … `43_walk_4.txt`, `tools/run_gen_walk.sh`
- Create: `assets/raw_gemini/walk_{1..4}.png`, `assets/pysio/walk/walk_{1..4}.png`, `qa/11_walk_sheet.jpg`, `qa/12_walk_vs_master.jpg`

**Interfaces:**
- Produces: vier Cel-Freisteller `assets/pysio/walk/walk_1..4.png` in derselben 3/4-Ansicht nach rechts, gleiche Figurgröße, Fußkontakt jeweils auf gleicher Höhe (Pivot = Standlinie Mitte).

- [ ] **Step 1: Prompt `40_walk_1.txt`** (`--ref ../lookdev/raw/01-portrait-b.jpg`): Pysio im Gehen in **Dreiviertelansicht nach rechts** (Körper leicht nach vorn geneigt, ein Füßchen vorn aufgesetzt, das andere hinten abrollend, Ärmchen im Gegenschwung, Schal weht nach hinten links, Bommel schwingt, Blick nach vorn rechts, entschlossen-freudig, **ohne Nase**, Mund kleiner entschlossener 6-Punkt-Mund), ganze Figur, auf Teal, Charakter-Block + Stil-Suffix. Die drei Folge-Prompts (`--keep`): gleiche Figur, gleiche Ansicht, gleiche Größe — nur Bein-/Arm-/Schalstellung ändert sich (Zwischenschritt, Kontakt rechts, Zwischenschritt).
- [ ] **Step 2: Freistellen** nach `assets/pysio/walk/`, `qa_checks.py cutouts assets/pysio/walk`.
- [ ] **Step 3: Größe/Standlinie normalisieren** (`tools/prep_walk.py`): alle vier auf gleiche Figurenhöhe skalieren (Faktor notieren), untere Alpha-Kante auf gleiche y (Standlinie), Pivot = (Mitte der Standfläche, Standlinie).
- [ ] **Step 4: Sichtprüfung:** `qa/11_walk_sheet.jpg` (4 Phasen), `qa/12_walk_vs_master.jpg` (Phase 1 neben `01-portrait-b.jpg` und `03-bedroom-wide.jpg`: Mütze, Schal, 4 Knöpfe, Fäustlinge, Proportionen). Bei off-model: neuer Anlauf; wenn nach 3 Anläufen nicht überzeugend → Rückfall laut Design 7.7 (Pilot endet auf `land`), Nutzer informieren.

### Task 8: Manifest, Gate-1-Paket — **STOPP für Nutzer-Freigabe**

**Files:**
- Create: `tools/make_gate1.py` (baut `qa/gate1_overview.jpg`: Platte, Teile, Kopfzustände, Posen, Watschel-Cels, Overlays auf einem Blatt), `qa/gate1_report.md`

**Interfaces:**
- Consumes: alle Assets aus Tasks 2–7, `assets/manifest.json`.
- Produces: `qa/gate1_report.md` mit Tabelle (Asset, Datei, Status ok/reject, offene Schwächen) und `qa/gate1_overview.jpg`.

- [ ] **Step 1: `manifest.json` vervollständigen** (jedes Asset mit Datei, Art, Größe, Pivot, Quelle/Prompt, Status).
- [ ] **Step 2: `qa_checks.py plate|cutouts|heads|door_mask` alle laufen lassen** — Ausgabe in `qa/gate1_report.md` kopieren.
- [ ] **Step 3: `qa/gate1_overview.jpg` erzeugen und ansehen.**
- [ ] **Step 4: **STOPP.** Dem Nutzer Gate 1 vorlegen (Übersichtsblatt + ggf. Overlays zeigen, Pfade nennen, offene Schwächen ehrlich benennen) und auf Freigabe oder Korrekturen warten. Erst nach OK mit Task 9 beginnen.**

### Task 9: `rigmath.py` — Deckenpunkte & Zwei-Gelenk-IK (reine Mathematik)

**Files:**
- Create: `tools/rigmath.py`, `tests/test_rigmath.py`

**Interfaces:**
- Produces:
  - `blanket_point(u, v, shape_vals, blanket_cfg) -> (x, y_top)` (Formel wie `../blender-poc/tools/build_scene.py`: `state_local`, `state_delta`, `drape/pull/settle`; `v>=0.999` → `v_top_edge(u)` über `alpha_bounds`).
  - `solve_two_bone(shoulder, target, l1, l2, pole=(0.0, -1.0), max_reach=0.98) -> (angle_upper_deg, angle_lower_abs_deg)` in Top-Coords-Mathematik (Winkel 0° = +x, positiv = im Bild im Uhrzeigersinn, weil y nach unten zeigt); Ziel wird auf `max_reach*(l1+l2)` geklemmt; Ellbogen auf der Seite von `pole`.
  - `sway(angle_deg, lag_frames)` nicht nötig — Follow-through wird als Key-Track gebaut.

- [ ] **Step 1: `tests/test_rigmath.py` schreiben** (ohne pytest, `assert` + `print('OK')`): `blanket_point(0.5, 0.0, (0,0,0), cfg)` == Basisposition; `solve_two_bone((0,0),(50,0),40,40)` → unterer Winkel == oberer Winkel, Abstand Schulter→Ziel == 50 ± 0,01; Ziel bei (500,0) → Reichweite = `max_reach*80`; Ziel oberhalb/unterhalb: Ellbogen liegt auf `pole`-Seite; Rückgabe in Grad.
- [ ] **Step 2: Test laufen lassen** `<PYTHON>/python.exe tests/test_rigmath.py` → FAIL (`ModuleNotFoundError`).
- [ ] **Step 3: `tools/rigmath.py` implementieren** (Kosinus-Satz + `atan2`; Import in Blender-Python und System-Python 3.7 muss gehen, nur `math`).
- [ ] **Step 4: Test erneut laufen lassen** → `OK rigmath`.

### Task 10: `build_scene.py` v3 — JSON-getriebenes Hybrid-Rig

**Files:**
- Create: `tools/build_scene.py` (aus `../blender-poc/tools/build_scene.py` abgeleitet: Kamera, Materialien, `build_grid_mesh`, `key_visible`, `set_interp`, `all_fcurves`, Boil, Blankett-Gitter übernehmen; Steuerungs-/Teile-Teil neu), `tools/animation.json` (Gerüst mit `meta`, `plate`, `blanket`, leeren `nodes/sprites/arms/cels`)

**Interfaces:**
- Consumes: `tools/rigmath.py` (per `sys.path.insert`), Assets aus Tasks 2–7.
- Produces: `build_scene.py --config animation.json [--stills a,b,c] [--frames A B] [--render DIR] [--blend PATH] [--boil 0|1] [--percent 100] [--samples 16]` mit JSON-Schema:
  - `meta {name, fps, duration_s, resolution}`; `plate {file, z}`; `blanket` (POC-Format + `visible: [[t0,t1],…]`).
  - `nodes {name: {parent?, pos?: [[t,x,y],…], rot?: [[t,deg],…], scale?: [[t,sx,sy],…], visible?: [[t0,t1],…], z?: [[t,z]|number]}}` — `pos` in Top-Coords (bei `parent` relativ zu dessen Ursprung), Winkel in Grad (positiv = im Bild im Uhrzeigersinn), Skalierung um den Knoten-Ursprung.
  - `sprites {name: {node, pivot:[px,py], z?, scale?, file? | files+swap:[[t,name]…] ("none" erlaubt) | frames+play:[[t0,t1]…]+rate_fps, sway?: [[t,deg]…]}}` — `pivot` in Top-Coords des Sprite-Bildes, das auf den Knoten-Ursprung gelegt wird; `swap`/`frames` schalten per konstantem Key; `sway` ist zusätzliche lokale Rotation um den Pivot.
  - `arms [{id, node:"body", shoulder:[x,y] (Top-Coords im Körper-Koordinatensystem = Welt bei Ruhe), z, visible?, upper:{file,pivot,length,art_angle}, lower:{files,swap,pivot,hand_point:[hx,hy],art_angle}, target:"hand_R", pole:[dx,dy]}]` — pro Frame (oder pro Keyzeit) werden `hand_R`-Positionen aus dem Ziel-Knoten gelesen, Winkel via `solve_two_bone` berechnet und als Keyframes auf Ober-/Unterarm-Objekte geschrieben (Oberarm-Ursprung = `shoulder` am Körper-Knoten; Unterarm-Ebene als Kind des Oberarms am Ellbogen).
  - `cels {track: [[t,"situp_1"]…], files: {name: file}, pivots: {name: [x,y]}, z}` — vollflächige Cel-Sprites (1920×1080-Ebenen wie die Platte, Bildinhalt des Cels bereits an der richtigen Stelle; `pivot` dann `[0,0]`).
  - `qa {static_rects: [{t0,t1,rect:[x0,y0,x1,y1]}], door_opening: [x0,y0,x1,y1]}`.
- [ ] **Step 1: Gerüst `animation.json` + `build_scene.py` anlegen**; im ersten Durchlauf nur Platte + Tür-Maske (sichtbar) + Decke (`drape`-Form) rendern.
- [ ] **Step 2: Smoke-Test:** `"$BL" -b --factory-startup -P tools/build_scene.py -- --stills 1 --percent 50` → `renders/stills/still_0001.png` 960×540; Platte + Decke sichtbar, keine Fehler im Log (`grep -i "error\|traceback"` leer).
- [ ] **Step 3: `qa_checks.py frames`-Hilfsfunktion** für spätere Aufgaben: `static_rects` gegen Platte vergleichen (max. absoluter Unterschied == 0 außerhalb der bewegten Bereiche; bei `--percent 100`).
- [ ] **Step 4: Volltest mit Kopf-Austausch und einem IK-Arm** (Testwerte in `animation.json`, danach wieder leeren): 3 Stills zu Zeiten mit verschiedenen Kopfzuständen und Handzielen rendern, Sichtprüfung: Kopf wechselt ohne Versatz, Arm erreicht Ziel, Ellbogen auf `pole`-Seite.

### Task 11: Animation P1–P6 (Schlafen → Aufsitzen) — Rig + Cels

**Files:**
- Modify: `tools/animation.json` (Nodes `root, body, head, hand_R, hand_L`, Sprites `torso, head(swap), arm, foot`, Decken-Keys, `cels`-Track für `situp_1..3`)
- Create: `qa/21_filmstrip_p1_p6.jpg` (Stills bei 1,0 / 3,8 / 4,3 / 5,0 / 5,9 / 6,8 / 7,6 / 8,4 / 8,8 / 9,2 / 9,8 / 10,2 / 10,4 s), `renders/stills/*`

**Interfaces:**
- Consumes: Schema aus Task 10, Assets aus Tasks 3–6.
- Produces: keybare P1–P6 in `animation.json` gemäß Zeitleiste (Design 7.2): P1 0,0–4,0 schlafen/atmen; P2 4,0–4,6 Augen auf + Doppel-Blinzeln (`sleep→awake→blink→awake→blink→awake`); P3 4,6–6,2 Gähnen + V-Stretch (`yawn`/`stretch`, Arme hoch, Bommel hebt); P4 6,2–7,2 Arme runter, rechte Hand `grip` an Deckenkante (`blanket.grip_uv`), linke auf Matratze; P5 7,2–8,5 Decke `pull` 0→1, Hand folgt Griffpunkt; P6 8,5–10,3 Cels `situp_1→situp_2→situp_3`, Rig-Körper/Kopf/Arme/Decke aus, am Ende Cel aus.

- [ ] **Step 1: P1–P2 keyen** (Atmung Decke `breath_scale_y`, Kopf `sleep`, dann Blinzeln), Stills 1,0 / 3,8 / 4,3 s rendern und ansehen.
- [ ] **Step 2: P3–P5 keyen** (Arme 2-teilig über `hand_R/hand_L`, Handzustand `grip`, Decken-`pull`-Kurve, Z-Sprung Arm hinter/vor Decke an der Kante), Stills 5,0 / 5,9 / 6,8 / 7,6 / 8,4 s rendern; `qa_checks.py grip_follow` (Abstand Fäustling-Mittelpunkt zu `blanket_point(grip_uv)` ≤ 2 px für t ∈ [7,4; 8,5]) → `OK grip_follow`.
- [ ] **Step 3: P6-Cels keyen** (Umschaltzeiten 8,5 / ~8,95 / ~9,4 / Ende 10,3; Cels mit `pivot [0,0]` deckungsgleich in der Platte), Stills 8,8 / 9,2 / 9,8 / 10,2 / 10,4 s.
- [ ] **Step 4: Filmstreifen `qa/21_filmstrip_p1_p6.jpg` bauen und ansehen:** Posenfolge lesbar, keine Sprünge, Übergang `situp_3` → P7-Rig geprüft (Review Focus 3), Decke folgt der Hand, Hände erscheinen nicht aus dem Nichts.

### Task 12: Animation P7–P14 (Wangen tätscheln, Nasenstelle, Schreck, Frage)

**Files:**
- Modify: `tools/animation.json` (Kopf-Swap-Track, `hand_R/hand_L`-Ziele für P7–P13, Handzustände `relaxed/open`, Decke `settle`, Body-Squash für P11)
- Create: `qa/22_filmstrip_p7_p14.jpg` (Stills bei 10,6 / 11,4 / 12,4 / 13,2 / 14,0 / 15,0 / 15,9 / 16,8 / 17,2 / 17,8 / 18,2 / 18,9 / 19,4 / 20,2 / 21,0 / 21,8 / 22,6 / 23,3 s)

**Interfaces:**
- Consumes: Task 10/11.
- Produces: P7 10,3–12,8 Wangen tätscheln (links, rechts, beide; Kopf `rest`); P8 12,8–14,4 rechter Fäustling zur Gesichtsmitte, tipp–halten–tipp, `rest→worried`; P9 14,4–16,2 `hm`, schnelleres Tippen (3×), Brauen hoch, Blick `look_left`/`look_right`; P10 16,2–17,4 `look_down` (auf die Hände), dann `worried` hoch; P11 17,4–18,6 `shocked`/`oh`, Körper-Pop (Squash 1,08→0,96→1,02), Bommel hüpft (Kopf-Node-Rotation + Nachfedern); P12 18,6–19,8 `look_left`/`look_right`/`look_down`; P13 19,8–23,2 `worried` + `talk_medium`/`talk_wide` im Wechsel (geplant 20,1–23,0 s, stumm), Hände `open` seitlich; P14 23,2–24,0 Halt, Blick zur Tür (`look_right`), dann Schal-Aufnahme vorbereiten (Details Task 13).

- [ ] **Step 1: P7–P8 keyen** (Handziele an den Wangen/mitten Gesicht, Handzustand `relaxed`; Z sicher > 50 vor dem Kopf), Stills 10,6–14,0 s rendern; Filmstreifen ansehen: Hände berühren die Wangen sichtbar, Arme ohne Knick/Umschlagen (Review Focus 4).
- [ ] **Step 2: P9–P12 keyen** (Kopf-Swaps an Blinzlern/Bewegungen, schnelle Tipp-Serie, Schreck-Pop mit Überschwingen), Stills 15,0–19,4 s.
- [ ] **Step 3: P13–P14 keyen** (Mundwechsel `talk_medium`/`talk_wide` im Rhythmus der geplanten Silben, Hände `open`), Stills 20,2–23,3 s.
- [ ] **Step 4: Filmstreifen `qa/22_filmstrip_p7_p14.jpg` ansehen:** Mimik liest sich, Köpfe springen nicht (Review Focus 1), Arme plausibel, keine Nase, 6-Punkt-Mund/4 Knöpfe in allen Stills.

### Task 13: Animation P14–P16 (Schal, Aussteigen, Watscheln zur Tür)

**Files:**
- Modify: `tools/animation.json` (Sprites `scarf_lying/scarf_worn/scarf_swing`, Cel-Track `edge_sit, edge_push, land`, Walk-Sprite `frames: walk_1..4`, Node `walk` mit Pfad/Skalierung, Tür-Maske `visible` ab ~26,2 s, Rig aus)
- Create: `qa/23_filmstrip_p14_p16.jpg` (Stills bei 23,5 / 23,9 / 24,3 / 24,8 / 25,2 / 25,6 / 26,0 / 26,4 / 26,8 / 27,2 / 27,5 s)

**Interfaces:**
- Consumes: Task 10–12, Assets aus Task 3/6/7, Maske aus Task 5.
- Produces: P14 23,2–24,0 Schal vom Bettpfosten → `scarf_swing` → `scarf_worn` (Schwung mit Bogen); P15 24,0–25,4 `edge_sit` → `edge_push` → `land` (Bodenkontakt mit Squash-Still + Nachfedern); P16 25,4–27,5 Walk-Cels im Zweier-Takt (12 Zeichnungen/s) auf Pfad von der Bettkante schräg nach rechts hinten zur Tür, Skalierung 1,0 → 0,62, ab ~26,2 s hinter der Tür-Maske verschwindend, letzter Halt 27,3–27,5 (Maske verdeckt).

- [ ] **Step 1: P14–P15 keyen**, Stills 23,5–25,6 s rendern und ansehen: Schal-Übergang liest sich als ein Schwung; `edge_sit/edge_push/land` sitzen räumlich korrekt an Bettkante/Boden (Füße auf dem Boden, keine Überlappungsfehler mit Bett).
- [ ] **Step 2: P16 keyen** (Pfad, Skalierung 1,0→0,62, Cels 12/s, Maske), Stills 26,0 / 26,4 / 26,8 / 27,2 / 27,5 s; prüfen (Review Focus 5): bei Skalierung 0,62 passt Pysio unter den Bogen, Maske schneidet ihn nur am rechten Pfosten, Wand intakt.
- [ ] **Step 3: Filmstreifen `qa/23_filmstrip_p14_p16.jpg` ansehen.**

### Task 14: Bewegungs-QA & Vorschau-MP4 — **STOPP für Nutzer-Freigabe (Gate 2)**

**Files:**
- Create: `tools/render_preview.sh` (Frame-Render + ffmpeg-Encode), `out/pilot_aufstehen_preview_24fps.mp4`, `qa/motion_report.md`

**Interfaces:**
- Consumes: komplettes `animation.json`.
- Produces: Vorschau-MP4 (1920×1080, 24 fps, H.264, yuv420p, crf 18), QA-Bericht.

- [ ] **Step 1: Alle 660 Frames rendern** (`"$BL" -b --factory-startup -P tools/build_scene.py -- --frames 1 660 --render renders/frames`; erwartete Dauer ~3–5 min bei ~0,4 s/Frame).
- [ ] **Step 2: `qa_checks.py frames renders/frames`:** 660 Dateien, alle 1920×1080; `static_rects` aus `animation.json` (z. B. x ≥ 1150 für Frames 1–552, oberer Bildbereich) max. Diff 0 zur Platte. Erwartet: `OK frames`.
- [ ] **Step 3: `qa_checks.py grip_follow` erneut** auf finalen Keys → `OK grip_follow`.
- [ ] **Step 4: `ffmpeg`-Encode** (`-framerate 24 -start_number 1 -i renders/frames/f_%04d.png -c:v libx264 -pix_fmt yuv420p -crf 18 -preset slow -movflags +faststart out/pilot_aufstehen_preview_24fps.mp4`), Dauer mit `ffprobe` prüfen (27,5 s ± 0,05 s).
- [ ] **Step 5: `qa/motion_report.md` schreiben** (Framezahl, Dauer, Renderzeit, Checks, bekannte Schwächen mit Zeitstellen).
- [ ] **Step 6: **STOPP.** Nutzer Gate 2 vorlegen (Vorschau-MP4 + Filmstreifen, Pfade, offene Punkte) und Freigabe/Korrekturen abwarten.**

### Task 15: Finale, Boil-Fassung, README & Abschlussbericht

**Files:**
- Create: `out/pilot_aufstehen_1080p_24fps.mp4`, `out/pilot_aufstehen_1080p_24fps_boil.mp4`, `out/pilot_aufstehen.blend`, `README.md`, `qa/final_report.md`

**Interfaces:**
- Consumes: freigegebene Animation aus Task 14.
- Produces: Endfassungen wie im Design 7.1.

- [ ] **Step 1: Korrekturen aus Gate 2 einarbeiten** (falls vorhanden), betroffene Stills/Filmstreifen erneuern.
- [ ] **Step 2: Finale rendern** (Hauptfassung aus `renders/frames/`, Boil: `--boil 1 --render renders/frames_boil`, `--blend out/pilot_aufstehen.blend` mit gepackten Texturen), beide MP4s mit crf 16.
- [ ] **Step 3: `qa_checks.py frames renders/frames` + `grip_follow` → OK**; `ffprobe` beider MP4s (1920×1080, 24 fps, 27,5 s).
- [ ] **Step 4: `README.md`** (Ziel, Ergebnis, Zeitleiste, Methode, Reproduktion mit allen Befehlen, ehrliche Grenzen, Dateien — Aufbau wie `blender-poc/README.md`) und `qa/final_report.md` (Ergebnis, wo es hakt, Dateien, Empfehlung für den Weiterbau der ganzen Episode).
- [ ] **Step 5: Abschlussbericht an den Nutzer** mit Pfaden zu MP4s, `.blend`, `qa/gate1_overview.jpg`, Filmstreifen und README; offene Punkte und Empfehlung nennen. Auf Wunsch Commit vorschlagen (nicht ohne Freigabe ausführen).

---

## Selbstprüfung (vom Planer ausgefüllt)

- **Spec-Abdeckung:** Ziele 1–4 (Task 1–15), Platte (2), Rig-Teile (3), Köpfe (4), Decke/Maske (5), Cels (6, 7), Schal (3, 13), Maßstab/Maske (5, 13), Gates (8, 14), QA (2–14), README/Boil/Outputs (15). Nicht-Ziele werden durch die Global Constraints ferngehalten.
- **Review Focus → Tests:** 1 → Task 4 Step 5; 2 → Task 3/6/7 cutouts-Check; 3 → Task 6 Step 5 + Task 11 Step 4; 4 → Task 9 Step 1 + Task 12 Step 1; 5 → Task 5 Step 3 + Task 13 Step 2.
- **Namens-Konsistenz:** Prüf-Funktionen `plate, cutouts, heads, door_mask, static_region, grip_follow, frames`; Dateinamen der Assets in Tasks 2–7 = Sprites in Tasks 10–13; `rigmath.blanket_point/solve_two_bone` in Task 9 = Aufrufe in Task 10/14.

# Pysio Schlafzimmer-Sequenz „Aufstehen, Nase suchen & Rausgehen" — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Die Schlafzimmer-Sequenz (Skript Beat 03–05A/B, ~35 s, 24 fps, 1920×1080) deterministisch in Blender auf die bewährte Schlafzimmer-Platte bringen — mit gezeichneten Ganzkörper-Phasen (A-Weg), Gesichtstausch-Overlays für Mimik/Mund, Gedankenblase mit Spielzimmer-Idee und dem bewährten Rauswatscheln.

**Architecture:** Jede Figur-Phase ist ein vollständiges, gezeichnetes Cel (kein Rig, kein IK). Eine neue Gemini-Chatkette erzeugt alle In-Bett-Cels + Gesichtsvarianten + Deckenknäuel; die Gedankenblase entsteht in einer eigenen kurzen Kette; `edge_sit`, `edge_push`, `land`, `walk_1..4`, Platte, Tür-Maske und Schal-Teile werden aus `work/art/pilot-aufstehen/` kopiert. Ein JSON-getriebenes Blender-Skript (`tools/build_scene.py`) setzt alle Ebenen in Platten-Pixelkoordinaten und backt die im Kopf von `tools/make_anim.py` stehenden Key-Tabellen pro Frame (LINEAR-Keys, Sichtbarkeit CONSTANT).

**Tech Stack:** Gemini-App über eigenen Chrome/CDP (`:9333`, Profil `%TEMP%\pysio-sprite-chrome`), Node 22 (`gemini_gen.mjs`, `gemini_fetch_last.mjs`), Python 3.7 (`<python>/python.exe`, Pillow/numpy/scipy), Blender 4.5.9 LTS headless (`<tools>/blender-4.5.9-windows-x64/blender.exe`, EEVEE Next, Emission, ortho), ffmpeg.

**Spec:** `docs/superpowers/specs/2026-12-21-pysio-schlafzimmer-aufstehen-design.md` (relativ zu `channels/pysio/`)

## Global Constraints

- Repo-Wurzel der Arbeit: `<repo>/channels/pysio/`. Projektordner (neu):
  `episodes/001-gdzie-jest-moja-marchewka/work/art/schlafzimmer-aufstehen/` — alle Pfade in den Tasks unten relativ dazu.
- Bestehende Ordner (`work/art/lookdev/`, `work/art/pilot-aufstehen/`, `work/art/aufstehen-proto/`, `blender-poc/`, `gemini-anim-poc/`, `sprite-kit/`, `work/references/`, `work/prototypes/`) **nur lesen/kopieren, nie ändern**.
- Keine ElevenLabs-Aufrufe, 0 Credits. Gemini nur `:9333`; Nutzer-Chrome `:9222` nie anfassen; Chrome nicht starten/schließen (läuft bereits, eingeloggt).
- **Gemini-Limit = harter Stopp:** bei „Limit erreicht" oder zweimaligem Scheitern nicht weiterprobieren, dem Nutzer berichten, nach Reset weitermachen. Kein Rig-/Shape-Key-Rückfall.
- **Eine In-Bett-Chatkette:** alle In-Bett-Cels + Gesichtsvarianten entstehen in EINEM Chat (erster Aufruf `--ref ../lookdev/raw/03-bedroom-wide.jpg` ohne `--keep`, danach ausschließlich `--keep`). Die Gedankenblase ist ein eigener frischer Chat (navigiert den Tab weg → erst NACH der In-Bett-Kette). Zwischen den Tasks nie einen neuen „fresh"-Chat für In-Bett-Bilder starten.
- Look/Prompt-Regeln: Charakter-Block + „PYSIO HAT KEINE KAROTTENNASE — an der Stelle der Nase nur glatter weißer Schnee." + Stil-Suffix **wörtlich** aus `../lookdev/_pysio.txt`, `../lookdev/_style.txt`, `content/bible/look.md`; Vorlagen `../pilot-aufstehen/prompts/30_situp_1.txt`–`35_land.txt`. Keine Studio-/Markennamen, keine Schrift im Bild. Chroma `#2BA6A6`.
- Pysio-Lock: 3 Schneebälle (Kopf ~40 %), grüne Bommelmütze, Schal rot-orange kariert mit Fransen (nur ab Bettkante; im Bett KEIN Schal), rote Fäustlinge mit Bündchen + Daumen, genau 4 Kohleknöpfe (2+2), 6-Punkt-Mund + Mundwinkelstriche, ohne Nase, rosa Wangen, Sepia-Tusche `#2B2118`. Keine Karotte, kein rotes Auto im Bild.
- Film: 1920×1080, 24 fps, ~35,4 s = **850 Frames**, stumm. Feste Kamera, kein Zoom. 1 Blender-Einheit = 1 px, Top-Coords (x rechts, y nach unten).
- Ebenen (z): Platte 0 < `bed_blanket` 10 < Cels 30 < Gesichts-/Schal-Overlays 40 < Gedankenblase 45 < Tür-Maske 60.
- **Keine git commits/pushes** ohne ausdrücklichen Auftrag des Nutzers; Meilensteine sind Dateien/Checkpoints.
- Bei Gate 2 (Clips A–E) und Gate 3: anhalten und Nutzer prüfen lassen, bevor der nächste Task startet.

## Review Focus (was die Tests der jeweiligen Tasks abdecken müssen)

1. **Overlay-Sichtbarkeit:** Gesichts-/Mund-Overlays sind nur sichtbar, während ihr Eltern-Cel aktiv ist, und Mund-Overlays nur innerhalb der Pysio-Satzfenster (nie beim Lauschen/NARRATOR). → Test in `tests/test_tables.py` (Task 8) + `qa_checks.py` (Task 14).
2. **Decken-Kontinuität:** `bed_blanket` ist vor S15 unsichtbar und ab S15 bis zum letzten Frame sichtbar; in S1–S14 ist nur Cel-Decke oder gar keine Decke sichtbar, nie beides gleichzeitig in Konflikt (Cel-Rectangles überdecken). → Test in `tests/test_tables.py`.
3. **Cel-Wechsel:** Pro Frame ist genau EIN Körper-Cel sichtbar; alle Wechselframes liegen in der erlaubten Liste; kein leerer/doppelter Frame; am Ende ist Pysio hinter dem Türpfosten. → `qa_checks.py frames` (Tasks 9–14).
4. **Statischer Hintergrund:** Außerhalb von Bett/Decke/Figur/Blase sind alle Frames pixelgleich zur Platte. → `qa_checks.py background` (Task 14).
5. **Mund-Timing:** Mundzustände wechseln nur in den Fenstern `ASK_LINE` (S12) und `THINK_LINE` (S14) und sind dort abwechselnd halb/weit offen. → Test in `tests/test_tables.py`.

---

### Task 1: Projektgerüst, Kopien, Manifest, Tool-Check

**Files:**
- Create: `prompts/`, `raw/`, `assets/{plate,cels,overlays,props}`, `tools/`, `renders/{frames,previews}`, `out/`, `qa/`, `tests/`
- Copy (read-only Quelle `../pilot-aufstehen/`): `assets/plate/{plate_bedroom_1080p.png,door_fg_mask.png}`, `assets/props/{scarf_lying.png,scarf_swing.png}`, `assets/cels/{edge_sit,edge_push,land}.png`, `assets/cels/walk_{1..4}.png`, `assets/cels/_place_pilot.json`, `tools/{gemini_gen.mjs,gemini_fetch_last.mjs,check_chrome.mjs,cut_parts.py}`
- Create: `assets/manifest.json`

**Interfaces:**
- Produces: Ordnerstruktur; `assets/manifest.json` mit `{"project":"schlafzimmer-aufstehen","fps":24,"frames":850,"resolution":[1920,1080],"copied":[...],"generated":[]}`; funktionierende Tools in `tools/`.

- [ ] **Step 1: Ordner und Kopien anlegen** (`cp` der oben genannten Dateien; `edge_sit/edge_push/land` aus `../pilot-aufstehen/assets/pysio/poses/`, `walk_*` aus `.../walk/`, `_place.json` als `assets/cels/_place_pilot.json`).
- [ ] **Step 2: Prüfen** — `"<python>/python.exe" -c "from PIL import Image; ..."` gibt für `plate_bedroom_1080p.png` (1920,1080), `door_fg_mask.png` (1920,1080), alle kopierten Cels RGBA; `node tools/check_chrome.mjs` liefert `composers >= 1`, `signIn:false`.
- [ ] **Step 3: Manifest schreiben** (Liste der kopierten Dateien mit Quellpfad) und `qa/tool_check.md` (Datum, Versionen, Chrome-Status).
- [ ] **Step 4: Checkpoint** — alle Dateien vorhanden, Tool-Check OK.

### Task 2: In-Bett-Kette Teil 1 erzeugen (Wachen/Aufsitzen, 7 Bilder)

**Files:**
- Create: `prompts/{10_lie_sleep,11_lie_awake,12_yawn_stretch,13_pull,14_sit_1,15_sit_2,16_sit_3}.txt`, `tools/gen_part1.sh`
- Create: `raw/{lie_sleep,lie_awake,yawn_stretch,pull,sit_1,sit_2,sit_3}.png` (+ `.log.txt`)

**Interfaces:**
- Produces: 7 Rohbilder 1344×756 (Teal), `raw/chain.log`.

- [ ] **Step 1: Prompts schreiben** — je Datei: Charakter-Block + „PYSIO HAT KEINE KAROTTENNASE …" + Stil-Suffix wörtlich; Regie aus `content/bible` / Skript `episodes/001-gdzie-jest-moja-marchewka/script.md` 03A; KEIN Bett/Zimmer/Möbel/Tisch, KEIN Kissen, KEIN Schal, KEINE Karotte; flacher Teal-Hintergrund; Figur mittig, vollständig sichtbar, gleiche Größe/Lage in allen 7 Bildern. `10_lie_sleep`: schlafend auf dem Rücken, dicke cremeweiße Decke bis zum Kinn, Augen zu. `11_lie_awake`: Same-Chat-Edit „nur das Gesicht: Augen offen, sanftes Lächeln, sonst nichts ändern". `12_yawn_stretch`: großes Gähnen, beide Arme hochgereckt, Decke bis zur Brust. `13_pull`: halb aufgerichtet, rechter Fäustling am oberen Deckenrand zieht die Decke herunter, linke Hand sichtbar, Brust/Knöpfe frei. `14_sit_1`: halb aufgerichtet, lehnt vor, Decke auf dem Schoß. `15_sit_2`: fast aufrecht, Decke auf dem Schoß, Hände darauf. `16_sit_3`: aufrecht, Decke ordentlich auf dem Schoß, waches freundliches Lächeln.
- [ ] **Step 2: Kette ausführen** — `gen_part1.sh`: erster Aufruf `node tools/gemini_gen.mjs --prompt prompts/10_lie_sleep.txt --out raw/lie_sleep.png --ref <abs ../lookdev/raw/03-bedroom-wide.jpg> --timeout 150`; danach je Bild `--keep --timeout 150` (KEIN `--ref`); wenn Ausgabedatei fehlt: `node tools/gemini_fetch_last.mjs --out raw/<name>.png --timeout 200`. Log nach `raw/chain.log`. Nicht parallelisieren.
- [ ] **Step 3: Jedes Rohbild sichten (Read-Tool)** gegen Checkliste: kein Text, keine Karotte/Nase, kein Schal, 4 Knöpfe wo sichtbar, 6-Punkt-Mund, keine Extra-Glieder, nichts abgeschnitten, Teal-Hintergrund, konsistente Figurengröße/-lage, Decke cremeweiß mit weichen Falten. Mängel sofort in derselben Kette mit einem `--keep`-Korrektur-Prompt nachbessern (max. 1 Versuch je Bild). Bei „Limit erreicht" oder zweitem Fehlschlag: STOPP, Nutzer informieren.
- [ ] **Step 4: Roh-Kontaktbogen** `qa/raw_sheet_part1.jpg` (Pillow, 7 Bilder mit Namen) ansehen.
- [ ] **Step 5: Checkpoint** — 7 Raw-PNGs 1344×756, Sichtprüfung bestanden.

### Task 3: Teil 1 freistellen, ausrichten, platzieren (Gate 1a, Teil 1)

**Files:**
- Create: `tools/post_cutouts.py`, `tools/align_cels.py`, `tools/cels.json`, `assets/cels/{lie_sleep,lie_awake,yawn_stretch,pull,sit_1,sit_2,sit_3}.png`
- Create: `qa/phase_sheet_wake.jpg`, `qa/overlay_lie_on_plate.jpg`, `qa/overlay_sit_on_plate.jpg`

**Interfaces:**
- Produces: `tools/cels.json` — Schema:
  `{"cels": {"<name>": {"file": "assets/cels/<name>.png", "pivot": [px,py], "scale": s, "place": [wx,wy_top], "z": 30}}, "overlays": {"<name>": {"file": "assets/overlays/<name>.png", "parent": "<cel>", "z": 40}}, "props": {"<prop>": {"file": "...", "pivot": [px,py], "scale": s, "place": [wx,wy_top], "z": z}}}`
  Alle neuen In-Bett-Cutouts sind **volle 1344×756-Canvas** (Cutout mit `cut_parts.py --full`), damit Same-Chat-Bilder pixelgleich aufeinander liegen; `pivot` = gewählter Anker im Cel (z. B. Sitz-/Auflagepunkt), `place` = Platz in Platten-Top-Coords.
- Produces: `tools/align_cels.py` CLI `--write` schreibt `tools/cels.json` aus `tools/place_overrides.json` + Defaults (für Sitzen: gleiche Werte wie `sit_3` für alle Schauspiel-Cels).

- [ ] **Step 1: Freistellen** — `"<python>/python.exe" tools/cut_parts.py raw assets/cels --full --names lie_sleep.png,...` (nur Teil-1-Namen). Danach `tools/post_cutouts.py` (aus `../../aufstehen-proto/A_gezeichnet/scripts/post_cutouts.py` übernehmen/adaptieren) für Teal-Saum/aufgemalten Schatten entfernen; Alpha-BBox je Bild nicht leer.
- [ ] **Step 2: Platzierung kalibrieren** — `lie_sleep`/`lie_awake`/`pull`/`yawn_stretch` so auf die Platte legen, dass der Kopf auf dem Plattenkissen liegt und die gezeichnete Decke das gemalte Duvet überdeckt (Vergleich `../lookdev/raw/03-bedroom-wide.jpg`); `sit_1..3` an den Pilot-Platzierungen (`assets/cels/_place_pilot.json` + `../pilot-aufstehen/qa/10_poses_in_plate.jpg`) orientieren. Overlay-Bilder (Cel halbtransparent über Platte) rendern und mit Read ansehen; korrigieren bis Kopf/Kissen/Decke/Bettkante stimmen.
- [ ] **Step 3: `tools/cels.json` schreiben** (via `align_cels.py --write`), `qa/phase_sheet_wake.jpg` (alle 7 Cutouts auf Platten-Hintergrund) ansehen.
- [ ] **Step 4: Checkpoint/Gate 1a-Teil** — Sichtprüfung + `cels.json` valide (alle Dateien existieren, Größen 1344×756 oder dokumentierte Ausnahme). Kein Nutzer-Gate nötig, erst nach Task 7 (Gate 1 komplett).

### Task 4: In-Bett-Kette Teil 2 erzeugen (Schauspiel, 10 Bilder, gleiche Chatkette)

**Files:**
- Create: `prompts/{20_pat_left,21_pat_right,22_pat_both,23_tap_nose,24_hover,25_shock,26_ask,27_think,28_swing_edge,29_bed_blanket}.txt`, `tools/gen_part2.sh`
- Create: `raw/{pat_left,pat_right,pat_both,tap_nose,hover,shock,ask,think,swing_edge,bed_blanket}.png`

**Interfaces:**
- Consumes: offene Gemini-Chatkette aus Task 2 (aktueller Chat im Tab; nur `--keep`).
- Produces: 10 Rohbilder 1344×756, `raw/chain.log` fortgeschrieben.

- [ ] **Step 1: Prompts schreiben** — gleiche Constraints wie Task 2; jeweils „Gleiches Cel, gleicher Stil, gleicher Teal-Hintergrund, gleiche Figur, gleiche Größe, gleiche Lage — jetzt …" + eindeutige neue Pose: `pat_left` (ein Fäustling tätschelt die linke Wange, Kopf leicht geneigt), `pat_right` (der andere Fäustling an der rechten Wange), `pat_both` (beide Fäustlinge an beiden Wangen, herzig), `tap_nose` (rechter Fäustling tippt an die Nasenstelle, Brauen fragend, Mund flach), `hover` (beide Fäustlinge offen schwebend vor dem Körper, Blick auf die leeren Hände), `shock` (Augen weit, Brauen hoch, rundes „Oh", Arme leicht nach außen), `ask` (beide Fäustlinge weit zu beiden Seiten gespreizt, Kopf schräg, besorgte Brauen; Ausdruck wie `../lookdev/raw/05-ask-viewer.jpg`), `think` (Blick nach oben, ein Fäustling zeigt nach oben, hoffnungsvoll), `swing_edge` (Pysio dreht sich zur Bettkante rechts, Füße Richtung Kante, noch ohne Schal, Decke nicht mehr bei ihm), `bed_blanket` (NUR das zurückbleibende cremeweiße Decken-Knäuel auf Teal, gleiche Farbe/Falten wie die Cel-Decke, kein Pysio, kein Bett).
- [ ] **Step 2: Kette ausführen** — `gen_part2.sh` mit ausnahmslos `--keep` (kein `--ref`, kein fresh!), Reihenfolge wie oben; fehlende Datei → `gemini_fetch_last.mjs`; Log anhängen. Wenn `--keep` scheitert („no gemini tab"/leerer Chat/neue Antwort ohne Bild): STOPP + Bericht, nicht eigenmächtig fresh starten.
- [ ] **Step 3: Jedes Rohbild sichten (Read)** mit derselben Checkliste + Posen-Treffer (Fäustling muss sichtbar an Wange/Nasenstelle/Decke sein). Nachbessern max. 1 `--keep` je Bild.
- [ ] **Step 4: Roh-Kontaktbogen** `qa/raw_sheet_part2.jpg`; Checkpoint.

### Task 5: Gesichtsvarianten erzeugen und zu Overlays machen

**Files:**
- Create: `prompts/{40_tap_nose_worried,41_tap_nose_look_left,42_tap_nose_look_right,43_ask_talk_half,44_ask_talk_wide,45_think_talk_half,46_think_talk_wide,47_pat_both_worried,48_hover_worried}.txt`
- Create: `raw/var_<name>.png` (9 Varianten; 47/48 optional, wenn Budget) und `tools/make_face_overlays.py`
- Create: `assets/overlays/<name>.png` (volle 1344×756-Canvas, Alpha nur im Gesichtsbereich), `qa/face_overlays_sheet.jpg`

**Interfaces:**
- Produces: `make_face_overlays.py --base raw/<base>.png --variant raw/var_<name>.png --base-cut ... ` — kurz: CLI `--base <raw_base.png> --variant <raw_variant.png> --out assets/overlays/<name>.png --qc qa/face_swap_<name>.jpg`: Diff `|base−variant| > thr` → dilate → Gaussian-Blur = Alpha-Maske; Farbe = Variante; volle Canvas-Größe; QC-Bild = Variante mit Maske über Base. Test: Anteil geänderter Pixel außerhalb Gesichtsregion ≈ 0 (Versatz (0,0)), Maske nicht leer.
- Produces: Overlay-Namen: `lie_awake` (Basis `lie_sleep`), `tap_nose_worried`, `tap_nose_look_left`, `tap_nose_look_right` (Basis `tap_nose`), `ask_talk_half`, `ask_talk_wide` (Basis `ask`), `think_talk_half`, `think_talk_wide` (Basis `think`), optional `pat_both_worried` (Basis `pat_both`), `hover_worried` (Basis `hover`).

- [ ] **Step 1: Prompts + Kette** — `--keep`, immer „Gleiches Cel, gleicher Stil, gleicher Hintergrund, gleiche Figur, gleiche Größe, gleiche Lage — NUR das Gesicht ändern: … ; sonst nichts ändern." Für `lie_awake` liegt das Bild schon aus Task 2 vor (kein neuer Aufruf, nur Overlay bauen). Reihenfolge: 40–46, dann optional 47–48. Sichten: Kopfgröße/-lage unverändert, nur Augen/Mund/Brauen geändert, on-model.
- [ ] **Step 2: Overlays bauen** — `make_face_overlays.py` für alle 9/8 Varianten; QC-Bilder ansehen (kein Rechteckrand, sauberer Mund/klare Augen).
- [ ] **Step 3: Checkpoint** — alle Pflicht-Overlays in `assets/overlays/` mit 1344×756; `qa/face_overlays_sheet.jpg` gesichtet.

### Task 6: Gedankenblase erzeugen (eigener frischer Chat)

**Files:**
- Create: `prompts/30_bubble_playroom.txt`, `tools/gen_bubble.sh`, `raw/bubble_playroom.png` (+ ggf. `_2`), `assets/overlays/bubble_playroom.png`

**Interfaces:**
- Consumes: In-Bett-Kette ist abgeschlossen (Tasks 2,4,5) — fresh-Chat darf den Tab jetzt neu navigieren.
- Produces: `assets/overlays/bubble_playroom.png` (RGBA, freigestellt), Eintrag in `cels.json` unter `props` mit `pivot/scale/place/z=45`.

- [ ] **Step 1: Prompt** — weiche, handgezeichnete weiße Wolken-Gedankenblase mit Tuschekontur + kleinen Gedankenpunkten unten rechts (Richtung Pysios Kopf); Inhalt: Dachspielzimmer (runder bunter Teppich, Regale mit Spielzeug, **rotes Spielzeug-Feuerwehrauto** auf dem Teppich, Rundfenster mit Schnee), KEIN Pysio, KEINE Karotte, KEIN Text; Stil-Suffix; `--ref ../lookdev/raw/12-thinking-bubbles.jpg` (Blasenstil; `gemini_gen.mjs` nimmt nur EIN `--ref`) und den Spielzimmer-Inhalt aus `../lookdev/raw/06-under-autko.jpg` + `11-firetruck-outside.jpg` (Feuerwehrauto) im Prompt beschreiben.
- [ ] **Step 2: Erzeugen** — 1–2 Anläufe (fresh; bei zweitem Anlauf neuer fresh-Chat erlaubt); `cut_parts.py` freistellen; Sichtprüfung: Blasenform, Feuerwehrauto klar rot, keine Karotte, kein Text, kein Pysio.
- [ ] **Step 3: Platzieren** — `cels.json` `props.bubble_playroom`: über/neben Pysios Kopf im Bett (Vgl. `../lookdev/raw/12-thinking-bubbles.jpg`), Overlay-Vorschau `qa/bubble_on_plate.jpg` ansehen.

### Task 7: Teil 2 + Overlays + Blase freistellen/platzieren (Gate 1 komplett)

**Files:**
- Create: `assets/cels/{pat_left,pat_right,pat_both,tap_nose,hover,shock,ask,think,swing_edge,bed_blanket}.png`
- Modify: `tools/cels.json`, `tools/align_cels.py`
- Create: `qa/phase_sheet_acting.jpg`, `qa/overlay_acting_on_plate.jpg`, `qa/gate1_report.md`

**Interfaces:**
- Consumes: `cels.json`-Schema aus Task 3; `assets/overlays/*` aus Task 5/6.
- Produces: vollständiges `cels.json` mit allen Cels, Overlays (parent = Basis-Cel), Props `bed_blanket`, `bubble_playroom`, `scarf_lying`, `scarf_swing`, `edge_sit`, `edge_push`, `land`, `walk_1..4`, `door_fg_mask`, `plate`.

- [ ] **Step 1: Freistellen Teil 2** (`cut_parts.py --full` + `post_cutouts.py`) — 10 Cels volle Canvas; Alpha-BBox geprüft.
- [ ] **Step 2: Ausrichten** — alle sitzenden Schauspiel-Cels (`pat_*`, `tap_nose`, `hover`, `shock`, `ask`, `think`) erben `pivot/scale/place` von `sit_3` (gleiche Chat-Framing-Position), nur bei nachweisbarer Verschiebung (Overlay `sit_3` vs. Cel) kleine Overrides. `swing_edge` separat gegen Bettkante/Platte kalibrieren (Vgl. `_place_pilot.json` edge_sit-Nähe). `bed_blanket` statisch aufs Bett (über gemaltem Duvet, unter Cels) platzieren und per Overlay prüfen.
- [ ] **Step 3: Overlays zuordnen** — in `cels.json` unter `overlays` je Eintrag `parent` setzen; Kontaktbögen `qa/phase_sheet_acting.jpg` + `qa/overlay_acting_on_plate.jpg` ansehen (jede Schauspielpose im Bett mit Decke; Schal-Regel: kein Schal; Knopfzahl; 4 Knöpfe wo sichtbar).
- [ ] **Step 4: Gate 1** — `qa/gate1_report.md` schreiben (Tabelle: Asset, Quelle, Prüfung, Abweichungen) und **beim Nutzer Gate 1 anfragen**, bevor Clip-Rendering beginnt.

### Task 8: Bühnen-Engine, Tabellen-Gerüst, Tabellen-Tests, Standbild-Checks

**Files:**
- Create: `tools/build_scene.py` (adaptiert aus `../../aufstehen-proto/C_hybrid/scripts/stage_C.py` + `../../pilot-aufstehen/tools/build_scene.py`: Platte, beliebige Sprites mit `file/pivot/scale/place/z/parent/visible/tracks`, Overlays als Kinder ihres Cels, `fg` Tür-Maske, Sichtbarkeit CONSTANT, Transform LINEAR)
- Create: `tools/make_anim.py` (Kopf: Tabellen `SEG`, `CELS`, `KEYS`, `FACE`, `PROPS`, `BREATH`, `CLIPS`), `tools/qa_checks.py`, `tools/make_sheets.py`, `tools/encode.sh`
- Create: `tests/test_tables.py`
- Create: `out/schlafzimmer_aufstehen.blend`

**Interfaces:**
- `tools/animation.json` (von `make_anim.py` geschrieben, von `build_scene.py` gelesen): `meta{fps,duration_s,resolution}`, `plate`, `sprites{<name>:{file|files+swap, pivot, scale, z, place?, parent?, visible:[[t0,t1]...], tracks?:{pos:[[t,x,y]], rot:[[t,deg]], scale:[[t,sx,sy]], swap:[[t,state]]}}}`, `fg:[{file,z,visible}]`.
- `make_anim.py` Konstanten (Startwerte aus Design 7.2, in Sekunden): `SEG` mit `S1..S18` wie im Design; `N_FRAMES=850`; `CLIPS={'A':(1,173),'B':(174,440),'C':(441,687),'D':(688,783),'E':(784,850)}` (aus SEG-Zeiten abgeleitet, nicht hart doppelt pflegen); `ASK_LINE=(18.5,21.6)`, `THINK_LINE=(25.3,28.1)`.
- `build_scene.py` CLI: `blender -b --factory-startup -P tools/build_scene.py -- [--clip A|B|C|D|E|full] [--frames A B] [--render DIR] [--stills 1,100] [--blend PATH] [--percent 100] [--samples 16]`.
- `qa_checks.py` CLI: `python tools/qa_checks.py frames <dir> [--clip A|full]`, `... background <dir> [--clip A|full]`, `... tables`.

- [ ] **Step 1: Tests zuerst** — `tests/test_tables.py` (läuft mit `"<python>/python.exe" tests/test_tables.py [--clip A|B|C|D|E|full]`, nach `make_anim.py`): Funktionen
  `check_frame_count_clips()` — 850 Frames; SEG lückenlos von 0.0 bis 850/24; CLIPS decken 1..850 lückenlos ab;
  `check_one_cel_per_frame(clip)` — je Frame genau ein aktives Körper-Cel (Definition in `CELS`), Wechselframes ⊆ erlaubte Liste;
  `check_bed_blanket(clip)` — `bed_blanket` sichtbar nur `[S15_start, end]`;
  `check_face_within_parent(clip)` — jedes FACE-Overlay-Intervall liegt innerhalb der Sichtbarkeit seines `parent`-Cels;
  `check_mouth_windows(clip C/full)` — Mundzustände (`*_talk_half/wide`) nur innerhalb `ASK_LINE` ∪ `THINK_LINE`, in jedem Fenster ≥ 4× Wechsel halb↔weit, außerhalb Mund zu (`ask`/`think` Basis).
  Beim ersten Lauf (leere Tabellen) FAIL erwartet.
- [ ] **Step 2: Skelett implementieren** (`make_anim.py` mit Platzhalter-Intervallen für S1–S5 und Dummy-Keys; `build_scene.py` Ebenen-Aufbau + Bakes; `qa_checks.py` Grundgerüst); `check_frame_count_clips()` wird grün. Die clip-bezogenen Checks werden in den Tasks 9–13 für den jeweiligen Clip aktiv geschaltet/grün gemacht und in Task 14 über `--clip full` komplett ausgeführt.
- [ ] **Step 3: Standbild-Check** — für je ein Cel pro Familie (`lie_sleep`, `sit_3`, `pat_both`, `ask`, `swing_edge`, `edge_sit`, `land`, `walk_2`) ein Still mit `--stills` rendern (temporäre Test-Intervall-Tabelle), mit Read sichten: Ebenenreihenfolge stimmt (Decke/Kopf/Overlay/Blase/Tür), keine Nahtkanten, Figur auf Platte plausibel. Checkpoint.

### Task 9: Clip A — S1–S5: Schlafen, Aufwachen, Gähnen/Strecken, Decke ziehen, Aufsitzen (Gate 2A)

**Files:**
- Modify: `tools/make_anim.py` (Tabellen für S1–S5)
- Create: `renders/previews/clip_A/`, `out/preview_clip_A.mp4`, `qa/clipA_sheet.jpg`, `qa/clipA_strips.jpg`

**Interfaces:**
- Consumes: `CELS`-Namen `lie_sleep`, `yawn_stretch`, `pull`, `sit_1`, `sit_2`, `sit_3`; Overlay `lie_awake` (parent `lie_sleep`); `tools/cels.json`.

- [ ] **Step 1: Tabellen S1–S5 schreiben** — Cel-Intervalle (Startwerte): `lie_sleep` S1–S2 (mit `lie_awake`-Overlay-Intervallen für Doppel-Blinzeln, z. B. f=1.65–1.72 & 1.85–1.92 s an), `yawn_stretch` S3, `pull` S4, `sit_1`→`sit_2`→`sit_3` in S5; KEYS mit Atmung (BREATH für S1/S5-Hold), Antizipation vor Gähnen und vor Aufsitzen (kurz gegenläufig stauchen), Stretch/Overshoot auf `yawn_stretch`/`sit_2`, Nachfedern auf `sit_3`; alle Übergänge ≤ 2 Frames Cel-Swap + Ganz-Cel-Bogen.
- [ ] **Step 2: Tests + Clip rendern** — `python tools/make_anim.py && python tests/test_tables.py` (grün); `blender ... -P tools/build_scene.py -- --clip A --render renders/previews/clip_A`; `ffmpeg -y -framerate 24 -start_number 1 -i renders/previews/clip_A/f_%04d.png -c:v libx264 -pix_fmt yuv420p -crf 16 -movflags +faststart out/preview_clip_A.mp4`; `make_sheets.py --clip A` → Kontaktbogen + Filmstreifen (jeder Frame um die Wechsel f=yawn_start, pull_start, sit1/sit2/sit3); `qa_checks.py frames renders/previews/clip_A --clip A` grün.
- [ ] **Step 3: Sichten** — Sheet + Strips + 3 Einzelframes (Read): Decke rutscht nachvollziehbar, Fäustling an Deckenkante, keine Naht, kein Sprung; Mängel in Tabellen korrigieren und neu rendern.
- [ ] **Step 4: Gate 2A** — Nutzer prüft `out/preview_clip_A.mp4` + `qa/clipA_sheet.jpg`; Feedback einarbeiten, bevor Task 10 beginnt.

### Task 10: Clip B — S6–S11: Nase-Suche (Gate 2B)

**Files:**
- Modify: `tools/make_anim.py` (S6–S11)
- Create: `out/preview_clip_B.mp4`, `qa/clipB_sheet.jpg`, `qa/clipB_strips.jpg`, `renders/previews/clip_B/`

**Interfaces:**
- Consumes: Cels `pat_left`, `pat_right`, `pat_both`, `tap_nose`, `hover`, `shock`; Overlays `tap_nose_worried`, `tap_nose_look_left`, `tap_nose_look_right`, `pat_both_worried`, `hover_worried` (falls vorhanden).

- [ ] **Step 1: Tabellen S6–S11** — S6: `pat_left` → `pat_right` → `pat_both` (je ~0.7–0.9 s, kleiner Hüpfer/Scale-Puls auf jedem Pat, Antizipation davor); S7: `tap_nose` mit 2 langsamen Pat-Impulsen (Ganz-Cel-Position/Scale), Overlay `tap_nose_worried` nach dem 1. Pat; S8: schneller Wechsel `pat_both`/`tap_nose` (~0.25–0.35 s), Overlays `look_left`/`look_right`/`worried`; S9: `hover` + Overlay `hover_worried` optional; S10: `shock` mit Pop (Squash 0.94 → Stretch 1.06 → Settle, Body-Pop 10–20 px); S11: `shock`/`hover` mit `look_left`/`look_right`-Overlays. Face-Overlay-Intervalle immer innerhalb der Sichtbarkeit des Eltern-Cels.
- [ ] **Step 2: Tests + Clip rendern** — analog Task 9 (`--clip B`), `qa_checks.py` grün.
- [ ] **Step 3: Sichten** — Strips um jeden Pat/Overlay-Wechsel; Fäustling-Kontakt, Lesbarkeit der Nase-Suche (prominent!), kein Zucken. Korrigieren.
- [ ] **Step 4: Gate 2B** — Nutzer prüft `out/preview_clip_B.mp4` + `qa/clipB_sheet.jpg`.

### Task 11: Clip C — S12–S14: Frage an uns, Lauschen, Idee mit Gedankenblase (Gate 2C)

**Files:**
- Modify: `tools/make_anim.py` (S12–S14)
- Create: `out/preview_clip_C.mp4`, `qa/clipC_sheet.jpg`, `qa/clipC_strips.jpg`, `renders/previews/clip_C/`

**Interfaces:**
- Consumes: Cels `ask`, `think`; Overlays `ask_talk_half`, `ask_talk_wide`, `think_talk_half`, `think_talk_wide`; Prop `bubble_playroom`.

- [ ] **Step 1: Tabellen S12–S14** — S12: `ask` mit ruhigem Wiegen/Lehnen links-rechts (wie 04B), Mund-Overlay-Track innerhalb `ASK_LINE` (Startbasis `ask` = Mund zu; Wechsel zu `ask_talk_half`/`ask_talk_wide` im Silbenrhythmus, 0.15–0.35 s Schritte, ≥ 8 Wechsel); S13: `ask` Mund zu, 1 hoffnungsvoller Nicker (Rotation ±2–3°), Blinzeln optional; S14: `think`, Blick hoch, Blase: `visible` Pop-in bei ~25.0 s (Scale 0→1.08→1.0 in 5–6 Frames), Halt bis ~28.0 s, Pop-out (Scale→0, 4 Frames), Mund-Track in `THINK_LINE` (≥ 8 Wechsel), am Ende aufgeregtes Wippen in Richtung `swing_edge` (Antizipation).
- [ ] **Step 2: Tests + Clip rendern** (`--clip C`) — `tests/test_tables.py` (Mund-Constraints!) + `qa_checks.py` grün.
- [ ] **Step 3: Sichten** — Strips um Blasen-Pop-in/out und Mundwechsel; Blase über Pysios Kopf, lesbar (Feuerwehrauto erkennbar), keine Karotte.
- [ ] **Step 4: Gate 2C** — Nutzer prüft `out/preview_clip_C.mp4` + `qa/clipC_sheet.jpg`.

### Task 12: Clip D — S15–S17: Schal, Kante, Abdrücken, Landung (Gate 2D)

**Files:**
- Modify: `tools/make_anim.py` (S15–S17)
- Create: `out/preview_clip_D.mp4`, `qa/clipD_sheet.jpg`, `qa/clipD_strips.jpg`, `renders/previews/clip_D/`

**Interfaces:**
- Consumes: Cel `swing_edge`; Props `bed_blanket`, `scarf_lying`, `scarf_swing`; kopierte Cels `edge_sit`, `edge_push`, `land`.

- [ ] **Step 1: Tabellen S15–S17** — S15: `swing_edge` erscheint (Cel-Swap bei `S15_start`), `bed_blanket` sichtbar ab `S15_start` bis Filmende, `scarf_lying` unsichtbar ab Schal-Griff (~S15_start+0.2 s), `scarf_swing`-Overlay 2–3 Frames (~S15_start+0.5 s) mit Rotation/Sway; S16: `edge_sit` → `edge_push` (Antizipation: kurz zurücklehnen, dann vor); S17: `edge_push` → `land` mit Bogen (Pos), Stretch beim Absprung (1.06), Squash bei Landung (sx 1.07 / sy 0.93), 2 Nachschwinger, Settle.
- [ ] **Step 2: Tests + Clip rendern** (`--clip D`) — `qa_checks.py` grün.
- [ ] **Step 3: Sichten** — Decke liegt ab S15 ruhig auf dem Bett (kein Springen), Schal-Übergang plausibel, Landung mit Squash.
- [ ] **Step 4: Gate 2D** — Nutzer prüft `out/preview_clip_D.mp4` + `qa/clipD_sheet.jpg`.

### Task 13: Clip E — S18: Rauswatscheln zur Treppentür (Gate 2E)

**Files:**
- Modify: `tools/make_anim.py` (S18)
- Create: `out/preview_clip_E.mp4`, `qa/clipE_sheet.jpg`, `qa/clipE_strips.jpg`, `renders/previews/clip_E/`

**Interfaces:**
- Consumes: kopierte Cels `walk_1..4`; Prop `door_fg_mask`; Pfad/Skalierung aus `../pilot-aufstehen/tools/make_anim.py` (`walk_node`: rest [700,902], pos/scale-Track, `rate_fps` 10–12, S_WALK 0.76, z 35).

- [ ] **Step 1: Tabellen S18** — `walk`-Sprite mit 4 Frames im Zyklus (10–12 fps, Start bei `S18_start`), Pos-Pfad und Scale 1.0→0.62 wie Pilot (leicht gestreckt auf 2.8 s), `door_fg_mask` sichtbar sobald Pysio x≈1400 überschreitet bis Filmende (z=60); Endframes: Pysio vollständig hinter dem rechten Türpfosten, Halt.
- [ ] **Step 2: Tests + Clip rendern** (`--clip E`) — `qa_checks.py frames/background` inkl. „rechte Bildhälfte am Ende = Platte+bed_blanket" grün.
- [ ] **Step 3: Sichten** — Watsch-Zyklus, Perspektive, Verschwinden hinter dem Pfosten, kein Flackern.
- [ ] **Step 4: Gate 2E** — Nutzer prüft `out/preview_clip_E.mp4` + `qa/clipE_sheet.jpg`.

### Task 14: Gesamtsequenz, QA, README (Gate 3)

**Files:**
- Create: `renders/frames/f_0001..f_0850.png`, `out/schlafzimmer_aufstehen_1080p_24fps.mp4`, `out/sheet_Gesamt.jpg`, `out/poster.jpg`, `out/schlafzimmer_aufstehen.blend`, `README.md`, `qa/qa_report.md`

- [ ] **Step 1: Gesamtrender** — `blender ... -P tools/build_scene.py -- --clip full --render renders/frames --blend out/schlafzimmer_aufstehen.blend`; `bash tools/encode.sh` (ffmpeg, wie Prototyp A: libx264, yuv420p, crf 15–16, faststart); `ffprobe`: 1920×1080, 24/1, 850 Frames, ~35,4 s.
- [ ] **Step 2: QA vollständig** — `python tests/test_tables.py` grün; `python tools/qa_checks.py frames renders/frames --clip full` (genau 1 Körper-Cel/Frame, keine leeren Frames, Wechselframes ⊆ erlaubt, Ende verdeckt); `python tools/qa_checks.py background renders/frames` (Bereich außerhalb Bett/Decke/Figur/Blase pixelgleich zur Platte); `make_sheets.py --full` → `out/sheet_Gesamt.jpg` (16–20 Frames mit Segment-Labels) + `out/poster.jpg`.
- [ ] **Step 3: Sichten** — Gesamt-Sheet + 3–4 Einzelframes + kurze Durchsicht der Strips; Abweichungen dokumentieren oder beheben.
- [ ] **Step 4: README.md (deutsch)** — Ziel, Methode (A-Weg, eine Chatkette, Overlays, Blase), Zeitleiste S1–S18 mit Frames, exakte Reproduktionsbefehle (make_anim → test_tables → build_scene → encode), QA-Ergebnisse, ehrliche Grenzen/Schwächen, Asset-Tabelle mit Quellen.
- [ ] **Step 5: Gate 3** — Nutzer prüft finales MP4 + Sheet; `qa/qa_report.md` mit allen Messwerten.

### Optional Task 15: Tür-Halbdrehung „Ich suche sie!" (nur auf Wunsch/Budget)

**Files:** `prompts/50_door_turn.txt`, `raw/door_turn*.png`, `assets/cels/door_turn.png`, Tabellen in `make_anim.py` (S18b), optionales Mund-Overlay `door_turn_talk`.

- [ ] **Step 1:** Nur ausführen, wenn der Nutzer es nach Gate 2E ausdrücklich will: frischer Chat mit Ref `../lookdev/raw/01-portrait-b.jpg`, Cel `door_turn` (3/4-Ansicht nach rechts, halb zurückgedreht, ein Fäustling erhoben, Mund offen/halb), Cutout, Platzierung an der Tür, 1–1.5 s Pause + Mundwechsel, dann hinter den Pfosten. Sonst Task streichen.

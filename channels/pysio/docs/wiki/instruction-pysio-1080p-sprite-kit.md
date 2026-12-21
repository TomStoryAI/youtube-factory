---
type: Workflow Rule
title: "Instruktion: Pysio in Keyframes zerlegen & als 1080p-Sprite-Kit rendern"
description: Copy-paste-fähige Arbeitsanweisung, Pysio in Keyframes zu zerlegen und als 1080p-Sprite-Kit zu rendern (Alternative zur Seedance-Pipeline).
tags: [pysio, produktion, keyframes, sprite-kit, pipeline]
sources:
  - id: pysio-bible
    resource: repo:channels/pysio/content/bible/pysio.md
  - id: look-bible
    resource: repo:channels/pysio/content/bible/look.md
  - id: tree-house
    resource: repo:channels/pysio/content/bible/tree-house.md
  - id: review-elevenlabs
    resource: repo:channels/pysio/episodes/001-gdzie-jest-moja-marchewka/review-elevenlabs.md
generated:
  by: claude-code/deepseek-flash
  at: "2026-12-21T08:20:11Z"
status: draft
---

# Instruktion für eine neue Session: Pysio in Keyframes zerlegen & als 1080p-Sprite-Kit rendern

**Zweck:** Copy-paste-fähige Arbeitsanweisung für eine neue Session. Ziel ist ein konsistentes,
rig-fähiges 2D-Sprite-Kit von Pysio im Gemini-Look für eigene 2D-Animation (Alternative bzw.
Ergänzung zur ElevenLabs-/Seedance-Pipeline).

**Kurz gesagt:** Das klappt **nicht** als „ein Prompt → komplettes Animations-Sprite-Sheet“, aber
es klappt als **strukturierte Asset-Produktion mit Freigabe-Gate**: Master-Referenz → Layering →
Posen-/Mund-Bibliothek → 1080p-PNG mit Alpha → QA. Erwarte ca. 60–70 % Generierung und 30–40 %
Bereinigung/Aussortieren. Deshalb zuerst ein kleiner Proof-of-Concept, keine Massenproduktion.

---

## 0. Copy-paste-Start für die neue Session

> Lies zuerst `episodes/001-gdzie-jest-moja-marchewka/review-elevenlabs.md`,
> `content/bible/pysio.md`, `content/bible/look.md`, `content/bible/tree-house.md` und
> `docs/wiki/instruction-pysio-1080p-sprite-kit.md`. Führe die Instruktion aus.
> **Wichtig:** keine ElevenLabs-Generierung und keine Credits ohne ausdrückliche Freigabe; keine
> bestehenden Dateien in `work/art/lookdev/raw/` oder `work/references/` überschreiben oder löschen.
> Beginne mit Phase 0 (Plan + Tool-Check) und Phase 1 (POC: Master-Turnaround + 5 Kernposen +
> 3 Mundformen). Warte danach auf mein OK, bevor du das komplette Kit erzeugst.

---

## 1. Verbindliche Grundlagen (zuerst lesen)

1. `content/bible/pysio.md` — Charakter-Lock **und** Liste der Abweichungen in den Lookdev-Bildern.
2. `content/bible/look.md` — Stil, Palette, harter Stil-Suffix, keine Schrift im Bild.
3. `content/bible/tree-house.md` — Räume, Requisiten, Kontinuität.
4. `episodes/001-gdzie-jest-moja-marchewka/storyboard.html` und `script.md` — 12 Beats, 41 Shots.
5. `episodes/001-gdzie-jest-moja-marchewka/review-elevenlabs.md` — offene Punkte und Timing.

**Look-Lock (verbindlich, nicht aus Referenzbildern abschreiben):**
- Drei Schneebälle, Kopf der größte (~40 %), kurze Schneearme, kleine Schneefüße.
- Dunkelgrüne Bommelmütze mit geripptem Rand, rot-orange karierter Schal mit Fransen (ein Ende
  hängt vorn auf Bild links), rote Fäustlinge mit gerippten Bündchen und sichtbarem Daumen.
- **Genau 4 Kohleknöpfe** (2 auf mittlerem, 2 auf unterem Schneeball).
- **Kohlepunkt-Mund aus genau 6 runden Kohlepunkten** mit kleinem Mundwinkelstrich an beiden
  Enden; bei offenem Mund bleiben die äußeren Kohlepunkte sichtbar (dunkle Mundform im Inneren).
- Große weiße Augen mit schwarzen Pupillen und Glanzpunkt; dünne Tusche-Brauen; rosa Wangen
  `#F2A39A`; Sepia-Tusche `#2B2118`; Schnee `#F7F3EA`, Schatten `#A9C4D8`, Karotte `#F08A24`.
- **Nase:** Beat 02–10 ohne Nase (glatte weiße Stelle, keine Delle, kein Stumpf, kein Schatten);
  Beat 11 mit Karottennase (dickes Ende in der Gesichtsmitte, Spitze leicht nach oben zu Pysios
  Linken / Bild rechts; drei kleine Tusche-Rillen). Abgenommene Karotte zeigt grünes Kraut am
  dicken Ende.
- Kein Helm, keine Flügel, keine Schuhe, keine Extras. **Keine Schrift, keine Logos, kein
  Wasserzeichen** in den Bildern.
- Stil: klassischer frankobelgischer Comic-Album-Look, Tusche + Gouache/Aquarell, flache
  Figurenfarben, kein 3D-Look, kein Digitalglanz, kein Neon. Exakter Stil-Suffix in `look.md`.

---

## 2. Realitätsgrenzen (ehrlich beachten)

- **Kein One-Shot-Sprite-Sheet:** Bildmodelle liefern selten 100 % konsistente Posen, Layer,
  Alpha-Kanten und Proportionen in einem Durchgang. Erwarte Ausschuss, Nachbearbeitung und
  Wiederholungen.
- **Transparenz/Alpha:** Wenn das verfügbare Bildtool kein RGBA liefert, auf einfarbigem,
  kontrastreichem Hintergrund (z. B. mittleres Blaugrün, das nicht in Pysios Palette vorkommt)
  generieren und sauber freistellen. Danach Alpha-Ränder prüfen (kein weißer/grüner Saum).
- **Tools:** Prüfe in Phase 0, welche Bildgenerierungs-/Bearbeitungstools wirklich verfügbar sind.
  Wenn kein Bildgenerierungstool da ist: **nichts erfinden oder faken**, sondern präzise Prompts,
  Ordnerstruktur, Manifest und Shot-Keyframe-Liste abliefern und das klar sagen.
- **Keine ElevenLabs-Generierung / keine Credits** in dieser Session ohne ausdrückliche Freigabe.
  (ElevenLabs-Tools nur lesen, wenn nötig; keine `creative_generate_*`-Aufrufe.)
- **Nichts löschen/überschreiben:** `work/art/lookdev/raw/`, `work/references/`,
  `work/prototypes/` bleiben unangetastet. Alles Neue kommt nach
  `episodes/001-gdzie-jest-moja-marchewka/work/art/sprite-kit/`.
- **Erst POC, dann Menge:** Nach Phase 1 stoppen und auf Freigabe des Nutzers warten.

---

## 3. Arbeitsordner & Namensschema

Zielordner:
`episodes/001-gdzie-jest-moja-marchewka/work/art/sprite-kit/`

Unterordner:
```
00_master/        Master-Turnaround, Charakterblatt, Referenz-Übersicht
01_layers/        Rig-Layer (Kopf, Mütze, Augen, Brauen, Mund, Körper, Arme, Fäustlinge, Schal, Füße)
02_expressions/   Mund-/Augen-/Brauen-Kombinationen (mit/ohne Nase)
03_poses/         Vollkörper-Posen, 1920x1080 RGBA, konsistenter Anker
04_props/         Karotte, Kissen, Decke, Feuerwehrauto, Dino, Badematte, Ente, Kühlschrank-Details
05_backgrounds/   Raumplatten 1920x1080 (nur wenn beauftragt; Küche fehlt als Referenz)
06_shot_keyframes/ Zuordnung der 41 Shots zu Pose/Layer/Hintergrund + Start-/End-Keyframe
_qa/              Kontaktbögen, Checks, Ausschuss (nicht löschen, klar als _reject markieren)
manifest.json     Alle Assets: Datei, Typ, Blickrichtung, Nase an/aus, Größe, Anker, Status
```

Namensschema (Beispiel):
```
pysio__pose__ask_viewer__nose-off__v01.png
pysio__layer__head_base__nose-off__v01.png
pysio__layer__mouth_smile__v01.png
pysio__expr__worried__nose-off__v01.png
prop__carrot_whole__v01.png
bg__bedroom__wide__v01.png
```

**Technische Spezifikation:**
- Canvas: **1920×1080**, PNG, **RGBA** (transparent), sRGB.
- Quelle darf größer generiert werden (z. B. 2688×1512 oder 2048×2048) und wird sauber auf
  1080p herunterskaliert; keine Hochskalierung von zu kleinen Bildern.
- Konsistenter Anker: **Fußmitte unten** (z. B. x=960, y=1000 auf 1080p), Pysio-Stehhöhe im
  Master-Kit einheitlich (z. B. ~850–900 px von Fußsohle bis Bommelspitze); in `manifest.json`
  dokumentieren. Perspektive pro Pose gleich halten (Frontal/3/4 von vorn).
- Keine abgeschnittenen Körperteile bei Vollkörper-Posen; bei Layern Überlappung großzügig
  (Arme/Schal/Mütze), damit beim Riggen nichts fehlt.
- Kontaktbögen in `_qa/` als JPG/PNG mit Beschriftung (Dateiname) zur Sichtprüfung.

---

## 4. Deliverables

### A. Master & Rig-Layer (`00_master/`, `01_layers/`)
- Charakterblatt: Frontalansicht, 3/4 links, 3/4 rechts (optional Seite; Rückansicht nur falls
  nötig) – jeweils **mit Nase** und **ohne Nase**.
- Layer-Satz für Rigging (jeweils 1080p RGBA, ohne Nase wo zutreffend):
  - Kopf-Basis (ohne Nase), Karottennase separat (mit Blattansatz),
  - Mütze + Bommel (Bommel ggf. separat),
  - Augen offen/geschlossen/halb/weit, Pupillen (oder Augen als Varianten),
  - Brauen (neutral, hoch, besorgt, traurig, neugierig),
  - Mundformen (siehe B),
  - Wangen (falls nicht in Kopf-Basis),
  - mittlerer Schneeball + unterer Schneeball, 4 Kohleknöpfe (einzeln oder fest, aber Position
    dokumentiert),
  - Schal (Halsband + hängendes Ende, Fransen), Arme links/rechts, Fäustlinge links/rechts
    (verschiedene Griff-/Zeige-/Wink-Posen), Füße links/rechts.

### B. Ausdrucks-/Mund-Set (`02_expressions/`)
Mindestens diese Mundzustände, jeweils mit und ohne Nase, als Overlay passend zum Kopf:
1. Ruhe-Lächeln (6 Kohlepunkte + Mundwinkelstriche)
2. geschlossen, besorgt/flach
3. klein offen („Hm?“)
4. rund offen („Oh!“)
5. mittel offen (Sprechen)
6. weit offen (Rufen/Staunen)
7. Gähnen
8. Lachen (mit sichtbaren äußeren Kohlepunkten)
9. Mund zugehalten/Trichterform für „Rufen“ (Hände separat)
Augen: offen, Blick links/rechts/oben/unten, halb zu (schläfrig), zu (schlafend),
geschlossen fröhlich, weit aufgeschreckt, Blinzeln. Brauen: neutral, hoch, besorgt, traurig,
neugierig, flach (Denken).

### C. Posen-Bibliothek Episode 001 (`03_poses/`)
Jede Pose als Vollkörper 1080p RGBA, Nasenstatus angegeben. Mindestens:
1. `stand_neutral` (Nase an und ab)
2. `wave_hello` (Nase an; Master-Referenz)
3. `sleep_in_bed` (Nase ab; nur Kopf/Oberkörper oder als Szene mit Decke/Kissen)
4. `wake_yawn_arms_up` (Nase ab)
5. `grip_blanket_pull_down` (rechter Fäustling an Deckenkante, linker auf Matratze)
6. `sit_up_bed` (Nase ab)
7. `pat_cheeks` (beide Fäustlinge an Wangen)
8. `touch_empty_nose_spot` (rechter Fäustling an Nasenstelle)
9. `ask_viewer_open_mittens` (Nase ab, beide Fäustlinge offen seitlich)
10. `listen_nod` (Nase ab, Mund zu)
11. `point_up` (Nase ab, ein Fäustling zeigt nach oben)
12. `call_refrain_cupped_mouth` (beide Fäustlinge am Mund)
13. `kneel_lift_toy_left` und `kneel_lift_toy_right` (beide Fäustlinge sichtbar am Spielzeug)
14. `peek_under` (tief gebeugt, Nase ab)
15. `sit_rug_chin_tap` (Fäustling am Kinn, Blick nach oben)
16. `forehead_slap_aha` (Fäustling an Stirn)
17. `waddle_run` (2–4 Laufphasen oder mind. eine klare Watschelpose)
18. `climb_stairs_up_hand_on_rail` (eine Hand am Handlauf, Blick nach oben)
19. `bend_lift_bath_mat` (beide Fäustlinge am Läuferrand)
20. `shrug_mittens_out`
21. `fridge_grip_handle_right` (rechter Fäustling am roten Griff)
22. `fridge_push_door` (Fäustling an Tür)
23. `kneel_hold_pillow_overhead` (beide Fäustlinge an Kissen-Ecken)
24. `hug_carrot_cheek` (Nase ab, Karotte an Wange)
25. `boop_nose_on` (Nase an, ein Auge zu, beide Fäustlinge an Karotte) + `nose_on_smile`
26. `wave_goodbye_both_mittens` (Nase an)
27. `happy_bounce` (Nase ab, Karotte in Fäustlingen)

### D. Requisiten (`04_props/`)
- Karotte ganz mit grünem Kraut (separat, ohne Gesicht), evtl. Karotten-Tip-Variante.
- Großes flauschiges weißes Kissen (nur **ein** Kissen im Set; keine zweite Variante nötig).
- Cremefarbene Decke (± zerknüllt).
- Rotes **Spielzeug**-Feuerwehrauto (Oldtimer-Look: Leiter, aufgerollter Schlauch, vier Räder,
  zwei blaue Leuchten, runde gelbe Glocke; ausdrücklich Spielzeuggröße, nicht das große Fahrzeug
  aus `11-firetruck-outside.jpg`).
- Grüner Spielzeug-Dino (freundlich, große Augen).
- Gestreifter Badematten-Läufer (blau/rot/gelb, Fransen), gelbe Gummiente (**keine** zweite Ente
  auf dem Regal), Milchflasche, Butter, Käse, Marmeladenglas, Beerenschale (für Kühlschrank-Innenraum).

### E. Hintergrundplatten (`05_backgrounds/`, falls beauftragt)
1920×1080, ohne Pysio und ohne bewegliche Requisiten, untere ~12 % ruhig für Untertitel:
Schlafzimmer (ohne Auto!), Treppenhaus (Blick hinauf ohne Bett/Karotte), Spielzimmer (Feuerwehrauto
als separates Prop, nicht fest eingebrannt), Badezimmer, Küche (NEU nach `tree-house.md`), Baum
außen (nur Intro/Abspann). Bestehende Gemini-Bilder als Stilreferenz, Abweichungen laut `pysio.md`
korrigieren.

### F. Shot-Keyframe-Zuordnung (`06_shot_keyframes/`)
Für alle **41 Shots** aus `storyboard.html` (01A–12A) eine Tabelle/JSON:
Shot-ID, Beat, Zeitfenster, Hintergrund, benötigte Posen/Layer, Start-Keyframe, End-Keyframe,
Kamera (statisch/Push-in/Pull-back), Mund-Animation (PYSIO-Zeile ja/nein, welche Mundformen),
Requisitenzustand, offene Regie-Fragen (z. B. Beat 05, 08D, 10D). Noch keine Animation rendern,
nur die Keyframe-/Asset-Zuordnung.

---

## 5. Phasen & Freigabe-Gates

### Phase 0 — Plan & Tool-Check (keine Massenproduktion)
- Verfügbare Bildtools prüfen und im Report nennen.
- Ordnerstruktur anlegen; kurze Asset-Liste + Namensschema bestätigen.
- **Stopp:** kurzer Plan-Report an den Nutzer.

### Phase 1 — POC (Freigabe-Gate!)
Nur reproduzierbare Kernassets erzeugen und in `_qa/` zeigen:
1. Master-Turnaround (Front + 3/4) mit Nase, Nase ab.
2. 5 Kernposen: `ask_viewer_open_mittens`, `call_refrain_cupped_mouth`,
   `kneel_hold_pillow_overhead`, `fridge_grip_handle_right`, `wave_goodbye_both_mittens`.
3. 3 Mundformen: Ruhe-Lächeln (6 Punkte), mittel offen, weit offen – mit sichtbaren äußeren
   Kohlepunkten.
4. 2 Requisiten: Karotte, Spielzeug-Feuerwehrauto.
Jeweils 1080p RGBA auf Kontaktbogen. **Danach stoppen und auf Nutzer-Freigabe warten.**
Wenn die Qualität nicht reicht: ehrlich sagen, was das Tool nicht kann, und Alternative
vorschlagen (z. B. mehr manuelle Bereinigung, anderer Hintergrund, anderes Tool).

### Phase 2 — Vollständiges Kit (erst nach OK)
- Restliche Layer, Ausdrücke, Posen, Requisiten in kleinen Batches (max. ~8–10 Assets pro Batch),
  jedes Batch gegen die QA-Checkliste prüfen und kurz berichten.
- Ausschuss klar in `_qa/_reject/` ablegen, nie stillschweigend löschen.

### Phase 3 — QA & Abschluss
- `manifest.json` vollständig, alle Dateien 1920×1080 RGBA, keine fehlenden Alpha-Kanäle.
- Kontaktbögen pro Kategorie in `_qa/`.
- Abschlussbericht: was erstellt, was fehlt, bekannte Schwächen, empfohlene nächste Schritte
  (Rigging/Animation in welchem Tool).

---

## 6. QA-Checkliste pro Pysio-Asset

- [ ] **4 Kohleknöpfe** (2+2), nicht 2 oder 3.
- [ ] **6 Kohlepunkte** im Ruhemund + Mundwinkelstriche; bei offenem Mund äußere Kohlepunkte sichtbar.
- [ ] Genau **3 Schneebälle**, Kopf ~40 %, kurze Ärmchen, Schneefüße.
- [ ] Grüne Bommelmütze, rot-orange karierter Schal mit Fransen (Ende vorn links), rote Fäustlinge
      mit Daumen und Bündchen.
- [ ] Nase: im richtigen Nasenstatus (Beat 02–10 ohne; Beat 11 mit); ohne Nase glatte weiße
      Fläche ohne Delle/Schatten/Stumpf.
- [ ] Kein Auto, kein Bobbycar, kein Helm, keine Flügel, keine Schuhe, keine Schrift/Logos.
- [ ] Stil/Palette wie `look.md`; keine 3D-/Glanzartefakte, keine Papierkanten-Fehler.
- [ ] 1920×1080, RGBA, transparenter Hintergrund, **kein Farbsaum/Halo** an den Rändern.
- [ ] Konsistenter Anker (Fußmitte) und einheitliche Größe laut Manifest.
- [ ] Hände/Fäustlinge vollständig sichtbar, Daumen nicht vergessen, keine verschmolzenen Finger.
- [ ] Requisiten korrekt: ein Kissen, Karotte mit Kraut, Feuerwehrauto als Spielzeug (Leiter,
      Schlauch, blaue Leuchten, gelbe Glocke, 4 Räder), kein zweiter Ducky.

---

## 7. Abschlussbericht (Format)

Am Ende kurz und ehrlich:
1. **Ergebnis:** Anzahl Assets pro Kategorie, POC- vs. finaler Status.
2. **Wo es hakt:** konkrete Fehlerbilder/Tools/Qualitätsgrenzen.
3. **Dateien:** Pfad zu `manifest.json`, Kontaktbögen, Shot-Keyframe-Tabelle.
4. **Empfehlung:** Kann man damit Pysio animieren (Rig/Tool), oder ist die Seedance-Route
   realistischer? Keine Erfolgsmeldung ohne Sichtprüfung.

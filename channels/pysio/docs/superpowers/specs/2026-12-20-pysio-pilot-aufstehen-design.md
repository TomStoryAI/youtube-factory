# Design: Pysio Pilot — „Aufstehen & die verschwundene Nase" (Blender-Hybrid)

**Datum:** 2026-12-20 · **Status:** Entwurf zur Freigabe · **Episode:** 001 — *Gdzie jest moja marchewka? / Wo ist meine Karotte?*

## 1. Absicht & Warum

Der Look steht: Die 12 Lookdev-Bilder in `work/art/lookdev/raw/` sind **exakt** das Ziel-Aussehen
(vom Nutzer am 2026-12-20 bestätigt). Was fehlt, ist Leben in der Bewegung.

Der Pilot testet einen neuen Produktionsweg für den **neuen Anfang der Geschichte**:

> Pysio wacht im Schlafzimmer auf, steht langsam aus dem Bett auf, merkt, dass seine Nase fehlt,
> sucht erst tastend, dann verzweifelt, fragt uns, steigt aus dem Bett und watschelt zur runden
> Tür Richtung Treppe hinaus.

**Prinzip:** Blender bleibt die Animations-Bühne. Pro Raum gibt es eine schöne, leere
Hintergrundplatte; alles Bewegliche wird einzeln mit Nano Banana (Gemini-Bilder im eigenen Chrome)
als freigestelltes Teil erzeugt; Blender setzt die Teile in die Platte ein und animiert sie
deterministisch (kein KI-Bild pro Frame, keine Kosten pro Render).

Überzeugt der Pilot, wird die ganze Episode als ein durchgehender Weg durch das Baumhaus neu
aufgebaut (nicht Teil dieses Designs).

## 2. Ziele

1. **Pilotfilm** „Aufstehen & die verschwundene Nase", **~27,5 s**, 1920×1080, 24 fps, H.264-MP4,
   **stumm** (keine Stimmen, keine Musik; keine ElevenLabs-Aufrufe).
2. **Pysio sieht exakt aus wie auf seinen Lookdev-Bildern** — nachweisbar per Überlagerung gegen
   `01-portrait-b.jpg` (stehend, mit Schal) und `03-bedroom-wide.jpg` (im Bett, ohne Schal).
3. **Lebendige „alte-Disney"-Bewegung** (nur die Bewegungsart, nicht der Zeichenstil): Squash &
   Stretch, Anticipation, Überschwinger + Nachfedern, Arcs, Follow-through von Bommel und Schal,
   ausdrucksstarke Posen, Mikro-Bewegung in den Holds.
4. **Wiederverwendbare Werkstatt:** eigener Projektordner mit Prompts, Rohbildern, Freistellern,
   Rig-Konfiguration, Blender-Build-Skript, QA-Bögen und README — der Pilot ist aus den Dateien
   reproduzierbar.

## 3. Nicht-Ziele

- Kein kompletter Film, keine weiteren Räume (Treppe, Spielzimmer, Bad, Küche), keine Außenansicht.
- Keine Stimmen, Musik, Geräusche, Untertitel, Titelbild, kein Lip-Sync auf echte Aufnahmen
  (Mundformen für Pysios Satz werden angelegt, das Timing kommt später mit den Stimmen).
- Kein Neudesign des Looks, keine neuen Figuren, keine Änderung an Storyboard/Skript.
- Die Karotte ist im Pilot **nirgends zu sehen** (auch nicht als Spitze unterm Kissen — das ist
  Beat 02 des Gesamtfilms, nicht Teil des Piloten).

## 4. Anti-Ziele (Fehlschlag, auch wenn es technisch läuft)

- Pysio wirkt off-model: andere Proportionen, andere Tusche, 3D-Glanz, falsche Mütze/Schal/
  Fäustlinge, falsche Knopfzahl, falscher Mund, Nase wo keine sein darf.
- Puppenstarre: gleitende Füße, starre Drehungen, sichtbare „Aufkleber"-Teile, lineare Robotik.
- Flimmern, Farbsäume an Freistellern, springende Köpfe beim Gesichtswechsel, Platten-Drift.

## 5. Verbindliche Grundlagen & Grenzen

- Look: `content/bible/look.md` (Palette, Stil-Suffix, keine Schrift, untere ~12 % ruhig halten,
  keine Studio-/Markennamen in Prompts).
- Figur: `content/bible/pysio.md` + `work/art/lookdev/_pysio.txt` (3 Schneebälle, Kopf ~40 %,
  grüne Bommelmütze, rot-orange karierter Schal mit Fransen, rote Fäustlinge mit Daumen, genau
  4 Kohleknöpfe 2+2, Kohlepunkt-Mund aus 6 Punkten mit Mundwinkelstrichen, ohne Nase glatte
  weiße Stelle, rosa Wangen, Sepia-Tusche `#2B2118`, Schnee `#F7F3EA`, Schatten `#A9C4D8`).
- Raum: `content/bible/tree-house.md` (Schlafzimmer 1. OG: Bett West, Rundfenster Nord, runde
  Tür Ost zur Treppe, kein rotes Auto, ein Kissen, Spielzeug-Ecke mit Bausteinen/Dino/Brettspiel).
- Lookdev-Bilder sind Referenz und Kanon; `work/art/lookdev/raw/`, `work/references/`,
  `work/prototypes/` sowie `blender-poc/` und `gemini-anim-poc/` werden **nicht** verändert.
- Werkzeuge: Gemini-App im eigenen Chrome (Port 9333, Profil `%TEMP%\pysio-sprite-chrome`,
  `gemini_gen.mjs`; Ausgabe nativ 1344×756 → Lanczos auf 1920×1080), Python 3.7 + Pillow/numpy/scipy,
  Node 22, ffmpeg, Blender 4.5.9 LTS portabel (`<tools>\blender-4.5.9-windows-x64\blender.exe`).
- Kein Geld, keine ElevenLabs-Aufrufe. Nutzer-Chrome auf Port 9222 bleibt unangetastet.

## 6. Wege (verglichen und entschieden)

| | Weg | Vorteil | Nachteil |
|---|---|---|---|
| A | **Feingegliederte Papierpuppe:** viele Einzelteile, Gesichter als Austauschbilder, Arme mit Ellbogen, Füße, Schal, Decke mit Formschlüsseln; alles in Blender gekeyt | wiederholbar, Timing frei, Lippenbewegung später leicht | starre Teile können puppenhaft wirken, gerade beim Aufsitzen, Tasten, Entsetzen |
| B | **Gezeichnete Schlüsselposen:** Nano Banana zeichnet die Schlüsselposen, Blender blendet/verformt dazwischen | jede Pose echte Zeichnung | viele Einzelbilder, Übergänge verwischen, Timing schwer änderbar, Ausrichtung aufwendig |
| C | **Hybrid** (vom Nutzer gewählt): Rig aus A für alles Flüssige + gezeichnete Schlüsselposen aus B als Austauschbilder für die großen Schauspiel-Momente | lebendige Bewegung **und** echte Lookdev-Zeichnung | zwei Techniken, sauber getrennte Zuständigkeiten nötig |

**Entscheidung:** Weg **C**.

## 7. Design

### 7.1 Ordner & Ergebnisse

Neu: `episodes/001-gdzie-jest-moja-marchewka/work/art/pilot-aufstehen/`

```
prompts/                 alle Nano-Banana-Prompts (Platte, Pysio-Teile, Kopfzustände, Posen, Schal)
assets/raw_gemini/       Rohbilder (1344×756) + Logs
assets/plate/            Schlafzimmer-Platte 1920×1080
assets/pysio/            freigestellte Rig-Teile (RGBA, Anker im Manifest)
assets/pysio/heads/      pixelgenaue Kopfzustände (Austauschbilder)
assets/pysio/poses/      gezeichnete Schlüsselposen (Aufsitzen, Abstieg)
assets/props/            Decke, Schal-Varianten
tools/                   gemini_gen.mjs, cut_parts.py, align_heads.py, build_scene.py, animation.json, qa_tools
out/                     pilot_aufstehen_1080p_24fps.mp4 (+ _boil.mp4), pilot_aufstehen.blend
renders/frames/          PNG-Frames
qa/                      Kontaktbögen, Overlays, Filmstreifen, Vergleich gegen Lookdev
README.md                Methode, Zeitleiste, Reproduktion, ehrliche Grenzen
```

### 7.2 Zeitleiste des Piloten (~27,5 s, 24 fps, Frame 1 = 0,0 s)

| Seg | t (s) | Handlung | Technik |
|---|---|---|---|
| P1 | 0,0–4,0 | Schläft; Decke hebt/senkt sich (2 Atemzüge); ruhiger Ansatz | Kopf `sleep`; Decke atmet |
| P2 | 4,0–4,6 | Augen öffnen sich langsam, Doppel-Blinzeln | `sleep`→`awake`/`blink` |
| P3 | 4,6–6,2 | Großes Gähnen, beide Arme hoch zum V-Stretch, Bommel hebt sich | Kopf `yawn`/`stretch`; Arme |
| P4 | 6,2–7,2 | Arme sinken; rechter Fäustling greift sichtbar die Deckenkante, linker liegt auf der Matratze | Kopf `rest`; Hand `grip` |
| P5 | 7,2–8,5 | Zieht die Decke in einer langsamen, sichtbaren Bewegung herunter; Brust wird frei | Decke `pull` 0→1; Hand folgt Griffpunkt |
| P6 | 8,5–10,3 | Sitzt langsam auf, lehnt sich vor, Decke rutscht auf den Schoß, kleiner Überschwinger, Bommel wackelt | Kopf `rest`; **gezeichnete Cels** `situp_1..3` (inkl. Schoßdecke) |
| P7 | 10,3–12,8 | Tätschelt Wangen: links, rechts, beide (leichtes Lächeln) | Hände `relaxed`; Kopf `rest` |
| P8 | 12,8–14,4 | Rechter Fäustling zur Gesichtsmitte: tipp, halten, tipp — nichts da | `rest`→`worried` |
| P9 | 14,4–16,2 | „Hm?" — schnelleres Tippen (tipp-tipp-tipp), Brauen hoch, Blick links/rechts | `hm`, `look_left/right` |
| P10 | 16,2–17,4 | Fäustlinge schweben; Blick auf die leeren Hände, dann hoch; Halt | `look_down`→`worried` |
| P11 | 17,4–18,6 | Schreck: Augen weit, Brauen hoch, rundes „Oh", kleiner Körper-Pop, Bommel hüpft | `shocked`/`oh`; Squash-Pop |
| P12 | 18,6–19,8 | Schneller Blick links, rechts, auf die Fäustlinge | `look_left/right/down` |
| P13 | 19,8–23,2 | Zu uns: besorgte Brauen, Mund bewegt sich (geplant 20,1–23,0): „Hm? … Wo ist meine Karotte?!" — stumm | `worried` + `talk_medium`/`talk_wide`; Hände `open` |
| P14 | 23,2–24,0 | Halt; Blick zur Tür; nimmt den Schal vom Bettpfosten und legt ihn in einem Schwung um | Schal-Wechsel |
| P15 | 24,0–25,4 | Klettert aus dem Bett: rutscht an die vordere Bettkante, stößt sich ab, landet mit Squash + Nachfedern | **gezeichnete Cels** `edge_sit`, `edge_push`, `land` |
| P16 | 25,4–27,5 | Watschelt 3–4 Schritte zur runden Treppentür (Bild rechts), Schal und Bommel schwingen, wird zur Tür hin kleiner und verschwindet hinter dem Türpfosten; Halt | **gezeichnete Lauf-Cels** `walk_1..4` (3/4-Ansicht, Zweier-Takt), Skalierung 1,0 → 0,62, Tür-Maske |

Die Zeitangaben sind Startwerte; feinjustiert wird am fertigen Bild. Kein Ton im Pilot.

### 7.3 Hintergrundplatte

- **Eine** Platte, 1920×1080, Blick wie `03-bedroom-wide.jpg` bzw. die bewährte POC-Platte
  (`blender-poc/assets/plate_empty_room_1080p.png`): ganzes Bett links, Rundfenster Mitte,
  runde Treppentür rechts, Spielzeug-Ecke unten links (Bausteine, Dino, Brettspiel).
- Inhalt: **kein Pysio, kein rotes Auto, ein Kissen, keine Karotte, keine Decke** (Decke ist
  bewegliches Teil), Schneeflecken, Girlande, Laterne; untere ~12 % ruhig.
- Erzeugt aus der Lookdev-Referenz `03-bedroom-wide.jpg` mit dem bewährten Leer-raum-Prompt;
  falls das neue Bild nicht besser ist als die vorhandene POC-Platte, wird die POC-Platte
  übernommen. Kissen und Bett sind in der Platte statisch (im Pilot bewegen sie sich nicht).
- Blender: Platte z=0, Farben unverändert (Emission, View Transform „Standard").

### 7.4 Pysio — Rig-Teile (Weg A)

Alles entsteht mit `01-portrait-b.jpg` als Master-Referenz (im Bett zusätzlich `03-bedroom-wide.jpg`
als Referenz für den liegenden, schal-losen Pysio), auf Teal `#2BA6A6`, Freistellung mit
`cut_parts.py`, Prüfung per Overlay. **Ohne Nase** (glatte weiße Stelle) in allen Pilotteilen.

| Teil | Beschreibung |
|---|---|
| `torso` | mittlerer + unterer Schneeball zusammen, 4 Kohleknöpfe (2+2), Squash & Stretch über eine Steuer-Ebene |
| `head_<zustand>` | pixelgenaue Kopfzustände mit Mütze, Bommel, Wangen, Augen, Brauen, Mund (Liste unten) |
| `arm_upper` | kurzes Schnee-Oberarm-Teil (für links gespiegelt) |
| `forearm_<hand>` | Unterarm + Fäustling mit geripptem Bündchen und Daumen; Handzustände: `relaxed`, `grip`, `open` (gespreizt, für „Habt ihr …?!") |
| `foot` | Schnee-Füßchen (links/rechts gespiegelt) |
| `scarf_worn` | Schal um den Hals, ein Ende hängt vorn links (wie `01-portrait-b`) — eigenes Teil am Körper, damit es nachschwingen kann |
| `scarf_lying` | derselbe Schal zusammengelegt auf dem Bettpfosten (P14), plus `scarf_swing` für den Schwung |
| `blanket` | cremefarbene Decke wie Lookdev 03; Gitter mit Formschlüsseln `pull` und `settle` (aus dem POC übernommen/angepasst) |

**Kopfzustände (Austauschbilder, gleicher Ausschnitt, pixelgenau):** `sleep` (Augen zu, ruhiger
Mund), `awake` (Augen offen, Ruhemund), `blink` (kurz zu), `half` (schläfrig halb zu), `yawn`
(Mund weit offen, äußere Kohlepunkte sichtbar), `stretch` (Augen freudig zu), `rest`
(Ruhelächeln, 6 Punkte), `worried` (Brauen schräg, flacher Mund), `hm` (klein offen), `oh`
(rund offen), `shocked` (Augen weit, Brauen hoch, Mund rund), `look_left`, `look_right`,
`look_down`, `talk_medium`, `talk_wide` (Sprechen), `sad` (enttäuscht). Startliste ~17 Zustände;
der Bau darf zusammenlegen/ergänzen, solange jede Aktion der Zeitleiste abgedeckt ist und die
Lock-Regeln (6-Punkt-Mund, äußere Punkte sichtbar, 4 Knöpfe) stimmen.
Alle Zustände entstehen als Same-Chat-Edits aus einem noseless Kopf-Basisbild (bewährt: POC-Köpfe
lagen pixelgenau übereinander). Verschiebt sich ein Edit, richtet `align_heads.py` ihn an
Bommel/Wangen aus; danach Overlay-Prüfung.

**Gezeichnete Schlüsselposen (Weg B, nur für die großen Schauspiel-Momente):**
Jede Pose ist ein **komplettes Cel** (Pysio mit Kopf, Körper, Armen und allem, was er in dieser
Pose berührt) — kein Bett, kein Kissen, keine freie Decke. Freisteller über Teal, Look-Test per
Overlay wie alle Pysio-Teile. Köpfe und Arme sind in den Posen eingebacken; das Rig (Körper,
Kopf, Arme, Decke) wird während einer Pose ausgeblendet.
- `situp_1`, `situp_2`, `situp_3`: Aufsitzen (halb aufgerichtet → fast aufrecht → aufrecht mit
  Überschwinger). **Die Schoßdecke ist Teil des Cels** (Pysio sitzt aufgerichtet, die Decke liegt
  zusammengeschoben auf dem Schoß, Hände darauf wie in `03-bedroom-wide`/POC). Die letzte Pose
  `situp_3` muss deckungsgleich mit dem Rig-Zustand zu Beginn von P7 sein (gleicher Kopf `rest`,
  gleiche Deckenkontur `settle`, gleiche Handlage) — per Overlay geprüft und notfalls am Rig
  angeglichen, damit der Rückwechsel Pose → Rig unsichtbar ist.
- `edge_sit`, `edge_push`, `land`: an der vorderen Bettkante sitzen (Beine hängen herunter) →
  abdrücken → Landung auf dem Boden (Squash, Füße sichtbar). Diese Cels liegen über der Platte
  neben dem Bett; die Decke bleibt in ihrer `settle`-Form auf dem Bett liegen (Rig-Decke bleibt
  sichtbar, nur das Pysio-Rig ist ausgeblendet).
- `walk_1..4`: Watschel-Zyklus in **3/4-Ansicht nach rechts** (Kontakt links, Zwischenschritt,
  Kontakt rechts, Zwischenschritt) mit Schal und Bommel in Schwung, im **Zweier-Takt** (12
  Zeichnungen/s) gespielt. Die 3/4-Ansicht ist nicht in den Lookdev-Bildern enthalten und wird
  deshalb aus `01-portrait-b.jpg` und dem Charakter-Block neu gezeichnet (Mütze, Schal mit
  hängendem Ende, vier Knöpfe, Fäustlinge, Füßchen) und per Overlay/Gegenüberstellung geprüft.
Die Posen werden gegen die Rig-Teile farblich/strichstärken-mäßig abgeglichen, damit der Wechsel
nicht als Stilbruch auffällt.

**Schal-Entscheidung (mein Vorschlag):** Im Bett trägt Pysio keinen Schal — genau wie in
`03-bedroom-wide.jpg`. Der Schal liegt sichtbar auf dem Bettpfosten. Beim Aufstehen (P14) nimmt er
ihn mit einem Schwung um, danach trägt er ihn wie in `01-portrait-b.jpg`. So bleibt er in jeder
Einstellung genau der Pysio seines Referenzbildes.

### 7.5 Rig & Animation in Blender

- **Welt = 1080p-Pixel**, orthografische Kamera 1920×1080, feste Kamera (optional minimaler
  Push-in ≤ 3 % in P1, sonst statisch), Emission-Shader, geblendete Transparenz, „Standard".
- **Steuerung** (leere Objekte, gekeyt): `root` (Position), `body` (Squash & Stretch, Rotation,
  Neigung), `head` (Drehpunkt Hals; Neigen, Heben, Mini-Squash), `hand_R`/`hand_L` (Zielpunkte),
  `foot_R`/`foot_L`, `scarf` (Pendel-Rotation). Die Arme sind **zweiteilig** (Oberarm + Unterarm/
  Fäustling): Die Gelenkwinkel werden in `build_scene.py` aus den Handzielen analytisch berechnet
  (2-Gelenk-IK, Ellbogen bevorzugt unten/außen) — keine Blender-Constraints nötig, alles bleibt
  als Keyframes in der Datei.
- **Tiefenreihenfolge (z):** Platte 0 < Körper 20 < Decke 30 < Kopf 40 < Arme 50 (Arme stehen
  auf 25 = hinter der Decke, solange sie zugedeckt sind, und wechseln per konstantem Z-Key nach
  50, sobald der Fäustling über die Kante kommt — wie im POC). Beim Tasten liegen die Hände vor
  Gesicht/Körper; der rechte Fäustling am Decken-Griffpunkt folgt der Deckenverformung.
  Pose-Cels liegen auf Ebene 25 (über der Platte, unter der vorderen Tür-Maske auf 60);
  Rig-Körper/-Kopf/-Arme/-Decke sind während einer Pose ausgeblendet, die Rig-Decke bleibt nur
  bei den `edge_*`/`land`/`walk_*`-Cels sichtbar.
- **Maßstab & Laufweg (P15–P16):** Stehende Pysio-Größe am Bett = 1,0 (Kopf ~200 px,
  Gesamthöhe ~480–500 px, wie die POC-Köpfe im Bett). Die runde Treppentür der Platte ist nur
  ~165 px breit und ~410 px hoch; Pysio wird auf dem Weg zur Tür deshalb perspektivisch kleiner
  (Skalierung 1,0 → 0,62, Endgröße ~300 px) und läuft schräg nach hinten rechts auf die Tür zu.
  Zum Schluss schiebt sich eine **Tür-Maske** (Kopie des rechten Mauerpfostens der Platte,
  z=60) vor ihn, sodass er sichtbar hinter dem Pfosten in der Treppe verschwindet.
  Steht am Ende der Szene am Schwellenrand, bevor er hinter dem Pfosten verschwindet.
- **Decke:** Formschlüssel `pull` (Kante herunter, Griff-Delle) und `settle` (Rest auf dem Schoß),
  Atmung über Skalierung; Werte werden an die neue Platte angepasst.
- **Kopfwechsel:** pixelgleiche Ebenen, umgeschaltet per Sichtbarkeits-Keys (konstant), immer an
  einem Blinzeln oder einer Kopfbewegung; Zwischenzustände über 1–2 Frames Mischung nur, wenn
  es sauber aussieht.
- **Bewegungsregeln („alte Disney"-Handschrift):** Anticipation vor jeder großen Aktion;
  Squash & Stretch 1,04–1,12; Bögen statt Geraden; Überschwingen + Zurückfedern (Bommel 2–3
  Frames später); Follow-through bei Schal und Bommel; Holds nie tot (Atmung, Pupillen-/Kopf-Mikro,
  Brauen); knackige Beschleunigung beim „Oh!"; Füße setzen sichtbar auf (kein Gleiten).
- **Boil (optional):** dieselbe UV-Jitter-Variante wie im POC (`--boil 1`) als Zweitfassung.
- `animation.json` beschreibt Ebenen, Anker, z, Eltern, Spuren und Zustandswechsel; `build_scene.py`
  baut Szene, Keyframes, Formschlüssel und rendert (Stills / Framebereich / `.blend`).

### 7.6 Prüfungen & Freigabe-Gates

- **Gate 1 — Bauteile (Nutzer-Freigabe):** Platte, Pysio-Rig-Teile, alle Kopfzustände,
  Schlüsselposen, Schal — als Kontaktbögen und **Überlagerungen** gegen `01-portrait-b.jpg`
  (stehend) und `03-bedroom-wide.jpg` (im Bett). Erst nach OK wird animiert.
- **Gate 2 — Bewegung (Nutzer-Freigabe):** Filmstreifen je Aktion + Vorschau-MP4 (50 % oder voll).
- **Gate 3 — Fertiger Pilot:** MP4 1080p/24 fps (+ Boil-Fassung), `.blend`, README.
- **Automatische QA:** Hintergrund außerhalb von Pysio/Decke pixelgleich zur Platte; Abstand
  Fäustling–Decken-Griffpunkt ≤ 2 px während des Ziehens; keine Alpharänder/Farbsäume
  (Sichtprüfung + Randpixel-Test); Knopfzahl/Mundpunkte je Kopfzustand visuell geprüft.

### 7.7 Risiken & Ausweichwege

| Risiko | Ausweichweg |
|---|---|
| Nano Banana zeichnet Pysio nicht exakt wie Lookdev | Prompt mit Charakter-Block + Referenzbild, Same-Chat-Edits, mehrere Anläufe; Auswahl nur nach Overlay-Test |
| Kopfzustände nicht pixelgenau | `align_heads.py` über Bommel-/Wangen-Merkmale, sonst Neuerzeugung im selben Chat |
| Gezeichnete Posen passen nicht zum Rig (Stilbruch) | Moment im Rig lösen (Aufsitzen mit Teilen + Squash), Posen nur wo sie überzeugen |
| Zweiteilige Arme wirken unnatürlich | Rückfall auf starren Arm wie im POC (dort sah es fürs Ziehen gut aus) |
| Aus-dem-Bett-Klettern ist im Rig zu steif | Gezeichnete Cels `edge_sit`/`edge_push`/`land` + Lauf-Cels `walk_1..4` |
| 3/4-Watschelzeichnungen wirken off-model | Mehrere Anläufe mit Master-Referenz + Overlay-Test; Rückfall: Pilot endet auf der `land`-Pose mit Blick zur Tür (ohne Lauf), oder Watscheln frontal zur Kamera mit Drehung |
| Pose-Cel und Rig passen am Übergang nicht zusammen | `situp_3` per Overlay an den Rig-Anfangszustand von P7 angleichen; sonst Aufsitzen im Rig (POC-Technik + Überschwinger) |
| Schal-Anziehen wirkt umständlich | Alternativ: Schal bleibt im Pilot am Pfosten liegen, Pysio trägt ihn ab der ersten stehenden Pose (Entscheidung bei Gate 2) |
| Auflösung (1344×756 nativ) | Wie bisher Lanczos auf 1920×1080; keine Zoomfahrten über 1,05 hinaus |

## 8. Entscheidungen von Claude (bitte beim Lesen mitprüfen)

1. **Ein-Platten-Konzept:** eine Platte im Lookdev-03-Bildaufbau (ganzes Bett links, Fenster,
   Treppentür rechts), damit Aufstehen **und** Hinauswatscheln in einer Einstellung funktionieren;
   keine Nahaufnahme-Platte im Pilot.
2. **Kissen und Bett sind Teil der Platte** (statisch im Pilot); beweglich sind Decke, Pysio-Teile, Schal.
3. **Schal:** liegt auf dem Bettpfosten, wird beim Aufstehen umgelegt (siehe 7.4); im Bett kein Schal.
4. **Karotte im Pilot nicht sichtbar**, auch nicht als Spitze unterm Kissen.
5. **Pilot stumm**; Mundformen für Pysios Satz werden gebaut, Timing erst mit echten Stimmen.
6. **Zwei Freigabe-Gates** vor der Animation (Bauteile) und nach der Bewegung.
7. **Baumaterial:** POC-Werkzeuge (`gemini_gen.mjs`, `cut_parts.py`, `build_scene.py`) werden als
   Kopie in den neuen Ordner übernommen und dort erweitert; `blender-poc/` bleibt unverändert.
8. **Sprech-Timing im Pilot** nach Skript Beat 03 (Pysio 20,1–23,0 s), damit die Mundbewegung
   später auf die Stimmen gelegt werden kann.
9. **Gezeichnete Cels statt loser Posen:** `situp_1..3` bringen ihre Schoßdecke mit; `situp_3` ist
   deckungsgleich mit dem Rig zu Beginn von P7. `edge_*`/`land`/`walk_*` liegen über der Platte,
   die Rig-Decke bleibt auf dem Bett liegen.
10. **Watscheln in 3/4-Ansicht** als gezeichneter 4er-Zyklus im Zweier-Takt, mit Perspektiv-
    Skalierung 1,0 → 0,62 zur Treppentür und Tür-Maske (rechter Mauerpfosten), hinter der Pysio
    verschwindet. Die 3/4-Ansicht ist neues Artwork nach Master-Referenz, kein Lookdev-Kanon.

## 9. Offen für den Bau

Prompt-Formulierungen im Einzelnen, genaue Ankerkoordinaten, endgültige Kopfzustandsliste,
IK-Parameter (Ober-/Unterarmlängen), Fein-Timing, Auswahl der Decken-Formschlüsselwerte,
Boil-Stärke, konkrete QA-Schwellen für die Overlays.

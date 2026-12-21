# Design: Pysio — Schlafzimmer-Sequenz „Aufstehen & Rausgehen" (gezeichnete Phasen)

**Datum:** 2026-12-21 · **Status:** Entwurf zur Freigabe · **Episode:** 001 — *Gdzie jest moja marchewka? / Wo ist meine Karotte?*

## 1. Absicht & Warum

Der Nutzer hat unter drei Prototypen (`work/art/aufstehen-proto/`) den **A-Weg „Gezeichnete Phasen"** gewählt
(„Das sieht wirklich super aus"). Jetzt sollen die zwei Bewegungsstücke, die die Geschichte tragen,
**perfekt** werden: **Pysio steht im Schlafzimmer aus dem Bett auf und geht zur runden Treppentür hinaus** —
als Bewegung auf der Schlafzimmer-Platte („die Bewegungen auf ein Bild mappen in seinem Schlafzimmer").

Warum der A-Weg: Der gescheiterte Pilot (`work/art/pilot-aufstehen/`) war an der Puppe gescheitert — Arme aus
zwei winzigen Einzelteilen mit 2-Gelenk-IK („fliegende Fäustlinge", Ellbogen-Flips), ein harter Z-Ebenen-Sprung
(„Arme erscheinen unter der Decke") und der Wechsel zwischen gezeichneten Cels und Rig mit wandernder
Formschlüssel-Decke („Decke komplett am falschen Ort, reingemogelt"). Im A-Weg ist **jede Phase eine
vollständige, gezeichnete Figur**; es gibt keine losen Glieder, kein IK, keine Ebenen-Tricks, keine
Decken-Formschlüssel. Blender ist nur noch deterministische Bühne: Timing, Halteposen, Ganz-Cel-Bewegung
(Stauchen/Strecken, Bogen, Überschwinger), Overlays.

## 2. Ziele

1. **Eine durchgehende Schlafzimmer-Sequenz**, ca. **11–12 s**, 1920×1080, 24 fps, H.264-MP4, **stumm**
   (keine ElevenLabs-Aufrufe): Schlafen im Bett → Aufwachen → Aufsitzen → zur Bettkante drehen →
   Schal nehmen → Abdrücken → Landung auf dem Boden → Watscheln zur runden Treppentür → hinter dem
   Türpfosten verschwinden.
2. **Die Figur liest sich in jedem Frame als ein Körper** — on-model, kinderfreundlich, keine fliegenden
   oder auftauchenden Glieder, keine Sprünge der Decke.
3. **Lebendige „alte-Disney"-Bewegung**: Antizipation vor jeder großen Aktion, Squash & Stretch,
   Bögen, Überschwinger + Nachfedern, Atmung in Haltephasen, nie tote Holds.
4. **Deterministisch & kleinschrittig**: Alles aus Skripten + einmalig erzeugten Zeichnungen reproduzierbar;
   jede Phase wird als eigener kleiner Vorschau-Clip geprüft, bevor sie in die Gesamtsequenz wandert.
5. **Wiederverwendung, wo es trägt:** Die im Pilot bewährten Dinge (Platte, Tür-Maske, Aussteig-/
   Watschel-Cels, Platzierungen, Schal-Teile) werden kopiert und weiterbenutzt; nichts am Pilot-Ordner
   geändert.

## 3. Nicht-Ziele

- Keine weiteren Räume, kein Nase-suchen/Tasten/Sprechen aus dem alten Piloten (P7–P14), kein Gähnen-
  V-Stretch mit ausgestreckten Armen, keine Stimmen/Musik/Ton, kein Lip-Sync, keine Karotte, kein rotes Auto.
- Keine Änderung an Lookdev, Storyboard, Skript, Figuren-Design.
- Kein neuer Puppen-Rig, kein IK, keine zweiteiligen Arme, keine Decken-Shape-Keys.
- Kein Blinzeln/Bommel-Wackeln in allen Phasen: C-Overlays nur dort, wo sie in der Prüfung sichtbar helfen.

## 4. Anti-Ziele (Fehlschlag, auch wenn es technisch läuft)

- Figur wirkt off-model (andere Proportionen, falsche Knopfzahl, Nase, fehlender/falscher Schal).
- Sichtbare Lücken/Nahtstellen an Schulter/Hals, abgelöste Teile, Z-Ebenen-Pops.
- Decke springt oder wirkt „reingemogelt"; zwei verschiedene Decken gleichzeitig sichtbar.
- Gleitende Füße, Roboter-Interpolation, Dia-Show-Gefühl in den Haltephasen.
- Flackern/Drift der Platte außerhalb der Figur.

## 5. Verbindliche Grundlagen & Grenzen

- Look: `content/bible/look.md`; Figur: `content/bible/pysio.md` + `work/art/lookdev/_pysio.txt`; Raum:
  `content/bible/tree-house.md`. Lookdev-Bilder (`work/art/lookdev/raw/`) sind Kanon.
- Pysio-Lock: 3 Schneebälle (Kopf ~40 %), grüne Bommelmütze, rot-orange karierter Schal mit Fransen
  (Ende vorn links), rote Fäustlinge mit Bündchen + Daumen, genau 4 Kohleknöpfe (2+2), Mund aus 6
  Kohlepunkten + Mundwinkelstrichen, ohne Nase (glatte weiße Stelle), rosa Wangen, Sepia-Tusche `#2B2118`.
- **Kein Schal im Bett** (wie `lookdev/raw/03-bedroom-wide.jpg`); der Schal liegt sichtbar auf dem
  Bettpfosten und wird beim Aufstehen genommen; ab der Bettkante trägt Pysio ihn (wie `01-portrait-b.jpg`).
- Kein Geld, keine ElevenLabs-Aufrufe. Gemini nur über eigenen Chrome `:9333` (Profil
  `%TEMP%\pysio-sprite-chrome`); Nutzer-Chrome `:9222` nie anfassen. Gemini-Bilder sparsam: Tageslimit
  beachten, bei „Limit erreicht" nicht blind wiederholen, sondern mit dem vorhandenen Material weiterarbeiten
  und ehrlich dokumentieren.
- Werkzeuge: Blender 4.5.9 LTS portabel (`<tools>\blender-4.5.9-windows-x64\blender.exe`),
  Python 3.7 (`<python>/python.exe`) + Pillow/numpy/scipy, Node 22, ffmpeg.
- Bestehende Ordner `lookdev/`, `references/`, `prototypes/`, `blender-poc/`, `gemini-anim-poc/`,
  `sprite-kit/`, `pilot-aufstehen/`, `aufstehen-proto/` werden **nur gelesen/kopiert, nie geändert**.

## 6. Wege (Prototypen verglichen, entschieden)

| | Weg | Prototyp | Befund | Entscheidung |
|---|---|---|---|---|
| A | **Gezeichnete Phasen:** jede Phase ein vollständiges Cel, Blender macht Timing + Ganz-Cel-Bewegung | `aufstehen-proto/A_gezeichnet/` | on-model, sehr ausdrucksstark, keine losen Teile; Schwäche: Bildwechsel an Phasengrenzen, keine Sekundärbewegung in Holds | **gewählt** |
| B | Vereinfachte Papierpuppe (einteilige Arme, kein IK, feste Ebenen) | `aufstehen-proto/B_puppe/` | überraschend geschlossen, aber Puppenstarre bleibt, kein echtes Aufstehen ohne Beine (Hüpfer), Füße rutschen | verworfen |
| C | Hybrid: A + Overlays (Gesichtstausch, Bommel-Wackeln) | `aufstehen-proto/C_hybrid/` | sieht fast gleich aus wie A; Overlays funktionieren, kosten aber Pflegeaufwand pro Phase | **nur selektiv als Zugabe zu A** |

**Entscheidung (Nutzer, 2026-12-21):** Weg **A**, mit C-Trick (Gesichtstausch/Blinzeln) nur dort, wo er
in den Haltephasen wirklich etwas bringt (mindestens: Aufwachen im Bett).

## 7. Design

### 7.1 Ordner & Ergebnisse

Neu (nichts Bestehendes ändern): `episodes/001-gdzie-jest-moja-marchewka/work/art/schlafzimmer-aufstehen/`

```
prompts/              neue Gemini-Prompts (In-Bett-Phasen), Vorlagen aus pilot-aufstehen/prompts/
assets/raw_gemini/    neue Rohbilder (1344×756) + Logs
assets/plate/         Kopien: plate_bedroom_1080p.png, door_fg_mask.png
assets/cels/          Cels: kopierte bewährte + neue freigestellte Phasen (+ Overlays)
assets/props/         Kopien: scarf_lying.png, scarf_swing.png, ggf. blanket.png
tools/                gemini_gen.mjs (Kopie), cut_parts.py (Kopie), align/place-Skripte,
                      make_anim.py (Key-Tabellen oben), build_scene.py, qa_checks.py, Sheets/Encode
renders/frames/       PNG-Frames der Gesamtsequenz
renders/previews/     Zwischen-Renderings der Phasen-Clips (S1–S4, S5–S6, S7–S9)
out/                  schlafzimmer_aufstehen_1080p_24fps.mp4, .blend, sheet_Gesamt.jpg, posters
qa/                   Overlays gegen Lookdev 03 / Platte, Filmstreifen je Beat, QA-Bericht
README.md             Methode, Zeitleiste, Reproduktion, ehrliche Grenzen
```

### 7.2 Zeitleiste (Startwerte, 24 fps, ~11,4 s / ~274 Frames; Feinjustage am Bild)

| Seg | t (s) | Aktion | Technik |
|---|---|---|---|
| S1 | 0,0–1,4 | Schläft im Bett; Decke hebt/senkt sich (2 ruhige Atemzüge), Kopf nickt minimal | Cel `lie_sleep`; Ganz-Cel-Atmung (Scale ~1,015 um Auflagepunkt) |
| S2 | 1,4–2,4 | Aufwachen: Augen öffnen sich, Doppel-Blinzeln, kleines Recken/Nicker | C-Overlay Gesicht (`lie_awake`-Variante, pixelgenau) + Ganz-Cel-Squash |
| S3 | 2,4–3,0 | Antizipation: einatmen, leicht zurücklehnen, Decke hebt sich, Blick kurz nach vorn | Cel `lie_awake`, Ganz-Cel-Rotation/Squash |
| S4 | 3,0–4,6 | **Aufsitzen**: Schwung nach vorn; halb aufgerichtet → fast aufrecht → aufrecht mit Überschwinger + Nachfedern; Decke rutscht auf den Schoß (in den Cels gezeichnet) | Cels `sit_1` → `sit_2` → `sit_3` (neu gezeichnet, gleiche Kette wie `lie_sleep`) + Ganz-Cel-Stretch/Bogen |
| S5 | 4,6–5,8 | Halt aufrecht (Atmung, Blick auf die Füße, Vorfreude); dann **Dreh/Schwung zur Bettkante** rechts, Decke bleibt als Knäuel auf dem Bett liegen | `sit_3` → neues Cel `swing_edge`; statische Decken-Knäuel-Ebene `bed_blanket` liegt darunter |
| S6 | 5,8–6,8 | **Schal nehmen**: greift zum Bettpfosten, wirft den Schal um; Schal schwingt | `swing_edge` (ohne Schal) → `scarf_swing`-Overlay (2–3 Frames) → `edge_sit` (mit Schal, bewährt) |
| S7 | 6,8–7,6 | Sitzt auf der Bettkante, Füße baumeln kurz, lehnt sich vor (Antizipation), Fäustlinge stemmen sich ab | `edge_sit` → `edge_push` (bewährt) |
| S8 | 7,6–8,6 | **Abdruck + Landung**: Arme hoch, kleiner Bogen, Landung mit Squash, Settle | `edge_push` → `land` (bewährt) + Ganz-Cel-Bogen/Squash |
| S9 | 8,6–11,4 | **Rausgehen**: Watschelt in 3/4-Ansicht zur runden Treppentür (4er-Zyklus, ~10–12 fps), wird zur Tür hin kleiner (1,0 → 0,62), verschwindet hinter dem rechten Türpfosten (Tür-Maske), Halt | `walk_1..4` (bewährt), Pfad/Skalierung wie Pilot, `door_fg_mask` |

### 7.3 „Ein Bild" — Platte & Platzierung

- **Eine** Hintergrundplatte: Kopie von `pilot-aufstehen/assets/plate/plate_bedroom_1080p.png` (1920×1080,
  Lookdev-03-Aufbau: Bett links mit **gemaltem, glatt ausgebreitetem weiß-cremefarbenem Duvet** und einem
  Kissen, Rundfenster, runde Treppentür rechts, Spielzeug-Ecke; kein Pysio). Das gemalte Platten-Duvet ist
  **dieselbe Decke**, die Pysio in den In-Bett-Cels über sich hat — kein zweites Bettzeug.
- Die Platte ist in allen Frames außerhalb von Bett/Decke/Figur **pixelgleich**. Der Bettbereich (gemaltes
  Duvet + gezeichnete Cel-Decke + Figur) ist von der Pixelgleichheits-Prüfung ausgenommen, weil die
  gezeichnete Decke das gemalte Duvet überlagern darf.
- Alle Cels werden in **Platten-Pixelkoordinaten** platziert (Anker + Skalierung je Cel in einer Tabelle).
  Bewährte Platzierungen aus `pilot-aufstehen/assets/pysio/poses/_place.json` und dem Walk-Pfad aus
  `make_anim.py` werden für die kopierten Cels übernommen; neue Cels (`lie_sleep`, `sit_1..3`, `swing_edge`,
  `bed_blanket`) werden per Overlay gegen `lookdev/raw/03-bedroom-wide.jpg` und die Platte kalibriert
  (Kopf auf Kissen, Decke auf Matratze, Figur an der Bettkante) und visuell geprüft.
- Tür-Maske (`door_fg_mask.png`, Kopie) liegt als Vordergrund-Ebene über allem und schiebt sich beim
  Hinausgehen vor Pysio, sodass er hinter dem rechten Pfosten verschwindet (wie im Pilot).

### 7.4 Cels & Overlays

**Grundregel:** Jede Phase ist eine vollständige Zeichnung von Pysio (inkl. allem, was er in dieser Pose
berührt/trägt: Decke auf dem Schoß, Schal). Kein Rig, kein IK, keine Einzelglieder, keine Z-Ebenen-Sprünge.
Bewegung innerhalb einer Phase = Ganz-Cel-Transformationen (Position, Rotation, Scale um einen
Auflage-/Kontaktpunkt) + Sichtbarkeitswechsel zwischen Cels.

**Neue In-Bett-Kette — EINE Gemini-Chatkette** (frischer Chat mit Referenz `lookdev/raw/03-bedroom-wide.jpg`,
dann `--keep`; flaches Teal `#2BA6A6`; Prompts nach den bewährten Vorlagen `pilot-aufstehen/prompts/30..32`,
aber ohne Bett/Zimmer; ohne Nase, ohne Schal, ohne Karotte). Alle 7 Bilder entstehen in derselben Kette,
damit Figur **und Decke** (cremeweiß, wie Lookdev 03 / Platten-Duvet) über alle Phasen identisch sind:
1. `lie_sleep` — schläft, dicke cremeweiße Decke bis zum Kinn, Augen zu; Kopf so, dass er auf dem
   Plattenkissen aufliegen kann; die gezeichnete Decke darf das gemalte Platten-Duvet überdecken.
2. `lie_awake` — **Gesichtsvariante** von `lie_sleep` (nur Augen/Mund: Augen offen, sanftes Lächeln) für
   den C-Face-Overlay-Trick beim Aufwachen/Blinzeln; pixelgenaue Passung per Diff-Maske prüfen.
3. `sit_1` — halb aufgerichtet, Decke rutscht auf den Schoß (wie `situp_1`-Vorlage, aber gleiche Decke).
4. `sit_2` — fast aufrecht, Decke auf dem Schoß.
5. `sit_3` — aufrecht sitzend, Decke ordentlich auf dem Schoß, freundliches Lächeln.
6. `swing_edge` — Dreh/Schwung zur Bettkante (rechts), noch ohne Schal; die Decke ist nicht mehr bei ihm.
7. `bed_blanket` — nur das zurückbleibende Decken-Knäuel (ohne Pysio, ohne Bett) als statisches Cutout,
   gleiche Farbe/Falten wie die Cel-Decke aus 1–5; liegt später auf dem Bett über dem gemalten Duvet.

**Reihenfolge/Priorität bei knappem Gemini-Budget:** erst `lie_sleep` + `lie_awake`, dann `sit_1..3`,
dann `swing_edge`, zuletzt `bed_blanket`. Wenn Gemini das Tageslimit meldet oder die Kette zweimal
scheitert: **harter Stopp**, dem Nutzer berichten und nach dem Limit-Reset weitermachen — kein Bau mit
verworfener Technik (Rig/Shape-Keys) als Ersatz. Einziger zulässiger Zwischen-Rückfall für Vorschau-Clips
wären die alten `situp_*`-Cels (wärmerer Beige-Ton, im README als Kompromiss vermerkt), die aber vor
Gate 3 durch die neuen `sit_*` ersetzt werden.

**Bewährte Cels (Kopien aus `pilot-aufstehen/assets/pysio/`):** `poses/edge_sit`, `poses/edge_push`,
`poses/land`, `walk/walk_1..4` (mit Schal); die alten `poses/situp_1..3` liegen nur als Rückfall bereit.
Sie wurden im Pilot visuell abgenommen; ihre Platzierungen in der Platte sind bekannt.

**Overlays (C-Trick, nur wo nötig):**
- Gesichtstausch/Blinzeln in der Liegephase (`lie_awake`-Diff-Maske, wie Prototyp C: Maske weich, keine
  Rechteckkanten). Weitere Blink-Varianten nur, wenn sie in einer Haltephase deutlich Leben bringen und
  das Gemini-Budget es hergibt.
- `scarf_swing.png` als kurzes Schwing-Overlay (2–3 Frames) beim Schal-Umwerfen (wie Pilot).
- Kein Bommel-Wackeln, solange es nicht an einer konkreten Stelle nötig ist (Kosten/Nutzen).

**Decke (Lehre aus dem Pilot — Ein-Duvet-Regel):** Es gibt genau **eine** Decke: das gemalt glatt
ausgebreitete cremeweiße Duvet der Platte ist dieselbe Decke, die in den neuen In-Bett-Cels (`lie_*`,
`sit_*`, alle aus einer Chatkette) mitgezeichnet ist (bis zum Kinn → auf den Schoß rutschend). Die
gezeichneten Cel-Decken dürfen das gemalte Platten-Duvet überdecken. Sobald Pysio zur Kante schwingt
(`swing_edge`, `edge_sit`, `edge_push`, `land`, `walk_*`), liegt `bed_blanket` (gezeichnetes Knäuel,
gleiche Kette, gleiche Farbe) statisch als zurückgelassene Decke auf dem Bett — von da an unverändert bis
zum Schluss; das glatte Platten-Duvet bleibt drumherum sichtbar (gleiche Decke, nur glatt gestrichen).
Nie Formschlüssel, nie Morph, kein Farbwechsel, nie zwei verschiedene Decken. Der Wechsel passiert nur
einmal, motiviert durch die Bewegung „Decke rutscht vom Schoß aufs Bett", und wird per Filmstreifen geprüft.

**Schal:** Im Bett keiner (Lookdev 03). `scarf_lying.png` liegt statisch am Bettpfosten (wie Pilot). Beim
Aufstehen (S6) wird er genommen: `scarf_swing`-Overlay und danach Cels mit Schal. Kein Schal-Zaubern
mitten in einer Haltephase.

### 7.5 Blender-Bühne & Bewegung (deterministisch)

- Welt = 1080p-Pixel, orthografische Kamera 1920×1080, feste Kamera, EEVEE Next, Emission-Shader,
  View Transform „Standard", 1 Einheit = 1 px (bewährte Technik aus Prototyp A / Pilot).
- Ebenen (z): Platte 0 < `bed_blanket` 10 < Cels 30 < Overlays 40 < Tür-Maske 60. Feste Reihenfolge,
  nur Sichtbarkeits-Keys (CONSTANT) für Cel-Wechsel; alle Transform-Keys pro Frame gebacken (LINEAR).
- Key-Tabellen (lesbar oben in `tools/make_anim.py`): je Beat Cel-Folge, Root-Position (Bogen), Rotation,
  Scale (Squash & Stretch), Auflagepunkt; dazu Atmung in Holds. Antizipation vor jedem großen Wechsel
  (kurz gegenläufig stauchen/lehnen), knackige Bögen, Überschwinger + 2–3 Nachschwinger, Landung mit
  Squash. Holds nie tot (Atmung, leichtes Wiegen, ggf. Blinzeln).
- Kein Schatten-Zusatz nötig: die Platte hat gemalte Schatten; Pysio-Cels stehen wie im Pilot direkt
  auf der Platte (im Pilot als stimmig abgenommen). Falls eine Phase ohne Kontakt „schwebt", wird das
  über die Platzierung/Auflagepunkt gelöst, nicht über eine neue Schatten-Ebene.

### 7.6 Prüfungen & Freigabe-Gates

- **Gate 1 — Bauteile & Platzierung:** neue Rohbilder + Cutouts geprüft (Knopfzahl, Mund, Schal-Regel,
  kein Text, keine Nase, keine Extra-Glieder, nichts abgeschnitten); Overlay-Bilder gegen Lookdev 03 und
  Platte (Sitzen auf Kissen/Matratze, Kante, Decken-Knäuel, Tür); Kontaktbogen aller Cels. Erst nach OK
  weiter.
- **Gate 2 — Bewegung in drei kleinen Clips (Nutzer-Freigabe je Clip):**
  - Clip A: S1–S4 (Schlafen → Aufwachen → Aufsitzen, im Bett),
  - Clip B: S5–S6 (Kante + Schal),
  - Clip C: S7–S9 (Abdrücken → Landung → Rausgehen).
  Je Clip: kurzes MP4 + Filmstreifen (jeder 2.–4. Frame in den Übergängen) + Kontaktbogen.
- **Gate 3 — Gesamtsequenz:** MP4 1920×1080, 24 fps, H.264 (+ Boil optional nicht nötig), `.blend`,
  README, Gesamt-Filmstreifen.
- **Automatische QA:** alle Frames 1920×1080; Bereich außerhalb von Bett/Decke/Figur pixelgleich zur
  Platte (der Bettbereich ist als Ausnahme definiert, weil die gezeichnete Decke das gemalte Duvet
  überdeckt); keine leeren/doppelten Frames; Cel-Wechsel nur innerhalb der geplanten Frames; am Ende ist
  Pysio vollständig hinter dem Türpfosten (rechte Bildhälfte pixelgleich).

### 7.7 Risiken & Ausweichwege

| Risiko | Ausweichweg |
|---|---|
| Gezeichnetes Cel-Duvet und gemaltes Platten-Duvet wirken wie zwei Decken | Prompt auf genau die Platten-/Lookdev-03-Farbe und Faltenstil (cremeweiß, weich) schärfen; Overlay gegen Platte und 03 prüfen; notfalls das gemalte Duvet im Bettbereich mit einem gezeichneten Decken-Cel abdecken (Bettbereich ist von der Pixelgleichheits-QA ausgenommen) |
| Neue In-Bett-Kette passt nicht durchgehend (Decke/Proportion) | Alle 7 In-Bett-Bilder entstehen in EINER Chatkette; ein misslungenes Bild wird nur in dieser Kette (`--keep`) nachgebessert, nicht in neuem Chat |
| `swing_edge`-Übergang wirkt als harter Bildwechsel | Übergang mit Ganz-Cel-Bogen/Stretch + kurzem Schal-Schwung kaschieren; notfalls Zwischenphase (1 Bild) nachgenerieren; notfalls `edge_sit` direkt nach `situp_3` mit Schwung, wenn es sauber liest |
| Decke wirkt beim Wechsel „reingemogelt" | `bed_blanket` im selben Chat wie die In-Bett-Cels; Position/Farbe per Overlay abgleichen; Wechsel nur einmal, von Bewegung getragen |
| Schal-Übergang (ohne → mit Schal) poppt | `scarf_swing`-Overlay in der Bewegung, Wechsel auf einem Schwung-Frame; notfalls 1 Zwischen-Cel „Schal im Schwung" nachgenerieren |
| Gemini-Tageslimit blockt die neue Kette | Harter Stopp, Nutzer informieren, nach Limit-Reset weitermachen; Prioritätsreihenfolge der 7 Bilder (s. 7.4); kein Bau mit verworfener Technik (Rig/Shape-Keys) |
| Watscheln wirkt steif (4 Cels) | Bewährte Pilot-Einstellung übernehmen (10–12 fps, Perspektiv-Skalierung); optional Tempo/Timing feinjustieren; kein Neubau im ersten Durchgang |
| Landung → Watscheln (Frontansicht → 3/4) wirkt als Schnitt | Kurzer Settle-Hold auf `land`, dann Watsch-Cel mit kleinem Hüpfer starten; wie im Pilot (dort als stimmig abgenommen) |

## 8. Entscheidungen von Claude (bitte beim Lesen mitprüfen)

1. **Neuer Ordner** `work/art/schlafzimmer-aufstehen/`; Pilot- und Prototyp-Ordner bleiben unangetastet
   (Kopien der bewährten Assets).
2. **Scope:** nur Schlafen → Aufwachen → Aufstehen → Rausgehen. Nase-suchen/Tasten/Sprechen und das große
   Gähnen mit V-Stretch sind bewusst nicht Teil dieser Sequenz (können später als eigene Cels ergänzt werden).
3. **Platte:** die bewährte Pilot-Platte wird übernommen (keine neue Platte).
4. **Bewährte Cels** (`edge_sit`, `edge_push`, `land`, `walk_1..4`) werden wiederverwendet; die gesamte
   In-Bett-Kette (`lie_sleep`, `lie_awake`, `sit_1`, `sit_2`, `sit_3`, `swing_edge`, `bed_blanket`) wird in
   EINER neuen Gemini-Chatkette gezeichnet (7 Bilder), damit Figur und Decke durchgehend identisch sind.
   Alte `situp_1..3` nur als Zwischen-Rückfall.
5. **Schal-Regel:** kein Schal im Bett; Schal liegt am Bettpfosten und wird beim Aufstehen genommen (wie
   Pilot-Design, Lookdev 03 / 01-portrait-b).
6. **Ein-Duvet-Regel:** Das gemalte Platten-Duvet und die gezeichnete Cel-Decke sind dieselbe Decke
   (cremeweiß); Cel-Decken dürfen das Platten-Duvet überdecken; zurückgelassenes Knäuel als statisches
   Cutout `bed_blanket`; keine Shape-Keys, kein Morph. Der Bettbereich ist von der Pixelgleichheits-QA
   ausgenommen.
7. **C-Overlays nur selektiv:** Gesichtstausch beim Aufwachen (Pflicht), Schal-Schwung (Pflicht);
   alles andere optional nach Nutzen.
8. **Gemini-Limit = harter Stopp:** kein Weiterbau mit verworfener Technik; nach Reset weitermachen.
9. **Drei Freigabe-Gates:** Bauteile/Platzierung, drei Phasen-Clips, Gesamtsequenz.

## 9. Offen für den Bau

Prompt-Formulierungen der neuen In-Bett-Phasen, exakte Anker/Skalierungen der neuen Cels, Fein-Timing der
Beats, exakte Key-Werte für Antizipation/Überschwinger, Art und Umfang der Gesichts-Overlays, exakte
Prompt-/Positionierungswahl für `bed_blanket`, konkrete QA-Schwellen, Name der Ausgabedateien.

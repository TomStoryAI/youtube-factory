# Episode 001 — Kritisches Review vor der ElevenLabs-Produktion

> **Überholt seit 2026-12-22:** Die Bilder entstehen jetzt komplett in Blender
> (`docs/wiki/blender-animation.md`). Dieses Review betrifft nur noch den alten Videoweg;
> `lookdev/_pysio.txt` und die Sprite-Kit-Anleitung sind archiviert.

**Stand:** 2026-12-18 · **Geprüfter Stand:** V4 (Commit `227e709`, Dokument-Fixes `a3f823a`)  
**Scope:** Storyboard, Skript, Sprechtexte, Bibeln, Referenzbilder, HTML, ElevenLabs-Machbarkeit  
**Ausgaben:** **0 €** · **keine ElevenLabs-Generierungen oder -Toolaufrufe** · nur lesende Prüfung und Dokument-Korrekturen

---

## 1. Kurzfazit

## **NO-GO für die Produktionsfreigabe** (noch keine bezahlte Generierung)

Die Geschichte in V4 ist in sich stimmig; alle Zimmerwechsel sind motiviert, die PL/DE-Texte sind
wortgetreu synchron, und die 12 Beats summieren sich exakt auf 3:53. Für den Start der bezahlten
Produktion fehlen aber noch:

1. vier Regie-/Handphysik-Widersprüche (Beat 05, 08D, 10C→10D),
2. ein verbindlicher Umgang mit den Look-Lock-Abweichungen der Lookdev-Bilder,
3. die Küche als komplett neuer Raum ohne Referenzbild,
4. Stimmen-Casting, Lip-Sync-Entscheidung PL/DE, Startframes, 1080p-Test und Budgetrahmen.

Die Freigabe kann nach Klärung der offenen Entscheidungen (Abschnitt 8) und einem kurzen
Storyboard-Update auf V5 erteilt werden. **Bis dahin: keine Credits ausgeben.**

---

## 2. Prüfergebnis

### 2.1 Story & Logik

**Bestätigt:**
- Beat 04 Idee Spielzimmer → Beat 05 Treppe hinauf (ohne Bett/Karotte im Bild) → Beat 06
  Feuerwehrauto, Dino darunter, keine Sirene → Beat 07 Bad-Erinnerung → Beat 08 Gummiente +
  Kühlschrank-Idee → Beat 09 Kühlschrank + „Wo habe ich noch nicht gesucht? In meinem Bett!“ →
  Beat 10 Kissen-Fund → Beat 11 Nase drauf / Tschüss → Beat 12 Rauszoom.
- Pysio geht nie nach draußen; Baum nur Beat 01 (Reinzoom) und Beat 12 (Rauszoom); kein Hof, kein
  Außen-Feuerwehrauto.
- Der Kinder-Trick (Karottenspitze in Beat 02, unsichtbar in Beat 03–09, Fund in Beat 10 unter
  demselben Kissen) funktioniert.

**Probleme / Lücken:**
- **Beat 05A (blocking):** Pysio hüpft vom Bett, aber die Kamera steht „vom Türbereich aus auf
  Pysio gerichtet“ und „Bett/Kissen bleiben außerhalb des Bildes“. Vom Türbereich aus ist das Bett
  hinter Pysio im Bild; soll das Bett außerhalb des Bildes bleiben, muss die Kamera auf der
  Bettseite stehen und zur Tür blicken – dann ist der Absprung nur seitlich/aus dem Off sichtbar.
- **Beat 10C→10D (blocking):** 10C endet mit dem Kissen über dem Kopf in beiden Fäustlingen. In
  10D drückt Pysio plötzlich die Karotte an die Wange, in 11A hält er sie in beiden Fäustlingen.
  Das Ablegen des Kissens und das Aufheben der Karotte mit sichtbarem Fäustling-Griff fehlen.
- **Beat 08D (blocking):** Er hebt den Läufer mit beiden Fäustlingen, dann „zuckt er mit den
  Schultern (Fäustlinge nach außen) und legt den Läufer sanft wieder ab“. Mit geöffneten
  Fäustlingen kann er den Läufer nicht gleichzeitig halten. Reihenfolge festlegen.
- **Beat 07 Gedankenblasen:** Der gestrige Pysio wird ohne Karottennase gezeigt, obwohl er die Nase
  erst nachts unter dem Kissen verloren hat. Als stilisierte Erinnerung vertretbar – bewusst
  entscheiden.
- **07D→08A:** Der Treppenweg hinunter ins Bad wird übersprungen (Schnitt von der Treppentür zur
  Badezimmertür). Als Schnitt okay, aber bewusst so lassen.
- **10A:** „climbs the last stairs up from the ground floor“ klingt, als sei der Aufstieg vorher
  gezeigt worden; tatsächlich kommt er aus der Küche im EG. Kleine Formulierung.
- **10C:** Die Karotte liegt „genau dort, wo in Beat 02 die Spitze unter dem Kissen hervorschien“;
  Referenzbild 03 zeigt die Karotte aber fast vollständig neben dem Kissen. Finaler Startframe
  muss das angleichen.
- **11C „empty pillow“:** Das Kissen ist nicht leer, sondern das Kissen, unter dem die Karotte lag.
  Kleine Formulierung.
- **Geräusche:** „Kwa!“ / „Quak!“ (Ente, 2:28.0) und „BOOP!“ stehen nur als SFX in der Regie,
  nicht in `spoken.*.md`. Für Untertitel entscheiden, ob Lautmalerei mitläuft.

### 2.2 Haus-Kontinuität

**Drei Etagen bestätigt:** EG Diele + Bad (West) + Küche (Ost) · 1. OG Schlafzimmer · Dachgeschoss
Spielzimmer · Wendeltreppe Ost/Nordost. Kein Keller, kein Hof.

**In der Doku korrigiert:**
- Außenansicht: `02-tree-exterior-b.jpg` zeigt **drei** warme Rundfenster (ganz links = Bad/West,
  links neben der Tür = Diele/SW, rechts neben der Tür = Diele/SO); Küchenfenster liegt auf der
  Ostseite und ist von vorn nicht sichtbar. Vorher stand „links und rechts je ein Fenster“.
- Spielzimmer-Tür: konsistent **Ost/Nordost** (Plan und Treppenhaus) statt Ost/Südost.
- Beat-Nummern in der Baumhaus-Bibel (Beat 12 statt Beat 11 beim Rauszoom; Beat 09→10 beim
  Rückweg ins Schlafzimmer; Bad→Küche bleibt im EG).
- Küchenboden-Tippfehler „Holzfliesen?“ entfernt.
- Offener Widerspruch Zeichenecke dokumentiert: Grundriss zeigt sie im Südosten/Osten, Kapitel 2
  sagt „Nische Ost“, Tabelle sagt West/Nordwest mit Nordwest-Fenster. Für Episode 1 nicht
  relevant, vor späterer Folge klären.

**Weiter offen / visuell:**
- **Küche (Beat 09) hat kein Referenzbild.** Startframes 09A–09D (inkl. Kühlschrank-Innenraum
  mit Milch, Butter, Käse, Marmelade, Beeren, keine Karotten) müssen neu gestaltet und freigegeben
  werden.
- **Badezimmer-Referenz 07** zeigt eine zweite gelbe Ente im Regal – nimmt dem Gag „Ente unter dem
  Läufer“ etwas Kraft. Entscheiden, ob sie im finalen Startframe entfernt wird.
- **Referenz 10-stairs-peek** zeigt Bett und Karotte im Hintergrund; für Beat 05 ungeeignet.
- **Referenzen 03/06/12** zeigen noch das alte rote Auto; 06 zeigt den Dino davor statt darunter;
  11 zeigt einen großen Feuerwehrwagen statt eines Spielzeugautos (Maßstab im Startframe
  ausdrücklich als Spielzeug definieren; Design: Leiter, Schlauch, blaue Leuchten, gelbe Glocke,
  vier Räder).
- **Referenz 09** zeigt **zwei Kissen** auf dem Bett; der finale Frame darf nur eines haben.

### 2.3 Pysio-Look-Lock

**In den Texten nach Korrektur konsistent:**
- 4 Kohleknöpfe (2 auf mittlerem, 2 auf unterem Schneeball), 6-Punkt-Kohlemund,
  Mütze/Schal/Fäustlinge, drei Schneebälle.
- Karottennase: Beat 02–10 ohne Nase, Beat 10 findet die Karotte (Nase bleibt ab), Beat 11 Nase
  wieder aufgesetzt.
- Decken-Regel (Beat 03): rechter Fäustling greift sichtbar die obere Deckenkante, zieht sie zur
  Seite, linke Hand bleibt sichtbar auf der Matratze.
- Griffe an Feuerwehrauto (beide Fäustlinge), Badematte (beide), Kissen (beide Ecken),
  Kühlschrankgriff (rechter Fäustling) sind beschrieben.

**Abweichungen in den Lookdev-Bildern (dokumentiert in `content/bible/pysio.md`):**

| Referenz | Abweichung |
|---|---|
| `06-under-autko.jpg` | nur 2 Kohleknöpfe sichtbar; altes Bobbycar; Dino davor statt darunter |
| `07-bathroom.jpg` | 3 Kohleknöpfe sichtbar; zweite gelbe Ente im Regal |
| `12-thinking-bubbles.jpg` | 3 Kohleknöpfe sichtbar; altes rotes Auto im Hintergrund |
| `09-pillow-reveal.jpg` | zwei Kissen auf dem Bett (4 Knöpfe korrekt, Nase ab korrekt) |
| `03-bedroom-wide.jpg` | altes rotes Auto; Karotte fast vollständig neben dem Kissen |
| `01-portrait-b.jpg` | 4 Knöpfe korrekt; Lächeln zeigt 7 Kohleflecken (6 klare Punkte + einer mit linkem Mundwinkelstrich verschmolzen) statt 6 |
| `04`, `06`, `07` | bei offenem Mund fehlen die äußeren Kohlepunkte |
| `10-stairs-peek.jpg` | 4 Knöpfe, Nase ab, aber Bett + Karotte im Hintergrund |

**Konsequenz:** Die 12 Lookdev-Bilder sind Konzept-/Stilreferenzen, keine konsistenten
Charakter-Sheets. Kein Lookdev-Bild darf ungeprüft als finaler Startframe dienen.
`work/art/lookdev/_pysio.txt` wurde von „drei Kohleknöpfe“ auf vier Knöpfe + 6-Punkt-Mund
korrigiert.

### 2.4 Skript & Timing

- **Wortgetreu:** `storyboard.html` (Skripttabelle + Beat-Boxen), `spoken.pl.md`, `spoken.de.md`,
  `spoken.en.md` und `script.md` stimmen exakt überein (23 Einträge pro Sprache, 0 Textdifferenzen).
- **Gesamt:** 12 Beats, Summe **233 s = 3:53**. Keine Überlappung zwischen Erzähler und Pysio; alle
  Zeitfenster liegen innerhalb ihrer Beats.

**Korrigierte Zeitfehler:**
- Beat 10B: DE-Zeitende war im Storyboard zweimal fälschlich `3:15.2` statt `3:12.2` (Aktion +
  Sprech-Box); Handlungsfenster `3:07–3:13.0`.
- Beat-07-Trennzeile in der Skripttabelle: `1:50–2:13` → `1:50–2:15`.

**Stolperstellen für „ruhig und langsam“ (Planungswerte, nach echter Stimme zu justieren):**

| Beat | Stelle | Dauer | Problem |
|---|---|---|---|
| 04 | Pysio „Może jest na górze? W moim pokoju zabaw!“ / „Vielleicht ist sie oben? In meinem Spielzimmer!“ | 2,8 s | 7–8 Wörter mit Fragepause – sportlich |
| 05 | Erzähler PL/DE | 4,4–5,0 s | langer Satz, eher zügig |
| 06 | Pysio → Erzähler | 0,2–0,3 s Abstand | Pysio soll gleichzeitig das Feuerwehrauto noch sanft absetzen (bis 1:46,5) |
| 07 | Pysio DE, danach Ausgang | 5,4 s, Ausgang 1,4 s | DE-Zeile endet 2:12,6, Ausgang beginnt genau 2:12,6 |
| 08 | „Moment... Karotten sind normalerweise im Kühlschrank!“ DE | 3,4 s | langes Wort + Pause – knapp |
| 09 | „W lodówce? Też nie ma!“ / Ausgang | 1,8 s / 1,2 s | knapp; Ausgang sehr kurz |
| 10 | Pysio „Musi tu być... Przecież musi tu być! Gdzie jest moja marchewka?“ PL/DE | 4,0 / 4,4 s | 11–13 Wörter mit zwei Pausen – zu schnell für Kleinkindtempo |
| 10 | Erzähler DE | 6,2 s | 17 Wörter – knapp |
| 10 | Kissen-Griff vs. DE-Zeile | 3:12,0 vs. 3:12,2 | 0,2 s Überlappung von Aktion und Sprechende |

**Wichtiger TTS-Punkt:** In `spoken.*.md` sind Beat 06 („Marchewko, gdzie jesteś? ... Pod wozem
strażackim? Nie ma!“) und Beat 08 („Marchewko, gdzie jesteś? ... Pod dywanikiem? Kaczuszka!“)
jeweils **eine Zeile mit zwei weit auseinanderliegenden Zeitfenstern** (ca. 9 s Abstand). Für
ElevenLabs und Untertitel müssen das **zwei getrennte Äußerungen** werden (Texte unverändert, nur
aufgeteilt); aus 23 Zeilen werden so 25 Sprechsegmente pro Sprache.

**Sprachliche Bewertung:**
- **Polnisch:** sehr natürlich für Kleinkinder („Ciii…“, „zrobiłem siusiu“, „Kaczuszka!“,
  „Musi tu być… Przecież musi tu być!“, „Pa, pa!“). Keine Fehler gefunden.
- **Deutsch:** verständlich; Diskussionspunkte:
  - „Unter dem Teppich?“ vs. Badematte/Läufer (Bild/Regie sagt Badematten-Läufer; „Teppich“ ist
    einfacher, aber inkonsistent).
  - „Wo sucht Pysio noch?“ klingt leicht übersetzt; natürlicher: „Wo sucht Pysio als Nächstes?“
    oder „Wo könnte sie noch sein?“.
  - „normalerweise“ ist für eine kleine Figur lang, aber okay.
- **Englisch:** nur Konsistenz geprüft – wortgleich zwischen `script.md` und `spoken.en.md`.

### 2.5 ElevenLabs-Machbarkeit

**Mit dem aktuellen Stand kann noch kein gutes Video erzeugt werden.** Es fehlt vor der ersten
bezahlten Generierung:

- **Stimmen-Casting:** alle 6 Rollen (Narrator/Pysio × PL/DE, EN optional) sind „to cast“.
  Modell-ID `eleven_v4` in `content/voice.md` vor dem Casting gegen die aktuelle
  ElevenLabs-Modellliste prüfen (wirkt wie ein Platzhalter).
- **Lip-Sync-Entscheidung PL vs. DE:** Gleiche Videoclips für beide Sprachen = nur generische
  Mundbewegung, kein wortgenauer Lip-Sync. Echter Lip-Sync pro Sprache = getrennte Generierung
  (doppelte Videokosten) oder Post-Lip-Sync/2D-Mund-Overlays.
- **Startframes:** 12 Lookdev-Bilder, aber **0 freigegebene finale Startframes**. Das Storyboard
  hat **41 Shots** (4–9 s). Jeder braucht einen geprüften Startframe, besonders: Küche (Beat 09,
  4 Shots, kein Referenzbild), Spielzimmer (Feuerwehrauto statt Auto, Dino darunter), Beat 05
  (Treppenblick ohne Bett/Karotte), Beat 10 (ein Kissen, Karotte unter dem Kissen), Beat 03
  (Decke/Hand).
- **Gedankenblasen:** Beat 04 (Spielzimmer), Beat 07 (Saft + Töpfchen), Beat 08E (Kühlschrank),
  Beat 09D (Bett), Beat 07D (Badezimmer-Erinnerung). Empfehlung: als separate Still-Inserts
  (in Blender, ohne Text) produzieren und in der Nachbearbeitung einblenden statt sie in
  Seedance zu prompten.
- **Seedance-Drift:** Startframe-only ist stabiler als zwei Referenzen (Kling-Prototyp driftete).
  Trotzdem muss jeder Clip geprüft werden auf: 4 Knöpfe, 6 Mundpunkte, Nase, kein Auto, keine
  Karotte in 03–09, Decke/Hand, Kissenzahl. QA-Checkliste pro Shot nötig.
- **Auflösung:** Bisheriger Seedance-Prototyp: 1280×720, 24 fps. Ziel ist 1920×1080. Vor dem Batch
  muss ein bezahlter 1080p-Testclip Auflösung, Schärfe und Look bestätigen.
- **Kosten (Schätzung aus Repo-Zahlen, keine Live-Abfrage):**
  - 41 Shots = 233 s. Seedance 2.5 laut Pipeline: 5 s 720p Listenpreis ≈ 2,80 $, geladen ≈ 1,40 $;
    1080p Listenpreis ≈ 6,27 $.
  - Ein Durchlauf 720p: ca. 233/5 × 1,40 ≈ **65 $**.
  - Ein Durchlauf 1080p: ca. 233/5 × 6,27 ≈ **292 $** (bei ähnlichem Rabatt wie im Prototyp ca.
    **146 $**).
  - Mit 2–3 Takes pro Shot und Ausschuss realistisch **150–900 $** Videokosten, dazu
    Startframe-Bildgenerierung, Stimmen, ggf. Musik/SFX. Separater Lip-Sync pro Sprache erhöht die
    Videokosten deutlich.
  - Aktuellen Kontostand/Preise vor Freigabe prüfen und Budget-Limit setzen.
- **Untertitel-Workflow:** Regeln im Storyboard (UTF-8, 1–2 Zeilen, ~32 Zeichen/Zeile, 1,2–6 s,
  nicht überlappend, weiche Spuren). Fehlt noch: Erzeugung aus finalen Wort-Timings (SRT/VTT),
  Aufteilung langer Zeilen, Umgang mit „Kwa!/Quak!“, Prüfung polnischer Diakritika und deutscher
  Umlaute/ß, finale Synchronität nach Timing-Anpassung.
- **Musik/SFX:** viele konkrete Sounds beschrieben (Pizzicato, Harfe, „Tup“, „Fwip“, „Thump“,
  „Ding“). Noch kein Plan, was mit ElevenLabs Music/SFX erzeugt und was lizenziert/eigenproduziert
  wird.

### 2.6 Technische Prüfung

- `storyboard.html` rendert in Edge headless sauber; vollständig lesbar; keine externen
  Abhängigkeiten, keine Skriptfehler.
- Alle `img`-, `video`- und `poster`-Pfade existieren; alle Ankerziele existieren; HTML-Tags
  ausbalanciert.
- 4 SVG-Diagramme rendern. Kleine Layout-Schwächen: Im 1.-OG-Plan überlappt das Label
  „Bett (West) · Kissen“ mit der Spielzeug-Ecke; im DG-Plan liegt die Zeichenecke im Südosten
  (Text sagt West/Nordwest – dokumentiert). Kein technischer Blocker.
- Seite ist mit Original-JPEGs schwer (~45 MB PDF-Export), lokal unproblematisch.

---

## 3. Blocking Issues vor Freigabe

1. **Beat 05 Kamera-/Bildlogik** klären (Bett nicht im Bild + Absprung vom Bett + Kamera am
   Türbereich widersprechen sich).
2. **Beat 10 C→D Handkontinuität**: Kissen sanft absetzen, Karotte mit sichtbarem Fäustling-Griff
   aufheben; nur ein Kissen; DE-Timing final gegen Stimme prüfen.
3. **Beat 08D Handphysik**: Schulterzucken vs. Läufer halten/ablegen.
4. **Look-Lock gegen Referenzen durchsetzen**: verbindlich 4 Knöpfe, 6-Punkt-Mund, ein Kissen,
   kein Auto im Schlafzimmer, Spielzeug-Feuerwehrauto, keine zweite Ente; Startframe-QA-Regel.
5. **Küche visuell gestalten und freigeben** (neues Lookdev/Startframe) + Entscheidung zu
   Gedankenblasen (im Clip oder Post-Insert).
6. **Stimmen-Casting, Modell-ID und Lip-Sync-Strategie PL/DE** entscheiden, bevor Videoclips
   generiert werden.
7. **Startframes + Pilotclips**: 41 Startframes freigeben, 1080p-Test, Budget-Limit und
   Kostenfreigabe; vorher keine bezahlte Generierung.
8. **Timing nach echten Stimmen locken** (Beat 04, 05, 06-Übergabe, 07/09-Ausgänge, 08, 10);
   Gesamtlänge kann sich um ± wenige Sekunden verschieben.

---

## 4. Direkt erledigte Dokument-Fixes (Commit `a3f823a`)

- `storyboard.html`: Beat-10B-Zeitfehler `3:15.2` → `3:12.2`; Beat-07-Trennzeile
  `1:50–2:13` → `1:50–2:15`; „Szene 9“ → „Beat 10“; Außenansicht drei Rundfenster;
  Dielenfenster SW + SO; Spielzimmer-Tür Ost/Nordost; Callout mit Referenzabweichungen.
- `content/bible/tree-house.md`: drei Außenfenster, Dielenfenster, Küchenboden-Tippfehler,
  Spielzimmer-Tür, Treppenwege Beat 07→08 / 08→09 / 09→10, Beat 11→12 beim Rauszoom,
  offener Punkt Zeichenecke.
- `content/bible/pysio.md`: Nasen-Regel korrigiert (Beat 02–10 ohne Nase, Beat 11 mit Nase),
  doppelte Referenzzeile entfernt, Referenzabweichungen dokumentiert.
- `content/bible/look.md`: veraltete Remotion-/Code-Puppet-/2560×1440-Methode durch die
  ElevenLabs-/Seedance-Startframe-Pipeline ersetzt; drei Außenfenster.
- `work/art/lookdev/_pysio.txt`: „drei Kohleknöpfe“ → vier Kohleknöpfe (2+2), 6-Punkt-Mund.
- `spoken.*.md`: Kopfzeilen auf V4 aktualisiert.
- `README.md`: Storyboard-Version V2 → V4; `content/voice.md`: toten „design doc“-Verweis ersetzt.

---

## 5. Nächste Schritte nach Freigabe bis zum fertigen PL- und DE-Video

1. **Entscheidungen treffen und Storyboard V5 einfrieren** (Beat 05, Beat 10, Beat 08D,
   Look-Lock/Blasen, DE-Formulierungen, Aufteilung der beiden kombinierten Sprechzeilen in
   25 Einzeläußerungen).
2. **Stimmen (bezahlter Schritt, nur mit OK):** 6 Stimmen casten (PL/DE; EN reservieren),
   Modell-ID prüfen, 23 Zeilen bzw. 25 Äußerungen pro Sprache generieren, Wort-Timings sichern,
   Timings fixieren, Untertitel-Entwürfe ableiten.
3. **Visuelle Produktion vorbereiten:** Pysio-Master (4 Knöpfe, 6-Punkt-Mund, Mundformen) und
   Raumvorlagen festlegen; Küche als neues Lookdev entwerfen und freigeben; 41 Startframes bauen,
   gegen Checkliste prüfen und gesammelt freigeben; Gedankenblasen als separate Inserts
   vorbereiten.
4. **Bezahlter Pilot (explizite Freigabe):** 2–3 Testclips bei 1920×1080 — Beat 03A (Decke mit
   der Hand), Beat 06C/D (Feuerwehrauto + Dino + Handgriff), Beat 09B (Kühlschrank + Griff).
   Prüfen: Auflösung, Drift, Hände, Knöpfe, Mund, keine Karotte. Prompt-Vorlage und
   Negative-Liste daraus ableiten.
5. **Batch-Generierung:** restliche Clips in kleinen Chargen mit vorheriger Kostenfreigabe; jeder
   Clip wird gesichtet, Ausschuss neu generiert. PL/DE nutzen dieselben Clips, sofern kein
   sprachspezifischer Lip-Sync beschlossen wurde.
6. **Postproduktion:** Schnitt auf finale Stimmtimings, ruhige Musik/SFX (keine Sirene, nichts
   Lautes), handgeletterter Titel, Ausblendungen; Untertitel PL/DE als weiche Spuren (UTF-8,
   1–2 Zeilen, ≤ ~32 Zeichen, 1,2–6 s, nicht überlappend; getrennte Cues für Beat 06/08;
   Entscheidung zu „Kwa!/Quak!“).
7. **QA & Export:** Synchronität, keine Karotte in 03–09, Pysio-Look pro Clip, Lautstärke,
   kinderfreundliche Farben, keine Schwarz-/Weißbilder, Abspann. Export: PL 1920×1080 +
   PL-Untertitel, DE 1920×1080 + DE-Untertitel; abschließende Sichtprüfung.

---

## 6. Offene Entscheidungen

1. **Beat 05:** Kamera auf der Bettseite nach Osten zur Tür (Absprung sichtbar, Kissen außerhalb
   des Bildes) – oder Absprung weglassen und 05A mit Pysio neben dem Bett beginnen?
2. **Beat 10 / 08D:** Handlungsreihenfolge freigeben (Kissen ablegen → Karotte greifen; Läufer:
   erst Schulterzucken mit Griff oder erst ablegen?).
3. **Look-Lock:** 4 Knöpfe und 6-Punkt-Mund verbindlich bestätigen (Master 01 zeigt 7 Flecken)
   und festlegen, dass finale Startframes nicht 1:1 aus Lookdev-Bildern übernommen werden.
4. **Gedankenblasen:** separat in Post (empfohlen) oder im Clip generieren? Darf der gestrige
   Pysio in der Erinnerung ohne Nase sein?
5. **Deutsche Formulierungen:** „Unter dem Teppich?“ vs. „Unter der Badematte?“; „Wo sucht Pysio
   noch?“ vs. „Wo sucht Pysio als Nächstes?“; ggf. „normalerweise“ kürzen.
6. **Lip-Sync-Strategie:** gleiche Clips für PL und DE mit generischer Mundbewegung (günstig)
   oder sprachspezifischer Lip-Sync/Post (teurer)?
7. **Produktionsroute:** Seedance-Startframe-Pipeline wie geplant – oder Hybrid/Test mit
   Nano-Banana-Keyframes/Sprites + eigener 2D-Animation? (Siehe
   `docs/wiki/instruction-pysio-1080p-sprite-kit.md`.)
8. **Küchen-Design:** neues Lookdev nach Plan freigeben; zweite Ente im Bad entfernen?
9. **Budget:** Obergrenze und Anzahl erlaubter Takes; Freigabe für Stimmen, Startframes und
   Pilotclips getrennt.
10. **Untertitel-Details:** SRT/VTT, Stil, ob „Kwa!/Quak!“ und „BOOP!“ mit untertitelt werden.
11. **Zeichenecke:** Lage einmal festlegen (nur für spätere Folgen relevant).

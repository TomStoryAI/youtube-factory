# Episode 003 — Capsaicin: Warum Chili brennt, obwohl sie nicht heiß ist

| Feld | Wert |
|---|---|
| **Episode** | 003 |
| **Arbeitstitel** | Capsaicin: Warum Chili brennt, obwohl sie nicht heiß ist |
| **Format** | „Der wahre Grund" / Mythos-Check (Wissens-Walter) |
| **Ziel-Länge** | 50,0 s inkl. 0,8 s Loop-Back (Ziel 49,2 s Sprachende; harte Obergrenze 55 s) |
| **Persona** | Wissens-Walter (trockener Besserwisser, Ende 50) |
| **Sprache** | Deutsch (DACH) |
| **Plattformen** | YouTube Shorts · TikTok · Instagram Reels (ein Master-Render, drei Uploads) |
| **Look** | Mid-Century-Editorial-Gouache (Retro-Bildungsposter), Palette Senfgelb / Teal / Creme / Tomatenrot / Ink |
| **Saison / Trend** | Evergreen (kein Saison-Thema) — bewusst zurück zur 001-Formel nach der 001-vs-002-Analyse (siehe Abschnitt 1) |
| **Status** | Entwurf v3 (Skript überarbeitet: erklärt jetzt explizit, WARUM wir den Schmerz fühlen — Rezeptor meldet Verbrennung, Schmerz = Schutzalarm); Bilder G2 stehen, warten auf Picks + G1-Absegnung der neuen Version |
| **Quellen** | siehe Abschnitt 11 (mind. 3 unabhängige Quellen pro Kernaussage, 2025/2026 gegengeprüft) |

---

## 1. Warum dieses Thema

### 1.1 Datenanalyse der letzten beiden Episoden (Stand 2026-12-22 07:26 UTC)

Abgerufen über die YouTube-Data-API (`packages/factory/stats/youtube.ts`, Kanal-Token) und den Instagram-Graph-Token (`packages/factory/stats/instagram.ts`); Rohdaten lokal in `.cache/stats-2026-12-22.json`. 002 ist erst ~20 h alt, 001 ~40 h — die Zahlen sind ein früher Stand, kein 7-Tage-Urteil.

| Episode | Plattform | Veröffentlicht (UTC) | Views | Reach | Likes | Kommentare | Interaktionen | Anmerkung |
|---|---|---|---|---|---|---|---|---|
| 001 Tür-Effekt (45,0 s) | YouTube | 2026-12-20 15:22 (~40 h) | **140** | — | **7** (5,0 %) | **3** (inkl. 1 Antwort von @wissenswalter) | — | ~3,5 Views/h |
| 002 Ohrwurm (51,0 s) | YouTube | 2026-12-21 11:00 (~20 h) | **32** | — | **1** (3,1 %) | **1** | — | ~1,6 Views/h |
| 001 Tür-Effekt | Instagram | 2026-12-21 10:38 (~20 h) | **108** | 105 | 0 | 0 | 0 | gespeichert/geteilt 0 |
| 002 Ohrwurm | Instagram | 2026-12-21 12:09 (~19 h) | **2** (API) / **3** (App) | 2 | 0 | 0 | 0 | Totalausfall der Auslieferung |
| Kanal | YouTube | — | 168 gesamt | — | — | — | — | **3 Abos**, 2 Videos |
| Kanal | Instagram | — | — | — | — | — | — | **0 Follower**, 2 Posts |
| Kanal | TikTok | — | — | — | — | — | — | Konto noch `todo` |

**Was daraus folgt (Arbeitshypothesen, keine Kausalität bei N = 2):**
1. **001 deutlich vor 002** — trotz ~doppelter Laufzeit liegt 001 bei 4,4× so vielen YouTube-Views und höherer Like-Rate (5,0 % vs. 3,1 %). 002 startete klar schwächer.
2. **Instagram 002 ist ein Totalausfall:** 2–3 Views bei 0 Followern und neuem Konto, während 001 (~1,5 h vorher gepostet) 108 Views erreichte. Naheliegendste Ursachen: Auslieferungs-/Throttle-Drossel für ein frisches Konto nach zwei Reels innerhalb von ~90 Minuten, kein organisches Netzwerk, ggf. Reel-Status/„nicht für Empfehlungen geeignet" prüfen. **Kein Inhaltsschluss aus N = 1:** 001 lief mit demselben Look/Format. Konsequenz: IG-Uploads künftig **zeitlich strecken** (max. 1/Tag, abends), Reel-Status im IG-Prof-Dashboard checken; YouTube bleibt der Hauptkanal.
3. **001-Formel gewinnt:** evergreen + Alltagsszene + direkte, überraschende Behauptung, ~45 s, ein konkreter Alltagsgegenstand. 002 setzte auf Saison-Wortspiel, 51 s, Popkultur-Titel — länger und weniger direkt selbst-erlebt.
4. **Kommentar-Signal:** Der einzige inhaltliche Kommentar unter 001 war eine Frage nach Alltagsvergessen; **User-Entscheid 2026-12-22:** Thema Vergessen/Absichtsgedächtnis wird verworfen (Hook wirkte gemacht, Sätze ergaben keinen Sinn, „nichts mit Vergesslichkeit"). Gewünscht: **etwas Neues.**
5. **Entscheidung für 003:** neues, frisches Evergreen-Thema **Chili / Capsaicin** — „Chili brennt nicht. Dein Gehirn glaubt das nur." Starke, überraschende Behauptung; Alltagsgegenstand Chili; konkreter, testbarer Trick (Milch statt Wasser, eiskalt); Loop über Chili ⇄ Milch.
6. **User-Feedback 2026-12-22 (v2 → v3):** Das v2-Skript erklärte nicht, **was mit dem Schmerz passiert bzw. warum wir ihn fühlen**. v3 schließt die Lücke explizit: Capsaicin passt in den Hitzerezeptor (der sonst erst ab 43 °C anschlägt) → Rezeptor meldet „Verbrennung!" → das Gehirn glaubt an Feuer → **du fühlst Schmerz — den Schutzalarm vor echter Hitze** → der Körper kühlt (Schweiß, rote Wangen). Die Reihenfolge ist jetzt: Behauptung → Alltag → Scharfstoff → Rezeptor → Schmerz/Schutzwarnung → Körperkühlung → Wasser → Milch → Studie → Trick → Payoff/Loop.

### 1.2 Warum dieses Thema

- **Universell, evergreen, selbst-erlebt:** Jeder kennt den brennenden Mund nach scharfem Essen und den Reflex, Wasser nachzutrinken. Kein Anlass, kein Trend, kein Verfallsdatum. Funktioniert das ganze Jahr in DE/AT/CH.
- **Konträre Behauptung, die sofort einleuchtet:** „Chili brennt nicht. Dein Gehirn glaubt das nur." Capsaicin ist nicht heiß und verbrennt im Alltag kein Gewebe — es aktiviert den Hitzerezeptor TRPV1, der sonst auf Temperaturen ab ~43 °C reagiert (Caterina et al. 1997, *Nature*; Nobelpreis 2021). Schärfe ist kein Geschmack, sondern ein Schmerzsignal über Trigeminus-Rezeptoren.
- **Belegt und 2025/2026 gegengeprüft:** Der Mechanismus (TRPV1) ist Lehrbuch/Forschungsstandard (Caterina et al. 1997; Basbaum et al. 2009; Nobelpreis 2021; Andrade et al. 2026). Der Milch-Trick ist gut untersucht: Nolden, Lenart & Hayes (2019, N = 72) zeigten, dass Milch (auch fettarme) und Kaltgetränke Wasser schlagen; Gaiser & Hayes (2023, 2024) zeigen, dass Fett, Eiweiß **und** Kälte zusammenwirken; Jia et al. (2026) zeigen, dass Molkenprotein (β-Lactoglobulin) Capsaicin bindet und die Schärfe um bis zu 23 % senkt. Gegenbefund wird ehrlich genannt: Gøkhan et al. (2024) fanden, dass reine Proteinlösungen allein nicht besser als Wasser waren — Fett + Eiweiß + Temperatur wirken zusammen.
- **Format-Fit:** Konträre Behauptung als Hook + Alltags-POV Chili + Mechanismus mit überraschendem Rezeptor-Detail + Name (Capsaicin) + klares Bild („Wasser hilft nicht, Milch schon") + Studie mit Zahl + testbarer Trick + Loop-Ende. Jede Zeile beantwortet die Frage, die die vorige aufwirft.
- **Teilbar & kommentarfreundlich:** „Schick das dem, der bei Chili immer Wasser trinkt." / „Wie scharf isst du? 🌶️" — fast jeder hat eine Geschichte mit scharfem Essen; der Trick lädt zum Ausprobieren ein.
- **Produktions- und Policy-Fit:** 11 KI-Bilder, 1 Voice-Take, wenige SFX, keine Rechteprobleme, keine Politik, keine Gesundheitsberatung (kein Medikamenten-/Therapie-Claim; Alltagsküche). Keine Markenlogos.

---

## 2. Hook-Varianten (erste 1–2 Sekunden)

> Regel: **gesprochener Text = Bildtext = erste Caption-Zeile** (≤ 10 Wörter, eine Idee), kein Gruß, keine Frage, Bewegung/Ton ab Frame 0. Empfohlen ist **A**.
>
> **Loop-Auftakt:** S01 beginnt mit „Na dann beiße ich mal wieder in die Chili und …" — Walter hält eine Chili am Mund, bricht mitten im Satz ab, dann landet der Hook „Chili brennt nicht. Dein Gehirn glaubt das nur." Die letzte Zeile (S11) endet mit „… Dein Gehirn glaubt an Feuer. Also: Milch." und läuft direkt in den Auftakt zurück: das Video ist ein wahrer Loop (Bild und Ton): Chili → Milch → Chili.

### A — Empfohlen: „Chili brennt nicht. Dein Gehirn glaubt das nur."
- **Verbal:** „Chili brennt nicht. Dein Gehirn glaubt das nur." (8 Wörter, ~2,9 s)
- **Bildtext:** `CHILI BRENNT NICHT. DEIN GEHIRN GLAUBT DAS NUR.` (identisch, 2 Zeilen, oberes Drittel)
- **Visuell:** Wissens-Walter am Retro-Küchentisch vor einem Teller voller Tomatenrot-Chilischoten, eine Chili in der Flosse am Mund, trockener, verschmitzter Blick; über ihm eine Gedankenblase mit einem ruhigen Gehirn-Symbol und einem kleinen Flämmchen, das nur eine Warnleuchte ist. (S11 spiegelt die Komposition: Milchglas in der anderen Flosse, Gehirn mit Schneeflocke.)
- **Ton ab 0,0 s:** kurzes Zischen (`sizzle`) + helles „Ding" (`ding`) bei +0,4 s; darunter das ruhige Retro-Musikbett.
- **Warum:** Konträre Behauptung („brennt nicht" gegen die eigene Erfahrung) + direkte Erklärung („dein Gehirn") in 8 Wörtern. Funktioniert stumm (Bildtext + Chili + Gedankenblase) und mit Ton.

### B — Alltags-Szene: „Du beißt in die Chili – und dein Mund steht in Flammen."
- **Verbal:** „Du beißt in die Chili – und dein Mund steht in Flammen." (10 Wörter, ~3,8 s)
- **Bildtext:** `DU BEISST IN DIE CHILI …` → `… UND DEIN MUND STEHT IN FLAMMEN.`
- **Visuell:** Walter mit weit aufgerissenem Mund, Flammen-Icons um den Kopf, schwitzend, rote Wangen.
- **Ton:** Zisch + Feuer-Whoosh.
- **Warum:** maximale Relatability, aber ohne die überraschende Behauptung — nur als A/B-Test gegen A.

### C — Frage: „Warum brennt Chili, obwohl sie nicht heiß ist?"
- **Verbal:** „Warum brennt Chili, obwohl sie nicht heiß ist?" (8 Wörter)
- **Bildtext:** `WARUM BRENNT CHILI, OBWOHL SIE NICHT HEISS IST?`
- **Visuell:** Walter mit Chili in der Hand, über ihm ein Tomatenrot-Fragezeichen und ein Thermometer.
- **Warum:** Frage-Hooks sind schwächer als Behauptungen (Hook-Recherche Pumper Papst) — nur als Variante, falls A/B-Test es verlangt; nicht empfehlen.

---

## 3. Vollständiges Skript (getimte Beats)

> Zeiten sind Zielwerte bei ~2,7 Wörtern/s (155–165 Wörter/Min). Die **finalen Schnittzeiten** kommen aus den Whisper-/Captions-Wort-Timings (`episode:captions` → `episode:timeline`). Jeder Beat hat einen eigenen Shot; Captions = gesprochener Text (4-Wort-Gruppen, GROSSBUCHSTABEN), Headline-Overlays zusätzlich wie unten.

| Beat / Shot | Zeit | Gesprochen (VO, Deutsch) | Bildtext / Headline-Overlay | Visuell (Wissens-Walter + KI-Bild) | Ton / SFX | Motion |
|---|---|---|---|---|---|---|
| **1 / S01 — Loop-Auftakt + Hook** | 0:00,0–0:06,7 | „Na dann beiße ich mal wieder in die Chili und … Chili brennt nicht. Dein Gehirn glaubt das nur." | **NA DANN BEIßE ICH MAL WIEDER IN DIE CHILI UND … CHILI BRENNT NICHT. DEIN GEHIRN GLAUBT DAS NUR.** | Walter am Retro-Küchentisch vor einem Teller Tomatenrot-Chilis, eine Chili am Mund, trockener verschmitzter Blick; Gedankenblase mit ruhigem Gehirn-Symbol und kleinem Warnflämmchen. | `sizzle` + `ding` bei +0,4 s; Musikbett startet | zoomIn |
| **2 / S02 — Alltag: Zunge bleibt heil** | 0:06,7–0:09,7 | „Es fühlt sich wie Feuer an – doch nichts verbrennt." | **ES FÜHLT SICH WIE FEUER AN – DOCH NICHTS VERBRENNT.** | Walter streckt die Zunge weit heraus, trocken-deadpan; um die Zunge kleine Flammen-Icons, die Zunge selbst ist unversehrt cremefarben mit einem kleinen Funken. | `fire-whoosh` (−14 dB) | panRight |
| **3 / S03 — Name** | 0:09,7–0:11,2 | „Der Scharfstoff heißt Capsaicin." | **DER SCHARFSTOFF HEISST CAPSAICIN.** | Walter als Professor hält einen großen Laborkolben mit einer leuchtenden Tomatenrot-Chili darin hoch, zufriedenes „Hab ich doch gesagt"-Lächeln; Senf-Sonnenstrahlen vor Teal. | kein SFX (nur Musikbett) | zoomIn |
| **4 / S04 — Rezeptor** | 0:11,2–0:16,7 | „Er passt in den Hitzerezeptor deiner Zunge – der schlägt sonst erst ab dreiundvierzig Grad an." | **ER PASST IN DEN HITZEREZEPTOR DEINER ZUNGE – DER SCHLÄGT SONST ERST AB DREIUNDVIERZIG GRAD AN.** | Walter zeigt mit dem Bleistift auf ein großes Retro-Modell einer Nervenzellwand: ein Tomatenrot-Schlüssel (Capsaicin) steckt in einem Schlüsselloch (Rezeptor), daneben ein Thermometer mit hoher roter Flüssigkeitssäule und Hitzewellen; keine Zahlen. | `pencil-tick` | panLeft |
| **5 / S05 — Warum Schmerz** | 0:16,7–0:21,1 | „Der Rezeptor meldet: Verbrennung! Du fühlst Schmerz – den Schutzalarm vor echter Hitze." | **DER REZEPTOR MELDET: VERBRENNUNG! DU FÜHLST SCHMERZ – DEN SCHUTZALARM VOR ECHTER HITZE.** | Walter hält eine große Tomatenrot-Warnleuchte (Rundumleuchte ohne Text) in der einen Flosse; auf einer großen stilisierten Zunge daneben leuchten Schmerz-Blitze statt Geschmacks-Symbole, sein Blick trocken. | kein SFX (nur Musikbett) | zoomOut |
| **6 / S06 — Körper reagiert** | 0:21,1–0:26,5 | „Dein Gehirn glaubt an Feuer – und dein Körper reagiert: Du schwitzt, dein Gesicht wird rot." | **DEIN GEHIRN GLAUBT AN FEUER – UND DEIN KÖRPER REAGIERT: DU SCHWITZT, DEIN GESICHT WIRD ROT.** | Walter mit rot glühenden Wangen, Schweißtropfen auf der Stirn, fächert sich mit einem Papierfächer Luft zu, genervt-trockener Blick; kleine Hitze- und Dampfwellen um ihn. | kein SFX (nur Musikbett) | panRight |
| **7 / S07 — Wasser** | 0:26,5–0:30,5 | „Wasser wäscht Capsaicin kaum ab – es löst sich nicht in Wasser." | **WASSER WÄSCHT CAPSAICIN KAUM AB – ES LÖST SICH NICHT IN WASSER.** | Walter hält ein großes Glas Wasser, enttäuschter Blick; dahinter eine große Zunge mit roten Capsaicin-Wirbeln, die sich im Wasserfilm immer weiter ausbreiten statt zu verschwinden. | kein SFX (nur Musikbett) — `flood` auf User-Feedback 2026-12-22 entfernt | panDown |
| **8 / S08 — Milch** | 0:30,5–0:34,5 | „Milch schon: Fett und Eiweiß binden es und spülen es weg." | **MILCH SCHON: FETT UND EIWEISS BINDEN ES UND SPÜLEN ES WEG.** | Walter hebt triumphierend eine große cremefarbene Milchflasche; eine Milchwelle wäscht die roten Flammen von einer großen Zunge, kleine Eiweiß-/Fett-Tröpfchen packen die roten Scharfstoff-Funken. | kein SFX (nur Musikbett) | zoomIn |
| **9 / S09 — Studie 72 Personen** | 0:34,5–0:38,9 | „In einem Test mit 72 Personen schlug Milch das Wasser – sogar fettarme." | **IN EINEM TEST MIT 72 PERSONEN SCHLUG MILCH DAS WASSER – SOGAR FETTARME.** | Walter als Forscher mit Klemmbrett vor einer großen Tafel: links ein Glas Milch mit schwerer Waagschale unten, rechts ein Glas Wasser mit leichter Schale oben, dahinter eine Reihe einfacher Personen-Symbole (ohne Zahlen); Walter zeigt auf die Milchseite. | `pencil-tick` | zoomIn |
| **10 / S10 — Trick** | 0:38,9–0:41,1 | „Der Trick: Milch statt Wasser – eiskalt." | **TRICK: MILCH STATT WASSER – EISKALT.** | Walter hält ein eisig beschlagenes Glas Milch mit Eiswürfeln, ein kleines zufriedenes Lächeln, in der anderen Flosse eine Chili; Funkeln und Frostspuren um das Glas. | `ice-clink` | panRight |
| **11 / S11 — Payoff + Loop** | 0:41,1–0:50,0 | „Wenn dein Mund also wieder brennt – dann brennt nicht dein Mund. Dein Gehirn glaubt an Feuer. Also: Milch." | **DANN BRENNT NICHT DEIN MUND. DEIN GEHIRN GLAUBT AN FEUER.** (letzte 0,5 s ohne Overlay, sauberer Loop-Frame) | Payoff-Bild (11.png): gleiche Komposition wie S01, Walter am Retro-Küchentisch, jetzt mit Glas kalter Milch in der einen und Chili in der anderen Flosse, sattes wissendes Lächeln; Gedankenblase mit ruhigem Gehirn und Schneeflocke. Danach **0,8 s Loop-Back auf das S01-Pick (01.png) statisch bei Scale 1,0** — letzter Frame = erster Frame. | `sizzle` + `ding` exakt wie S01 (Loop-Naht), +0,4 s; kein lauter Stinger; Musikbett ist ein nahtloser Crossfade-Loop | zoomOut (S11), dann static (Loop-Back) |

**Gesamtwortzahl:** 130 Wörter (mit Loop-Auftakt in S01). Bei ~2,7 Wörtern/s ≈ 48,1 s + kurze Pausen ≈ 49,2 s Sprachende → Video **50,0 s** inkl. 0,8 s Loop-Back (Loop-Back 49,2–50,0 s, nach dem Sprachende; harte Obergrenze 55 s).

### Sprechtext für ElevenLabs (eine Zeile pro Satz, keine Regieanweisungen)

```
Na dann beiße ich mal wieder in die Chili und … Chili brennt nicht. Dein Gehirn glaubt das nur.
Es fühlt sich wie Feuer an – doch nichts verbrennt.
Der Scharfstoff heißt Capsaicin.
Er passt in den Hitzerezeptor deiner Zunge – der schlägt sonst erst ab dreiundvierzig Grad an.
Der Rezeptor meldet: Verbrennung! Du fühlst Schmerz – den Schutzalarm vor echter Hitze.
Dein Gehirn glaubt an Feuer – und dein Körper reagiert: Du schwitzt, dein Gesicht wird rot.
Wasser wäscht Capsaicin kaum ab – es löst sich nicht in Wasser.
Milch schon: Fett und Eiweiß binden es und spülen es weg.
In einem Test mit 72 Personen schlug Milch das Wasser – sogar fettarme.
Der Trick: Milch statt Wasser – eiskalt.
Wenn dein Mund also wieder brennt – dann brennt nicht dein Mund. Dein Gehirn glaubt an Feuer. Also: Milch.
```

### Faktencheck & Formulierungsgrenzen (bitte vor G1 lesen)

**Jede Kernaussage im Skript mit ≥ 3 Quellen, 2025/2026 gegengeprüft:**

| Skript-Aussage | Belege (Quellen Nr. in Abschnitt 11) | Status 2026 / Grenzen |
|---|---|---|
| „Chili brennt nicht. Dein Gehirn glaubt das nur." | [1] Caterina et al. 1997: Capsaicin aktiviert einen hitzeaktivierten Ionenkanal (TRPV1) in Schmerzneuronen; [2] Nobelpreis 2021 (TRPV1/Julius); [3] Basbaum et al. 2009: TRPV1 als Hitzesensor; [4] Andrade et al. 2026: TRPV1 erkennt noxische Hitze, Capsaicin löst initiales Brennen aus. | Capsaicin erzeugt keine echte Hitze und im Alltag keine thermische Verbrennung; die Empfindung ist ein Schmerzsignal. In sehr hoher Konzentration können Capsaicinoide Schleimhäute reizen — das Video spricht über normales Essen. Kein „Chili ist gesund"-Claim. |
| „Es fühlt sich wie Feuer an – doch nichts verbrennt." | [1][2][3] TRPV1-Alarm ohne Gewebeschaden; [5] Science Focus HKUST: „Spiciness: A Pain but Not a Taste"; [4] Andrade et al. 2026. | „nichts verbrennt" = kein thermischer Gewebeschaden bei üblichen Speisen; die Schmerzempfindung ist trotzdem real. Keine medizinische Aussage. |
| „Der Scharfstoff heißt Capsaicin." | [1] Caterina et al. 1997 (Capsaicin als Haupt-Scharfstoff); [3] Basbaum et al. 2009; [4] Andrade et al. 2026. | Capsaicin ist der bekannteste Capsaicinoid-Scharfstoff; Chili enthält auch Dihydrocapsaicin u. a. „Der Scharfstoff" als Alltagsvereinfachung ist zulässig (abgedeckt durch den Hauptwirkstoff). |
| „Er passt in den Hitzerezeptor deiner Zunge – der schlägt sonst erst ab dreiundvierzig Grad an." | [1] Caterina et al. 1997: Capsaicin-Rezeptor (TRPV1) wird auch durch noxische Hitze (~43 °C) aktiviert; [2] Nobelpreis 2021; [3] Basbaum et al. 2009 (TRPV1 ~43 °C); [4] Andrade et al. 2026; [5] HKUST Science Focus. | Schwelle wird in der Literatur mit ~42–43 °C angegeben; Capsaicin bindet denselben Rezeptor und senkt die Schwelle, sodass er schon bei Körpertemperatur feuert. „Hitzerezeptor" ist die bewusste Alltagsvereinfachung für TRPV1 (Name nur in der Beschreibung, nicht im Video). Keine Zahl im Bild. |
| „Der Rezeptor meldet: Verbrennung! Du fühlst Schmerz – den Schutzalarm vor echter Hitze." | [1] Caterina et al. 1997 (Brennschmerz via Nozizeptoren); [2] Nobelpreis 2021 (TRPV1 als Hitzesensor der Schmerzbahn); [3] Basbaum et al. 2009 (Nozizeptoren als Warnsystem vor Gewebeschaden; Capsaicin täuscht Hitzesignal vor); [4] Andrade et al. 2026 (initiales Brennen); [5] HKUST Science Focus. | **Kernantwort auf „warum fühlen wir Schmerz":** Capsaicin erzeugt dasselbe Signal wie noxische Hitze; das Gehirn interpretiert es als Verbrennung, und Schmerz ist das Warnsignal, das dich vor echter Hitze schützen soll. Der Schmerz ist real empfunden, auch wenn kein Gewebe verbrennt. Keine Schmerztherapie-/Medizinaussage. |
| „Dein Gehirn glaubt an Feuer – und dein Körper reagiert: Du schwitzt, dein Gesicht wird rot." | [2] Nobelpreis 2021 (gustatorisches Schwitzen, Vasodilatation); [3] Basbaum et al. 2009 (TRPV1 in Thermo-/Nozizeption); [6] Romanovsky et al. 2009 (Capsaicin löst Wärmeverlust-/Schwitzreaktionen aus, zugleich auch Thermogenese — komplex); [1] Caterina et al. 1997. | Schwitzen und Gesichtsrötung (Flush) sind dokumentierte Reaktionen auf Capsaicin. Die populäre „Klimaanlagen"-These (scharfes Essen kühlt den Körper) ist umstritten — deshalb sagt das Skript „dein Körper reagiert" und nicht „dein Körper kühlt". |
| „Wasser wäscht Capsaicin kaum ab – es löst sich nicht in Wasser." | [7] Nolden et al. 2019: Wasser und Selters am wenigsten wirksam gegen Capsaicin-Brennen; [8] Gaiser & Hayes 2024: warmes Wasser am schlechtesten, Kaltes besser; [10] Gøkhan et al. 2024; [1] Capsaicin ist lipophil (fettlöslich). | „kaum" ist fair: Wasser kann den Mund kurz kühlen und etwas wegspülen, löst Capsaicin aber nicht; die Schärfe kommt zurück. Kein „Wasser hilft null"-Claim. |
| „Milch schon: Fett und Eiweiß binden es und spülen es weg." | [7] Nolden et al. 2019 (Milch bestes Getränk, fettarm = vollfett); [8] Gaiser & Hayes 2024 (Fett + Eiweiß + Temperatur); [9] Gaiser & Hayes 2023 (Proteine in Milch/Sojamilch tragen bei; hochproteinhaltige Vollmilch am besten); [11] Jia et al. 2026 (Molkenprotein β-Lactoglobulin bindet Capsaicin, bis 23,4 % weniger Schärfe); Gegenbefund [10] Gøkhan et al. 2024 (reine 5-%-Proteinlösungen nicht besser als Leitungswasser). | Mechanismus noch nicht vollständig geklärt: Fett löst Capsaicin, Proteine (Casein, Molkenprotein) binden/entfernen es; Kälte hilft zusätzlich. Deshalb sagt das Video „Fett und Eiweiß" (nicht nur Fett) und die Beschreibung nennt die Studie-Mixlage. |
| „In einem Test mit 72 Personen schlug Milch das Wasser – sogar fettarme." | [7] Nolden et al. 2019: N = 72; nur fettarme Milch, Vollmilch und Kool-Aid übertrafen Wasser signifikant; fettarme = Vollmilch. [8] Gaiser & Hayes 2024; [9] Gaiser & Hayes 2023. | Getestet mit 30 mL scharfem Tomatensaft + 40 mL Getränk; „schlug" = signifikant bessere Reduktion im Zeitverlauf. Kool-Aid (Zucker) schnitt ebenfalls gut ab — im Video nicht erwähnt, in der Beschreibung als Alternative genannt. |
| „Der Trick: Milch statt Wasser – eiskalt." | [7] Nolden et al. 2019 (Milch > Wasser); [8] Gaiser & Hayes 2024 (Fett, Eiweiß **und** niedrige Temperatur senken den Burn; Eiscreme/Lassi am besten); [9] Gaiser & Hayes 2023; [11] Jia et al. 2026. | Kalt verstärkt den Effekt; Eiscreme/Lassi (kalt + Fett + Eiweiß) waren im Test die besten „Palate Cleanser". Kein Heilversprechen — bei anhaltenden Beschwerden (z. B. Reizung) gilt: nicht in Augen reiben, Wasser/Salzlösung; kein medizinischer Rat im Video. |
| „… dann brennt nicht dein Mund. Dein Gehirn glaubt an Feuer." | [1][2][3][4] TRPV1-Alarm; [6] Thermoregulationsreaktionen. | Pointen-/Loop-Zeile, konsistent mit dem Mechanismus: Der Schmerz ist real, aber er ist ein Fehlalarm des Hitzesensors — kein tatsächliches Feuer. |

**Was die Studien nicht zeigen (und deshalb nicht im Skript steht):**
- **Kein „Chili ist gesund / hilft gegen X"-Claim** und keine Therapieaussage; Capsaicin wird medizinisch erforscht (Schmerzsalben, 2026-Reviews), aber das gehört nicht in dieses Alltags-Short.
- **Kein „Milch wirkt bei jedem gleich" / keine Garantie:** Die Getränke-Studie ist eine sensorische Teststudie mit 72 Personen und Tomatensaft; individuelle Schärfetoleranz variiert stark.
- **Nicht behauptet:** dass scharfes Essen den Körper kühlt oder abnimmt (umstrittene Thesen, siehe [6]).
- **Koffein/Alkohol/Säure** sind keine Getränke-Hauptaussage; im Video geht es um Wasser vs. Milch.

**Quellen in der Beschreibung nennen:** Caterina et al. (1997), Nobelpreis 2021, Basbaum et al. (2009), Romanovsky et al. (2009), Nolden, Lenart & Hayes (2019), Gaiser & Hayes (2023, 2024), Gøkhan et al. (2024), Jia et al. (2026), Andrade et al. (2026).

---

## 4. Shot-Liste / KI-Bild-Prompts (English, 9:16)

**Workflow:** 1 Option pro Shot (`a`), Charakter-Referenzbilder `walter` anhängen (`SHOT_REFS_MAX=2` → 01-front + 02-erklaert), Rohbilder nach `episodes/003-capsaicin-warum-chili-brennt-obwohl-sie-nicht-heiss-ist/work/shots/raw/<shotId>a.png`, Kontaktbogen prüfen, Picks nach `…/picked/<shotId>.png`. **Kein Text, keine Buchstaben, keine Zahlen in den Bildern** — alle Schrift kommt aus Remotion. Symbole (Chili, Flamme, Gehirn, Thermometer, Glas, Milchflasche, Personen-Symbole) ja — aber keine Buchstaben/Zahlen auf Schildern, Etiketten, Tafel oder Thermometer.

### 4.1 Wiederverwendbares Character Sheet

**Core identity (verbatim in jeden Prompt mit Figur):**
```
Wissens-Walter, the same recurring character: a kindly anthropomorphic walrus professor in his late 50s — a stocky, round grey-brown walrus with a big bushy cream-white walrus moustache, two short ivory tusks peeking out beneath it, thick grey eyebrows, round brass wire-rimmed glasses, small friendly dark eyes and whisker dots on his cheeks, wearing a mustard-yellow tweed professor jacket with brown elbow patches over a cream shirt, a dark teal knitted bow tie and a small plain round blue enamel pin on his lapel, with a yellow pencil tucked behind his ear. Dry, knowing half-smile, one eyebrow slightly raised, never winking.
```

**Style suffix (verbatim am Ende jedes Prompts):**
```
vertical 9:16, mid-century modern editorial gouache illustration, 1970s encyclopedia and retro educational poster style, bold dark ink outlines, flat gouache colour blocks with subtle paper grain, limited palette of mustard yellow #E0A526, deep teal #1F5C63, warm cream #F4E9D2, tomato red #D6452F and ink black #1E1B18, clean warm cream background, subject in the upper two-thirds, clear space in the bottom quarter for captions, keep the right 12% visually quiet, no text, no letters, no numbers, no watermark, no signature
```

**Charakter-Referenzbilder (bereits vorhanden in `content/bible/walter/`):** `01-front.png`, `02-erklaert.png`, `03-denkt.png`, `04-tuerrahmen.png`, `05-staunt.png`, `06-mit-flasche.png` — Identität ist gelockt; neu ist nur das Setting (Retro-Küche, Labor, Tafel, Flur). `01-front` + `02-erklaert` als Standard-Referenzen.

### 4.2 Shot-Prompts (11 Shots)

> Jeder Prompt enthält Core Identity + Style Suffix bereits vollständig und kann 1:1 in Gemini/Nano Banana gepastet werden. Referenzen: `walter` = `content/bible/walter/01-front.png`, `02-erklaert.png` (bei S02/S06 ggf. `03-denkt.png`).

**S01 — Loop-Auftakt + Hook: Walter beißt in die Chili** · Motion `zoomIn` · SFX `sizzle` + `ding` · Ref: `walter` (01, 02) · Line: „Na dann beiße ich mal wieder in die Chili und … Chili brennt nicht. Dein Gehirn glaubt das nur."
```
Wissens-Walter, the same recurring character: a kindly anthropomorphic walrus professor in his late 50s — a stocky, round grey-brown walrus with a big bushy cream-white walrus moustache, two short ivory tusks peeking out beneath it, thick grey eyebrows, round brass wire-rimmed glasses, small friendly dark eyes and whisker dots on his cheeks, wearing a mustard-yellow tweed professor jacket with brown elbow patches over a cream shirt, a dark teal knitted bow tie and a small plain round blue enamel pin on his lapel, with a yellow pencil tucked behind his ear. Dry, knowing half-smile, one eyebrow slightly raised, never winking. In a cosy retro 1970s kitchen with mustard-yellow tiles and deep teal cabinets, Wissens-Walter sits at a small wooden table with a plain cream plate piled with bold tomato-red chili peppers. He holds one chili pepper right at his mouth with his right flipper-hand, about to bite, and looks straight at the viewer with a dry, mischievous, confident half-smile and one raised eyebrow; his left flipper-hand is raised with one finger pointing up in a knowing "watch this" gesture. Above his head floats a large cream thought bubble containing a calm simplified brain icon with a tiny tomato-red flame next to it that looks like a small warning lamp, plus a few tiny cream sparkles. Strong diagonal composition, the figure framed in the upper two-thirds. Clean warm cream background with deep teal shadow blocks. vertical 9:16, mid-century modern editorial gouache illustration, 1970s encyclopedia and retro educational poster style, bold dark ink outlines, flat gouache colour blocks with subtle paper grain, limited palette of mustard yellow #E0A526, deep teal #1F5C63, warm cream #F4E9D2, tomato red #D6452F and ink black #1E1B18, clean warm cream background, subject in the upper two-thirds, clear space in the bottom quarter for captions, keep the right 12% visually quiet, no text, no letters, no numbers, no watermark, no signature
```

**S02 — Alltag: Zunge bleibt heil** · Motion `panRight` · SFX `fire-whoosh` (−14 dB) · Ref: `walter` (01, 02) · Line: „Es fühlt sich wie Feuer an – doch nichts verbrennt."
```
Wissens-Walter, the same recurring character: a kindly anthropomorphic walrus professor in his late 50s — a stocky, round grey-brown walrus with a big bushy cream-white walrus moustache, two short ivory tusks peeking out beneath it, thick grey eyebrows, round brass wire-rimmed glasses, small friendly dark eyes and whisker dots on his cheeks, wearing a mustard-yellow tweed professor jacket with brown elbow patches over a cream shirt, a dark teal knitted bow tie and a small plain round blue enamel pin on his lapel, with a yellow pencil tucked behind his ear. Dry, knowing half-smile, one eyebrow slightly raised, never winking. Close-up chest-up view: Wissens-Walter sticks out his big cream-coloured tongue with a totally deadpan, dry, unimpressed expression, one eyebrow raised. Around the tongue float several small tomato-red flame icons and tiny heat lines, but the tongue itself is completely unharmed, smooth and healthy cream colour, with one tiny cream sparkle on it to show it is fine. Background: clean warm cream with deep teal shadow blocks and a mustard-yellow tile pattern at the lower edge. One idea only: flames around a healthy tongue. No text, no letters, no numbers. vertical 9:16, mid-century modern editorial gouache illustration, 1970s encyclopedia and retro educational poster style, bold dark ink outlines, flat gouache colour blocks with subtle paper grain, limited palette of mustard yellow #E0A526, deep teal #1F5C63, warm cream #F4E9D2, tomato red #D6452F and ink black #1E1B18, clean warm cream background, subject in the upper two-thirds, clear space in the bottom quarter for captions, keep the right 12% visually quiet, no text, no letters, no numbers, no watermark, no signature
```

**S03 — Name: Capsaicin im Laborkolben** · Motion `zoomIn` · kein SFX · Ref: `walter` (01, 02) · Line: „Der Scharfstoff heißt Capsaicin."
```
Wissens-Walter, the same recurring character: a kindly anthropomorphic walrus professor in his late 50s — a stocky, round grey-brown walrus with a big bushy cream-white walrus moustache, two short ivory tusks peeking out beneath it, thick grey eyebrows, round brass wire-rimmed glasses, small friendly dark eyes and whisker dots on his cheeks, wearing a mustard-yellow tweed professor jacket with brown elbow patches over a cream shirt, a dark teal knitted bow tie and a small plain round blue enamel pin on his lapel, with a yellow pencil tucked behind his ear. Dry, knowing half-smile, one eyebrow slightly raised, never winking. Wissens-Walter stands like a proud professor presenting a big round-bottomed glass laboratory flask with both flipper-hands. Inside the flask floats a single glowing tomato-red chili pepper surrounded by a few tiny cream bubbles and sparkles; the glass is simple and clear with no markings, no labels and no scale lines. Pastel mustard sunburst rays radiate behind the flask against a deep teal background, with a few tiny cream sparkles. Dry, smug, satisfied smile at the viewer. No text, no letters, no numbers. vertical 9:16, mid-century modern editorial gouache illustration, 1970s encyclopedia and retro educational poster style, bold dark ink outlines, flat gouache colour blocks with subtle paper grain, limited palette of mustard yellow #E0A526, deep teal #1F5C63, warm cream #F4E9D2, tomato red #D6452F and ink black #1E1B18, clean warm cream background, subject in the upper two-thirds, clear space in the bottom quarter for captions, keep the right 12% visually quiet, no text, no letters, no numbers, no watermark, no signature
```

**S04 — Rezeptor: Schlüssel passt ins Schlüsselloch** · Motion `panLeft` · SFX `pencil-tick` · Ref: `walter` (01, 02) · Line: „Er passt in den Hitzerezeptor deiner Zunge – der schlägt sonst erst ab dreiundvierzig Grad an."
```
Wissens-Walter, the same recurring character: a kindly anthropomorphic walrus professor in his late 50s — a stocky, round grey-brown walrus with a big bushy cream-white walrus moustache, two short ivory tusks peeking out beneath it, thick grey eyebrows, round brass wire-rimmed glasses, small friendly dark eyes and whisker dots on his cheeks, wearing a mustard-yellow tweed professor jacket with brown elbow patches over a cream shirt, a dark teal knitted bow tie and a small plain round blue enamel pin on his lapel, with a yellow pencil tucked behind his ear. Dry, knowing half-smile, one eyebrow slightly raised, never winking. Wissens-Walter stands at the left and points with a yellow pencil at a huge retro classroom model of a nerve cell wall: a thick cream membrane band across the middle with one large brass keyhole-shaped receptor channel. A bold tomato-red chili-shaped key is sliding right into the keyhole, fitting perfectly; next to it stands a large old-fashioned thermometer with a tall tomato-red liquid column and wavy heat lines rising from it. No digits, no letters and no numbers on the thermometer or anywhere else — just plain tick-mark dashes. Deep teal background, mustard sunburst rays, clean warm cream highlights. vertical 9:16, mid-century modern editorial gouache illustration, 1970s encyclopedia and retro educational poster style, bold dark ink outlines, flat gouache colour blocks with subtle paper grain, limited palette of mustard yellow #E0A526, deep teal #1F5C63, warm cream #F4E9D2, tomato red #D6452F and ink black #1E1B18, clean warm cream background, subject in the upper two-thirds, clear space in the bottom quarter for captions, keep the right 12% visually quiet, no text, no letters, no numbers, no watermark, no signature
```

**S05 — Schmerz: Warnleuchte statt Geschmack** · Motion `zoomOut` · kein SFX · Ref: `walter` (01, 02) · Line: „Der Rezeptor meldet: Verbrennung! Du fühlst Schmerz – den Schutzalarm vor echter Hitze."
```
Wissens-Walter, the same recurring character: a kindly anthropomorphic walrus professor in his late 50s — a stocky, round grey-brown walrus with a big bushy cream-white walrus moustache, two short ivory tusks peeking out beneath it, thick grey eyebrows, round brass wire-rimmed glasses, small friendly dark eyes and whisker dots on his cheeks, wearing a mustard-yellow tweed professor jacket with brown elbow patches over a cream shirt, a dark teal knitted bow tie and a small plain round blue enamel pin on his lapel, with a yellow pencil tucked behind his ear. Dry, knowing half-smile, one eyebrow slightly raised, never winking. Wissens-Walter holds up a big round tomato-red warning beacon lamp (like a rotating hazard light, plain glass dome, no text, no letters) in his right flipper-hand, with short bold rays of light radiating from it. Beside him on the right is a large stylised cream tongue chart with simple taste-bud bumps; across the tongue run bold tomato-red lightning bolts and zig-zag pain symbols instead of any taste icons, and a few small alarm waves. The viewer sees Wissens-Walter's dry, deadpan face and raised eyebrow. Clean warm cream background, deep teal shadow blocks, mustard-yellow floor. No text, no letters, no numbers. vertical 9:16, mid-century modern editorial gouache illustration, 1970s encyclopedia and retro educational poster style, bold dark ink outlines, flat gouache colour blocks with subtle paper grain, limited palette of mustard yellow #E0A526, deep teal #1F5C63, warm cream #F4E9D2, tomato red #D6452F and ink black #1E1B18, clean warm cream background, subject in the upper two-thirds, clear space in the bottom quarter for captions, keep the right 12% visually quiet, no text, no letters, no numbers, no watermark, no signature
```

**S06 — Körper reagiert: schwitzen, rote Wangen** · Motion `panRight` · kein SFX · Ref: `walter` (01, 03) · Line: „Dein Gehirn glaubt an Feuer – und dein Körper reagiert: Du schwitzt, dein Gesicht wird rot."
```
Wissens-Walter, the same recurring character: a kindly anthropomorphic walrus professor in his late 50s — a stocky, round grey-brown walrus with a big bushy cream-white walrus moustache, two short ivory tusks peeking out beneath it, thick grey eyebrows, round brass wire-rimmed glasses, small friendly dark eyes and whisker dots on his cheeks, wearing a mustard-yellow tweed professor jacket with brown elbow patches over a cream shirt, a dark teal knitted bow tie and a small plain round blue enamel pin on his lapel, with a yellow pencil tucked behind his ear. Dry, knowing half-smile, one eyebrow slightly raised, never winking. Wissens-Walter sits in a retro 1970s kitchen, his cheeks glowing bright tomato red and several big cream sweat drops on his forehead and temples; he fans himself with a simple folded cream paper fan held in one flipper-hand, looking dry, long-suffering and slightly annoyed at the viewer. Little wavy heat lines and steam puffs rise around his head, a small chili pepper sits on the table in front of him. Mustard-yellow tiles, deep teal cabinet blocks, clean warm cream background. No text, no letters, no numbers. vertical 9:16, mid-century modern editorial gouache illustration, 1970s encyclopedia and retro educational poster style, bold dark ink outlines, flat gouache colour blocks with subtle paper grain, limited palette of mustard yellow #E0A526, deep teal #1F5C63, warm cream #F4E9D2, tomato red #D6452F and ink black #1E1B18, clean warm cream background, subject in the upper two-thirds, clear space in the bottom quarter for captions, keep the right 12% visually quiet, no text, no letters, no numbers, no watermark, no signature
```

**S07 — Wasser: Scharfstoff verteilt sich nur** · Motion `panDown` · kein SFX · Ref: `walter` (01, 02) · Line: „Wasser wäscht Capsaicin kaum ab – es löst sich nicht in Wasser."
```
Wissens-Walter, the same recurring character: a kindly anthropomorphic walrus professor in his late 50s — a stocky, round grey-brown walrus with a big bushy cream-white walrus moustache, two short ivory tusks peeking out beneath it, thick grey eyebrows, round brass wire-rimmed glasses, small friendly dark eyes and whisker dots on his cheeks, wearing a mustard-yellow tweed professor jacket with brown elbow patches over a cream shirt, a dark teal knitted bow tie and a small plain round blue enamel pin on his lapel, with a yellow pencil tucked behind his ear. Dry, knowing half-smile, one eyebrow slightly raised, never winking. Wissens-Walter holds a large clear glass of plain water in his left flipper-hand and gives it a dry, disappointed, deadpan look. Behind him is a giant stylised cream tongue covered by a thin pale-blue water film; bold tomato-red capsaicin swirls and dots spread outward across the water film instead of washing away, with little motion lines showing the red spreading further and further. Clean warm cream background, deep teal shadow blocks, mustard-yellow table edge. No text, no letters, no numbers. vertical 9:16, mid-century modern editorial gouache illustration, 1970s encyclopedia and retro educational poster style, bold dark ink outlines, flat gouache colour blocks with subtle paper grain, limited palette of mustard yellow #E0A526, deep teal #1F5C63, warm cream #F4E9D2, tomato red #D6452F and ink black #1E1B18, clean warm cream background, subject in the upper two-thirds, clear space in the bottom quarter for captions, keep the right 12% visually quiet, no text, no letters, no numbers, no watermark, no signature
```

**S08 — Milch: Fett und Eiweiß binden, spülen weg** · Motion `zoomIn` · kein SFX · Ref: `walter` (01, 02) · Line: „Milch schon: Fett und Eiweiß binden es und spülen es weg."
```
Wissens-Walter, the same recurring character: a kindly anthropomorphic walrus professor in his late 50s — a stocky, round grey-brown walrus with a big bushy cream-white walrus moustache, two short ivory tusks peeking out beneath it, thick grey eyebrows, round brass wire-rimmed glasses, small friendly dark eyes and whisker dots on his cheeks, wearing a mustard-yellow tweed professor jacket with brown elbow patches over a cream shirt, a dark teal knitted bow tie and a small plain round blue enamel pin on his lapel, with a yellow pencil tucked behind his ear. Dry, knowing half-smile, one eyebrow slightly raised, never winking. Wissens-Walter triumphantly lifts a big plain cream glass milk bottle in his right flipper-hand, proud and satisfied. A dynamic cream-white wave of milk sweeps across a giant stylised tongue in the background, washing away little tomato-red flame and spark icons; small round cream droplets with tiny simplified fat-droplet and protein-chain icons attach to the red capsaicin sparks and carry them off. Deep teal background blocks, mustard sunburst rays behind Walter, tiny cream sparkles. The bottle has no label, no text, no letters. vertical 9:16, mid-century modern editorial gouache illustration, 1970s encyclopedia and retro educational poster style, bold dark ink outlines, flat gouache colour blocks with subtle paper grain, limited palette of mustard yellow #E0A526, deep teal #1F5C63, warm cream #F4E9D2, tomato red #D6452F and ink black #1E1B18, clean warm cream background, subject in the upper two-thirds, clear space in the bottom quarter for captions, keep the right 12% visually quiet, no text, no letters, no numbers, no watermark, no signature
```

**S09 — Studie: 72 Personen, Milch schlägt Wasser** · Motion `zoomIn` · SFX `pencil-tick` · Ref: `walter` (01, 02) · Line: „In einem Test mit 72 Personen schlug Milch das Wasser – sogar fettarme."
```
Wissens-Walter, the same recurring character: a kindly anthropomorphic walrus professor in his late 50s — a stocky, round grey-brown walrus with a big bushy cream-white walrus moustache, two short ivory tusks peeking out beneath it, thick grey eyebrows, round brass wire-rimmed glasses, small friendly dark eyes and whisker dots on his cheeks, wearing a mustard-yellow tweed professor jacket with brown elbow patches over a cream shirt, a dark teal knitted bow tie and a small plain round blue enamel pin on his lapel, with a yellow pencil tucked behind his ear. Dry, knowing half-smile, one eyebrow slightly raised, never winking. Wissens-Walter stands in the lower-left foreground as a researcher with a clipboard, pointing with his yellow pencil at a big experiment board behind him. On the board is a large old-fashioned balance scale: the left pan hangs low and heavy, holding a tall glass of white milk; the right pan is high and light, holding a small glass of plain water. Behind the scale stretches a neat grid of many simple little person icons in cream and mustard (no numbers, no letters), suggesting a group of test participants. Wissens-Walter looks at the viewer with a raised eyebrow and a dry, satisfied smile. Deep teal background, mustard sunburst rays behind the board. No digits, no letters, no numbers. vertical 9:16, mid-century modern editorial gouache illustration, 1970s encyclopedia and retro educational poster style, bold dark ink outlines, flat gouache colour blocks with subtle paper grain, limited palette of mustard yellow #E0A526, deep teal #1F5C63, warm cream #F4E9D2, tomato red #D6452F and ink black #1E1B18, clean warm cream background, subject in the upper two-thirds, clear space in the bottom quarter for captions, keep the right 12% visually quiet, no text, no letters, no numbers, no watermark, no signature
```

**S10 — Trick: eiskalte Milch** · Motion `panRight` · SFX `ice-clink` · Ref: `walter` (01, 02) · Line: „Der Trick: Milch statt Wasser – eiskalt."
```
Wissens-Walter, the same recurring character: a kindly anthropomorphic walrus professor in his late 50s — a stocky, round grey-brown walrus with a big bushy cream-white walrus moustache, two short ivory tusks peeking out beneath it, thick grey eyebrows, round brass wire-rimmed glasses, small friendly dark eyes and whisker dots on his cheeks, wearing a mustard-yellow tweed professor jacket with brown elbow patches over a cream shirt, a dark teal knitted bow tie and a small plain round blue enamel pin on his lapel, with a yellow pencil tucked behind his ear. Dry, knowing half-smile, one eyebrow slightly raised, never winking. Wissens-Walter holds up an icy, frosty glass of cold white milk with several clear ice cubes floating inside, frost patterns and tiny sparkles on the outside of the glass, in his right flipper-hand; in his left flipper-hand he holds one small tomato-red chili pepper like a trophy. He has a calm, satisfied, dry, knowing smile and a raised eyebrow. Cool deep teal background with frosty cream sparkles and mustard accents at the edge, clean warm cream at the top. No text, no letters, no numbers. vertical 9:16, mid-century modern editorial gouache illustration, 1970s encyclopedia and retro educational poster style, bold dark ink outlines, flat gouache colour blocks with subtle paper grain, limited palette of mustard yellow #E0A526, deep teal #1F5C63, warm cream #F4E9D2, tomato red #D6452F and ink black #1E1B18, clean warm cream background, subject in the upper two-thirds, clear space in the bottom quarter for captions, keep the right 12% visually quiet, no text, no letters, no numbers, no watermark, no signature
```

**S11 — Payoff & Loop-Frame (= S01-Framing): Chili und Milch** · Motion `zoomOut` (endet auf S01-Komposition) · SFX `sizzle` + `ding` wie S01 (+0,4 s) · Ref: `walter` (01, 02) · Line: „Wenn dein Mund also wieder brennt – dann brennt nicht dein Mund. Dein Gehirn glaubt an Feuer. Also: Milch."
```
Wissens-Walter, the same recurring character: a kindly anthropomorphic walrus professor in his late 50s — a stocky, round grey-brown walrus with a big bushy cream-white walrus moustache, two short ivory tusks peeking out beneath it, thick grey eyebrows, round brass wire-rimmed glasses, small friendly dark eyes and whisker dots on his cheeks, wearing a mustard-yellow tweed professor jacket with brown elbow patches over a cream shirt, a dark teal knitted bow tie and a small plain round blue enamel pin on his lapel, with a yellow pencil tucked behind his ear. Dry, knowing half-smile, one eyebrow slightly raised, never winking. Same framing and setting as the opening shot: Wissens-Walter sits at the small wooden table in the cosy retro 1970s kitchen with mustard-yellow tiles and deep teal cabinets, the plain cream plate of tomato-red chili peppers in front of him, facing the viewer in the same strong diagonal composition. He now holds a tall glass of cold white milk in his left flipper-hand and a single tomato-red chili pepper in his right flipper-hand, with a calm, satisfied, knowing smile and one raised eyebrow. Above his head floats a large cream thought bubble containing a calm simplified brain icon with a small snowflake next to it and a few tiny cream sparkles. Match the opening shot composition as closely as possible so the last frame cuts seamlessly into the first frame. vertical 9:16, mid-century modern editorial gouache illustration, 1970s encyclopedia and retro educational poster style, bold dark ink outlines, flat gouache colour blocks with subtle paper grain, limited palette of mustard yellow #E0A526, deep teal #1F5C63, warm cream #F4E9D2, tomato red #D6452F and ink black #1E1B18, clean warm cream background, subject in the upper two-thirds, clear space in the bottom quarter for captions, keep the right 12% visually quiet, no text, no letters, no numbers, no watermark, no signature
```

### 4.3 Bild-QA-Checkliste (G2)

- [ ] 9:16, 1512×2688 (Gemini-Standard), kein Text/Buchstaben/Zahlen/Logo im Bild (auch nicht auf Flaschen, Tafel, Thermometer, Kolben, Waage)
- [ ] Walter über alle Shots identisch (Gesicht, Schnauzbart, Brille, Jacke, Fliege, Pin, Bleistift)
- [ ] Unten Viertel ruhig (Captions), rechte 12 % ruhig (UI), Gesicht im oberen Drittel
- [ ] S01 und S11 nahezu identische Komposition (Loop-Naht) — am besten S11 mit S01-Pick als Kompositionsreferenz prüfen
- [ ] S01 trägt den Hook (Chili am Mund + Gedankenblase), S04 Schlüssel/Schlüsselloch + Thermometer klar, S07 Wasser-Swirls, S08 Milchwelle spült Flammen weg, S09 Waage Milch > Wasser
- [ ] Keine verbotenen Inhalte (keine echten Personen, keine Markenlogos, keine Gesundheitsversprechen)

---

## 5. Voice Direction

- **Stimme:** Rainer Dubois – Knowledge Transfer (`1R5QO3JCMyxptmE5d2S1`), wie Folgen 001/002 (`content/voice.md`). Model `eleven_v4`, 1 Take, `language_code: de`. Inline-Tags: `[casually]`, `[mischievously]`, `[curious]`, `[dryly]`, `[confidently]`, `[explaining]`, `[warmly]`, `[with a dry smile]`, `[slowly]`, `[deep voice]`. Trocken-humorvoll, selbstsicher, verschmitzt. Kein Lachen, kein Schreien, kein Werbe-Ton.
- **Tempo:** 155–165 Wörter/Min (2,6–2,75 Wörter/s) → 130 Wörter ≈ 48,1 s + Pausen ≈ 49,2 s Sprachende; Video **50,0 s** inkl. 0,8 s Loop-Back. Normalisierung nach Take: `--max-pause 0.35 --atempo ~1.0` (je nach Rohlänge, Ziel ≤ 50 s Video).
- **Pausen:** 0,25–0,35 s zwischen den Beats; 0,35 s nach „Dein Gehirn glaubt das nur." (Hook); kurze Kunstpause vor „Also: Milch."
- **Loop-Auftakt:** „Na dann beiße ich mal wieder in die Chili und …" beiläufig-trocken, mit hörbarer Kunstpause vor „Chili brennt nicht." Die letzte Zeile („Also: Milch.") läuft direkt in den Auftakt zurück.
- **Betonung:** „**Chili**" und „**brennt nicht**" in Beat 1 und 11; „**nichts verbrennt**" trocken; „**Capsaicin**" klar; „**Hitzerezeptor**" und „**dreiundvierzig Grad**" betont; „**Verbrennung!**" als Alarm, „**Schutzalarm vor echter Hitze**" langsam und klar; „**glaubt an Feuer … schwitzt … rot**" mit Nachdruck; „**löst sich nicht in Wasser**" langsam; „**Fett und Eiweiß**" betont; „**72 Personen**" und „**sogar fettarme**" klar; „**eiskalt**" mit Lächeln; „**Also: Milch**" trocken-punktiert.
- **TTS-Stil-Prompt (Deutsch):**

```
Sprich wie ein trocken-humorvoller deutscher Besserwisser Ende 50: warme, sonore Baritonstimme, leicht schnurrig, selbstsicher und verschmitzt, mit einem Lächeln in der Stimme. Ruhiges Sprechtempo um 160 Wörter pro Minute, klare Artikulation, keine Werbe- oder Nachrichtenstimme, keine Übertreibung, kein Lachen. Betone die Schlüsselwörter „Chili", „brennt nicht", „Capsaicin", „Schmerz", „Milch" und „eiskalt" klar; mache kurze, bewusste Pausen vor den Pointen. Die letzte Zeile „Also: Milch." langsam, tiefer und bestimmt sprechen.
```

- **Aussprache-Hinweise:** „Capsaicin" auf Deutsch (Kap-sa-i-zin, Betonung auf -zin oder -i), „dreiundvierzig" nicht verschlucken, „fettarme" klar, „eiskalt" mit langem ei. Nach dem Voice-Take: Captions prüfen („Capsaicin", „dreiundvierzig", „fettarme", „eiskalt", „Scharfstoff" müssen korrekt erkannt sein).

---

## 6. Plattform-Packaging

### YouTube Shorts

**Titel (max. 100 Zeichen; sichtbar ~40–60; Hook + Keyword vorn):**
1. **`Capsaicin: Warum Chili brennt, obwohl sie nicht heiß ist`** (56 Zeichen) — **Empfohlen**
2. `Chili brennt nicht: Warum dein Gehirn Feuer denkt` (49)
3. `Warum Milch besser gegen Chili hilft als Wasser` (46)

**Beschreibung:**
```
Chili brennt nicht. Dein Gehirn glaubt das nur. 🌶️🥛
„Na dann beiße ich mal wieder in die Chili und …" – und der Mund steht in Flammen, obwohl die Chili gar nicht heiß ist. Warum? Der Scharfstoff Capsaicin passt in den Hitzerezeptor deiner Zunge – TRPV1, der normalerweise erst ab etwa 43 °C Alarm schlägt (Caterina et al. 1997, Nature; Nobelpreis für Medizin 2021). Der Rezeptor meldet deinem Gehirn „Verbrennung!" – du fühlst Schmerz, den Schutzalarm vor echter Hitze, und dein Körper reagiert mit Schwitzen und roten Wangen. Obwohl nichts verbrennt.

Trick: Milch statt Wasser – am besten eiskalt. Capsaicin löst sich schlecht in Wasser (es verteilt sich eher), während Fett und Milch-Eiweiße es binden und wegspülen. In einem Test mit 72 Personen schlug Milch das Wasser – sogar fettarme (Nolden, Lenart & Hayes 2019). Große Übersichten zeigen: Fett, Eiweiß und Kälte wirken zusammen (Gaiser & Hayes 2023, 2024) – und ein 2026er Studie fand, dass Molkenprotein Capsaicin bindet und die Schärfe um bis zu ~23 % senkt (Jia et al. 2026). Ehrlich eingeordnet: Der genaue Mechanismus ist noch nicht vollständig geklärt; reine Proteinlösungen allein waren in einer Studie nicht besser als Wasser (Gøkhan et al. 2024).

Quellen:
• Caterina, M. J. et al. (1997), Nature 389, 816–824 – https://doi.org/10.1038/39807
• Nobel Prize in Physiology or Medicine 2021 – Advanced information – https://www.nobelprize.org/prizes/medicine/2021/advanced-information/
• Basbaum, A. I. et al. (2009), Cell 139(2), 267–284 – https://doi.org/10.1016/j.cell.2009.09.029
• Romanovsky, A. A. et al. (2009), Pharmacological Reviews 61(3), 228–261 – https://doi.org/10.1124/pr.109.001263
• Nolden, A. A., Lenart, G. & Hayes, J. E. (2019), Physiology & Behavior 208, 112557 – https://doi.org/10.1016/j.physbeh.2019.05.018
• Gaiser, J. & Hayes, J. E. (2023), Food Quality and Preference 112, 105041 – https://doi.org/10.1016/j.foodqual.2023.105041
• Gaiser, J. & Hayes, J. E. (2024), Journal of Food Science 89(8), 5091–5100 – https://doi.org/10.1111/1750-3841.17221
• Gøkhan, et al. (2024), Journal of Sensory Studies – https://doi.org/10.1111/joss.12921
• Jia, et al. (2026), Journal of the Science of Food and Agriculture 106(14), 8824–8832 – https://doi.org/10.1002/jsfa.70892
• Andrade, A. C. M. et al. (2026), International Journal of Molecular Sciences 27(16), 7099 – https://doi.org/10.3390/ijms27167099

Wissens-Walter – der wahre Grund hinter deinem Alltag. Neue Folge jeden Tag.
#WissensWalter #Capsaicin #Chili #Milch #Wissen #Shorts
```

**Tags (YouTube, ≤500 Zeichen gesamt):** `Wissens-Walter`, `Capsaicin`, `Chili`, `scharfes Essen`, `warum brennt Chili`, `Milch gegen Chili`, `TRPV1`, `Schärfe`, `Chemie`, `Alltagswissen`, `Wissen`, `Shorts`, `Wissenswalter`, `Küchenwissen`

### TikTok
**Caption:**
```
Chili brennt nicht. Dein Gehirn glaubt das nur. 🌶️
Capsaicin aktiviert denselben Rezeptor wie Hitze – deshalb brennt es, obwohl nichts heiß ist.
Trick: Milch statt Wasser – eiskalt. 🥛
Wissens-Walter · Der wahre Grund #003
#wissenswertes #chili #milch #chemie #wissen
```
- 3–5 Keyword-Hashtags, kein #fyp/#viral. „Capsaicin" kommt gesprochen, im Bild (Caption) und in der Caption vor (Triple Mention).
- **KI-Kennzeichnung:** AIGC-Schalter an (`aiGenerated: true` im Upload-Tool).

### Instagram Reels
**Caption:**
```
Chili brennt nicht. Dein Gehirn glaubt das nur. 🌶️
Capsaicin dockt an denselben Rezeptor wie Hitze – deshalb fühlt sich Chili wie Feuer an, obwohl deine Zunge heil bleibt.
Trick: Milch statt Wasser – eiskalt. 🥛
Schick das dem, der bei Chili immer Wasser trinkt. 😄
#wissen #chili #capsaicin #milch #wissenswalter
```
- **Max. 5 Hashtags** (Instagram-Cap seit Dez 2025). KI-Kennzeichnung „KI-generierte Inhalte" setzen (`isAiGenerated: true`).

---

## 7. Thumbnail-/Cover-Frame-Anweisung

- **Empfohlener Cover-Frame:** **~0:01,0–1,3 s (S01)** — Walter am Retro-Küchentisch mit Chili am Mund, Zeigefinger erhoben, Gedankenblase mit Gehirn + Warnflämmchen.
- **Cover-Overlay (separat in Remotion/Upload-Tool setzen, nicht ins KI-Bild):** Zweizeilig, fett, obere Bildhälfte: `CHILI BRENNT` / `NICHT.` (Tomatenrot auf Creme-Block, Ink-Kontur) — oder kürzer `KEIN FEUER` als Label. Keine Captions, kein kleiner Text im Cover.
- **Format:** 9:16, 2160×3840. Wichtige Elemente (Gesicht, Moustache, Brille, Chili, Gedankenblase, Schrift) im mittleren Quadrat; Kontrast Creme + Tomatenrot + Senfgelb.
- **Grid-Test:** In 120 px Breite müssen „CHILI BRENNT NICHT" bzw. „KEIN FEUER" und Walters Gesicht erkennbar sein.

---

## 8. Produktionsnotizen

### 8.1 Was aus Episode 001/002 übernommen wird
- Pipeline 1:1: `ww-plan-from-content.mjs` → `episode:check` → `episode:prompts` → `shotgen.mjs` (Gemini CDP, `SHOT_REFS_MAX=2`) → `contact` → `ww-contact-preview` → Picks → `episode:voice` → `episode:captions` (Whisper) → `episode:timeline` → `episode:build` → `upload.md`/`work/upload.json`.
- Look + Character-Refs aus `content/bible/look.md` + `content/bible/walter/` (unverändert).
- Stimme Rainer Dubois (`1R5QO3JCMyxptmE5d2S1`), `eleven_v4`, 1 Take, danach Normalisierung mit `--max-pause 0.35 --atempo ~1.0`.
- True-Loop-Regel (hart): S01 `zoomIn` öffnet bei Scale 1,0; `episode:timeline` hängt 0,8 s Loop-Back auf `picked/01.png` an (49,2–50,0 s, nach dem Sprachende); letzte Zeile „Also: Milch." → Auftakt „Na dann beiße ich mal wieder in die Chili und …"; Musikbett als nahtloser Crossfade-Loop in Episodenlänge (50,0 s), kein Fade-out, kein Klick, kein Dead Air.
- Animation v2 aus 002 (weiche Loop-Überblendung, `AmbientLayer`, Caption-Wort-Pop, SFX-Scale-Punch) läuft automatisch mit — 0 zusätzliche KI-Credits.

### 8.2 Was neu ist
1. **Thema komplett neu** (Chili/Capsaicin statt Vergessen/Absichtsgedächtnis; der v1-Entwurf wurde am 2026-12-22 vom User verworfen).
2. **Länge:** 50,0 s (130 Wörter) — zwischen 001 (45 s) und 002 (51 s), unter der 55-s-Grenze.
3. **Loop-Seam-Sound:** `sizzle` (aus der Library, bereits im SFX-Ordner) + `ding` (aus `episodes/002-…/work/audio/sfx/ding.mp3` kopiert) in S01 und S11 identisch. Weitere Cues: `fire-whoosh` (S02, Library), `pencil-tick` (S04/S09, aus 002 kopiert), `ice-clink` (S10, neuer ElevenLabs-SFX-Cue: kurzes Eiswürfel-Klirren im Glas, 0,45 s, 48 kHz stereo, Peak −3,2 dBFS). **User-Feedback 2026-12-22 (Cut-Review):** `flood` (Wassersound in S07, ~26,6–30,6 s) entfernt — S07 läuft nur mit Musikbett.
4. **Musikbett:** Das für 003 neu generierte ElevenLabs-Music-Instrumental (`eleven_music_v2_5`, 52,0 s Master, Flow `hmXy3QkJcsGn0HbF69qQ`, Session `rzB2SnrnI8WHKS8Dn77p`, Generation `wBfxfG6d6h6Lko2TCWFj`, 450 Credits ≈ 0,09 USD) hatte im Master einen ~10 s langen Fade-out am Ende; als 50,0-s-Loop (`atempo=0.96` + 1,5-s-Crossfade) fiel dadurch der Loop-Bereich (46–50 s) stark ab (Peak −33 dBFS, RMS ≈ −46 dBFS im Final) → Bad für die Loop-Naht. **Fix ohne neue Credits:** `retro-groove.mp3` aus Episode 001 (getesteter nahtloser 45,0-s-Loop, −18,4 LUFS) per `-stream_loop` auf 51,5 s verlängert und mit 1,5-s-Crossfade auf **50,0 s** geschnitten (`work/audio/music/retro-groove.mp3`, −18,7 LUFS, voller Pegel am Ende). Der 003-Master bleibt als Reserve (`master-raw.mp3`); `retro-groove-chili.mp3` (alter fehlerhafter Loop) ist nicht mehr referenziert. `musicGainDb: -21`. **Hinweis:** Jede ElevenLabs-Nutzung (Musik, Voice, SFX) nur nach ausdrücklicher User-Freigabe — 2026-12-22 vom User eingeschärft.
5. **Kein Tada/Boing:** Nach dem Soundschnitt-Feedback zu 002 bleiben `tada` und `spring-boing` draußen; S03/S05/S06/S08 laufen bewusst nur mit Musikbett.
6. **Bild-Herkunft S11:** S01–S10 via Gemini Web (`shotgen.mjs`, Nano Banana 3, `SHOT_REFS_MAX=2`, 1512×2688). **S11** wurde wegen erreichtem Gemini-Tageslimit über ElevenLabs `creative_generate_image` mit Modell `gemini-nano-banana-3` (2K, 9:16) und drei Referenzen (01-front, 02-erklaert, S01-Raw 01a als Kompositionsreferenz) erzeugt — Flow `NpiER0BbkfqvJ3Y2CXFB`, Session `ii2EQjJV5dkxCG0xl1lO`, Generation `vxCry5RQGMCLKu5BFtyD`, 1 Bild, 381,78 Credits (≈ 0,08 USD), dann auf 1512×2688 PNG gebracht (`raw/11a.png`). **Wichtig:** ElevenLabs-Nutzung (Bild, Voice, SFX, Musik) künftig nur mit ausdrücklicher User-Freigabe (User-Vorgabe 2026-12-22); S11 kann nach Wunsch nach dem Gemini-Reset neu generiert werden.
7. **Skript v3 (User-Feedback 2026-12-22):** v2 erklärte nicht, was mit dem Schmerz passiert / warum wir ihn fühlen. v3 ergänzt die Kette: Capsaicin öffnet den Hitzerezeptor (sonst erst ab 43 °C) → Rezeptor meldet „Verbrennung!" → Gehirn glaubt an Feuer → **Schmerz = Schutzalarm vor echter Hitze** → Körper reagiert (Schwitzen, rote Wangen). „Scharf ist kein Geschmack" entfällt als eigener Beat, Wasser/Milch/Studie bleiben; 50,0 s / 130 Wörter.

### 8.3 Geschätzter Aufwand
Recherche/Skript 30–45 min · 11 Shot-Prompts 15 min · Bildgenerierung 1 Option/Shot 30–60 min Maschinenzeit · Kontaktbogen + Picks 10 min · Voice-Take 10 min · Captions/Timeline/Build 10–20 min · Cut-Review 10 min · Upload-Sheet 15 min.

---

## 9. Erfolgsmetriken & Entscheidungsregel für die nächste Episode

> Vor Veröffentlichung in `work/success.json` festschreiben; nach 7 Tagen mit echten Zahlen berichten — Ziele werden nicht nachträglich gesenkt. Baselines Stand 2026-12-22: 001 = 140 YT-Views / 7 Likes / 3 Kommentare nach ~40 h, IG-Reel 108 Views; 002 = 32 YT-Views / 1 Like / 1 Kommentar nach ~20 h, IG-Reel 2–3 Views (Totalausfall); Kanal 3 Abos, 0 IG-Follower.

### 9.1 Messpunkte
| Zeitpunkt | Was messen | Wozu |
|---|---|---|
| **30–60 min** | YouTube Views / „Stayed to watch"; IG-Reel Views | Erster Test-Pool: expandiert es? |
| **24–72 h** | Views, Watchtime/APV, Likes, Shares, Saves, Kommentare | Frühindikatoren; Vergleich mit 001 bei gleichem Alter |
| **7 Tage** | Vergleich gegen 001 (140+ Views) und 002 (32+ Views) zum gleichen Zeitpunkt | SCALE/ITERATE/KILL nach Abschnitt 6 der Format-Strategie |

### 9.2 Urteil nach 7 Tagen (Vorschlag, vor Veröffentlichung bestätigen)
- **SCALE-Signal:** YouTube ≥ 2× Folge 001 zum gleichen Zeitpunkt (also deutlich über 300 Views) ODER Likes/Views ≥ 5 % und gestagte Shares/Kommentare über Baseline; IG-Reel > 108 Views (001).
- **ITERATE:** Reichweite solide, aber Completion/APV unter Baseline → Hook/erste 2 s prüfen.
- **KILL-Episode:** klar unter Baseline (z. B. < 50 % von 001 zum gleichen Zeitpunkt) und kein Kommentar-/Share-Signal → Thema/Hook für 004 neu prüfen (Kanal-Kill erst nach 4 Wochen/12 Folgen).
- **IG-Sonderregel:** Bei erneut < 10 Views zuerst Distributionsdiagnose (Reel-Status im IG-Prof-Dashboard, Upload-Zeit, Abstand zwischen Posts), keine Themen-Änderung nur wegen IG.

### 9.3 Ursachenregel
- Viele Views, wenig Watchtime → Hook/erste 2 s oder Beat 3–4 zu erklärlastig; Mechanismus straffen.
- Gute Watchtime, wenige Shares → Payoff/Trick nicht teilbar genug; Kommentarfrage schärfen („Wie scharf isst du? 🌶️").
- Kommentare fragen nach Milch-Alternativen → in angepinntem Kommentar ehrlich nennen (Joghurt/Eis mit Fett, kalte Getränke; Zucker hilft etwas, Wasser am wenigsten).

---

## 10. Offene Punkte vor G1/G2

- [ ] **G1 (menschlich):** Hook-Variante A + Skript + Faktencheck freigeben (oder Änderungen nennen).
- [ ] G2: Shot-Prompts generieren, Kontaktbogen bauen, alle 11 Shots picken (01a–11a → `picked/01..11.png`); S01/S11-Komposition auf Loop-Naht prüfen.
- [ ] G3: Voice-Take (Rainer Dubois, 1 Take) + Normalisierung; Captions prüfen.
- [x] Musikbett 50,0 s (`retro-groove.mp3` aus 001-Loop, −18,7 LUFS) + SFX: `ice-clink` per ElevenLabs SFX (8,33 Credits ≈ 0,002 USD), `ding`/`pencil-tick` aus 002 kopiert; `sizzle`/`fire-whoosh` aus Library; `flood` auf User-Feedback entfernt; `SOURCES.md` ergänzt; Loop-Seam geprüft.
- [ ] G4: `final.mp4` bauen (50,0 s, 1080×1920, 30 fps, −14 LUFS ± 1, TP ≤ −1 dBTP, QA ok), True Loop verifizieren (Frame 0 vs. letzter Frame SSIM > 0,99; Audio-Naht).
- [ ] G5: `upload.md` + `work/upload.json` fertigstellen (Titel, Beschreibung, Tags, Cover, angepinnter Kommentar) und nach Freigabe veröffentlichen; IG-Upload zeitlich versetzt (nicht am selben Tag wie ein anderes Reel).

---

## 11. Quellen

**Recherche durchgeführt am 2026-12-22 (WebSearch/WebFetch).** Jede Kernaussage stützt sich auf mindestens 3 unabhängige Quellen; wo eine Quelle nur ein Review oder eine Experten-Einordnung ist, ist das gekennzeichnet. 2025/2026-Quellen wurden im Dezember 2026 abgerufen.

| Nr. | Quelle | Art / Datum | Kernaussagen | URL / DOI |
|---|---|---|---|---|
| 1 | Caterina, M. J., Schumacher, M. A., Tominaga, M., Rosen, T. A., Levine, J. D. & Julius, D. (1997). The capsaicin receptor: a heat-activated ion channel in the pain pathway. *Nature*, 389(6653), 816–824. | Peer-Review, Primärstudie | Capsaicin aktiviert selektiv sensorische Nozizeptoren; kloniert den Capsaicin-Rezeptor (VR1/TRPV1), einen Ionenkanal, der auch durch noxische Hitze (Schwelle ~43 °C) aktiviert wird; Capsaicin löst Brennschmerz aus. | https://doi.org/10.1038/39807 · PMID 9349813 |
| 2 | Nobel Prize Outreach (2021). The Nobel Prize in Physiology or Medicine 2021 – Advanced information (David Julius, Ardem Patapoutian). | Nobelpreis-Überblick | TRPV1 als Hitzerezeptor (~43 °C) und Capsaicin-Ziel; Schmerz-/Thermorezeption; gustatorisches Schwitzen und Vasodilatation als Reaktion auf Capsaicin. | https://www.nobelprize.org/prizes/medicine/2021/advanced-information/ |
| 3 | Basbaum, A. I., Bautista, D. M., Scherrer, G. & Julius, D. (2009). Cellular and molecular mechanisms of pain. *Cell*, 139(2), 267–284. | Peer-Review-Übersicht | Nozizeptoren und TRPV1 (Aktivierung ab ~43 °C, Sensibilisierung); Capsaicin und Hitze teilen denselben Rezeptor; Schmerzleitung über Trigeminus/Spinalganglien. | https://doi.org/10.1016/j.cell.2009.09.029 |
| 4 | Andrade, A. C. M., Felix, F. A., Brauchi, S. & Benso, B. (2026). Capsaicin for Orofacial Pain Management: Systematic Review and Meta-Analysis. *International Journal of Molecular Sciences*, 27(16), 7099. | Peer-Review, 2026 | TRPV1 als liganden-gesteuerter Kanal für noxische Hitze und Entzündungsschmerz in Aδ-/C-Fasern; Capsaicin löst initial Brennen aus, danach Desensibilisierung. | https://doi.org/10.3390/ijms27167099 · PMID 42653103 |
| 5 | Science Focus (HKUST) – „Understand Spiciness: A Pain but Not a Taste". | Wissenschafts-Kommunikation | Schärfe ist kein Grundgeschmack, sondern Chemästhesie/Schmerz über Trigeminusrezeptoren; Capsaicin aktiviert TRPV1. | https://sciencefocus.hkust.edu.hk/node/125 |
| 6 | Romanovsky, A. A., Almeida, M. C., Garami, A., Steiner, A. A., Norman, M. H., Morrison, S. F., Nakamura, K., Burmeister, J. J. & Nosek, T. M. (2009). The transient receptor potential vanilloid-1 channel in thermoregulation: a thermosensor it is not. *Pharmacological Reviews*, 61(3), 228–261. | Peer-Review-Übersicht | Capsaicin/TRPV1 beeinflusst Thermoregulation: Wärmeverlust-/Schwitzreaktionen, aber auch Thermogenese; einfache „Klimaanlage"-Erzählung ist zu simpel. | https://doi.org/10.1124/pr.109.001263 |
| 7 | Nolden, A. A., Lenart, G. & Hayes, J. E. (2019). Putting out the fire – Efficacy of common beverages in reducing oral burn from capsaicin. *Physiology & Behavior*, 208, 112557. | Peer-Review, N = 72 | 7 Getränke gegen Capsaicin-Brennen getestet: fettarme Milch, Vollmilch und Kool-Aid übertrafen Wasser signifikant; fettarme ≈ Vollmilch; Wasser/Selters am wenigsten wirksam. | https://doi.org/10.1016/j.physbeh.2019.05.018 · PMID 31121171 |
| 8 | Gaiser, J. & Hayes, J. E. (2024). Fat, protein, and temperature each contribute to reductions in capsaicin oral burn. *Journal of Food Science*, 89(8), 5091–5100. | Peer-Review, 2024 | Fett, Eiweiß und niedrige Temperatur senken den Capsaicin-Burn jeweils mit; Eiscreme und Lassi (kalt + Fett + Eiweiß) am wirksamsten unter den getesteten Palate Cleansern; warmes Wasser am schlechtesten. | https://doi.org/10.1111/1750-3841.17221 · PMID 38955775 |
| 9 | Gaiser, J. & Hayes, J. E. (2023). More than fat – Proteins in dairy and plant milks contribute to the reduction of oral burn from capsaicin. *Food Quality and Preference*, 112, 105041. | Peer-Review, 2023 | Proteine in Milch (und Sojamilch) tragen zur Reduktion bei; hochproteinhaltige Vollmilch am wirksamsten; Fett allein erklärt den Effekt nicht. | https://doi.org/10.1016/j.foodqual.2023.105041 |
| 10 | Gøkhan, et al. (2024). Do milk proteins relieve capsaicin-induced burning sensation in the oral cavity? *Journal of Sensory Studies*. | Peer-Review, 2024 | Gegenbefund/Nuance: 5-%-Casein- und Molkenproteinlösungen allein waren nicht besser als Leitungswasser; Fett + Protein + ggf. Zucker/Kälte wirken zusammen. | https://doi.org/10.1111/joss.12921 |
| 11 | Jia, J., Fang, Y., Qiao, Z., Zhang, L., Li, H. & Ma, C. (2026). Molecular mechanisms of whey protein in inhibiting oral pungency perception: insights from sensory evaluation, multispectral techniques and molecular simulations. *Journal of the Science of Food and Agriculture*, 106(14), 8824–8832. | Peer-Review, 2026 | Molkenprotein (β-Lactoglobulin) bindet Capsaicin in einer hydrophoben Tasche; Schärfe um bis zu 23,39 % reduziert; Komplex stabiler als CAP–TRPV1 in der Simulation. | https://doi.org/10.1002/jsfa.70892 |

**Ältere Klassiker / Einordnung:** Der Tür-Effekt (Folge 001) und die Ohrwurm-Literatur (Folge 002) sind für diese Folge nicht relevant; der v1-Entwurf zum Absichtsgedächtnis wurde verworfen.

**2025/2026-Gegenprüfung (explizit):** Der TRPV1-Mechanismus ist etablierter Forschungsstand und 2021 mit dem Nobelpreis gewürdigt; 2026 bestätigt ihn ein systematisches Review [4]. Beim Milch-Trick ist die Lage differenziert und wird im Video/Beschreibung ehrlich dargestellt: Milch schlägt Wasser klar [7][8][9], 2026 wird ein konkreter Bindungsmechanismus für Molkenprotein beschrieben [11], aber reine Proteinlösungen allein reichten in [10] nicht aus — deshalb „Fett und Eiweiß" plus „eiskalt" (Kälte) und keine Garantie-Aussage.

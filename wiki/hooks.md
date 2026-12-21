---
type: Workflow Rule
title: Hook-Recherche und Hook-Bau
description: Wie Pumper Papst den Hook der ersten 1–3 Sekunden recherchiert und baut — View-Analyse Predigt 004, Hook-Muster und Trendwörter 2026, Newsjacking-Regeln und Checkliste vor G1.
tags: [factory, hook, script, research, trends]
sources:
  - id: ep001-spoken
    resource: repo:channels/pumper-papst/episodes/001-die-arche-des-bizeps/spoken.md
  - id: ep004-spoken
    resource: repo:channels/pumper-papst/episodes/004-broses-und-die-10-kraftakte-teil-2/spoken.md
  - id: avoid-rule
    resource: repo:channels/pumper-papst/docs/wiki/rules/avoid.md
  - id: yt-recap-de-2026
    resource: https://blog.youtube/intl/de-de/creator-and-artist-stories/youtube-recap-deutschland-2026/
  - id: google-trends-de
    resource: https://trends.google.com/trending/rss?geo=DE
generated:
  by: claude-code/deepseek-flash
  at: "2026-12-18T08:05:00Z"
status: draft
---

# Hook-Recherche und Hook-Bau

Menschliches Feedback vom 2026-12-18 (Originalwortlaut):

> „analyze views for the newest thing. I believe we need a stronger hook at the
> start this is important so we should throw it into our ffactory. the hook
> should be something researched like a trend of words for youtube or
> something. Maybe news that are viral"

Der Hook ist die erste Sprechzeile, der erste Bildtext, der erste Shot und die
erste Zeile der Caption. Er entscheidet in den ersten 1–3 Sekunden, ob
weitergescrollt wird. Er wird deshalb **vor** dem Skript recherchiert und gebaut
— nicht als Nachgedanke. Die Lessons leben im Wiki, nicht im Skill.

## Datenlage: Predigt 004 (Stand 2026-12-18, 07:50 UTC)

Frisch über `collectDashboard()` geholt (`src/stats/collect.ts`), alle
Plattformen:

| Predigt | Alter | YT Views | YT Views/h | YT Likes | IG Views | IG Views/h | IG Shares | IG Likes | TikTok Views | TikTok Likes |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 001 Arche | 190,4 h | 182 | 0,96 | 7 (3,8 %) | 1056 | 22,8 | 33 (3,1 %) | 18 | 245 | 15 (6,1 %) |
| 002 Kreatin | 88,6 h | 52 | 0,59 | 4 (7,7 %) | 194 | 4,2 | 2 (1,0 %) | 4 | 236 | 18 (7,6 %) |
| 003 Kraftakte | 47,5 h | 59 | 1,24 | 4 (6,8 %) | 204 | 4,4 | 10 (4,9 %) | 3 | 231 | 14 (6,1 %) |
| **004 Spritze** | **15,6 h** | **24** | **1,54** | **1 (4,2 %)** | **98** | **6,3** | **0 (0,0 %)** | **3** | **253** | **5 (2,0 %)** |

Befunde:

- **004 ist noch frisch (15,5 h) und nicht „abgestürzt".** Auf YouTube ist die
  Startgeschwindigkeit sogar die höchste bisher (1,54 Views/h vs. 0,96–1,24).
  Instagram liegt mit 6,3 Views/h über 002/003 (je ~4,3), aber weit unter dem
  001-Ausreißer (22,8, 1056 Views, 33 Shares).
- **Das Problem ist Engagement, nicht Reichweite.** TikTok verteilt an alle
  vier Videos fast identisch (~231–253 Views, kleiner Test-Pool). 004 hat mit
  2,0 % die schwächste Like-Rate (vorher 6,1–7,6 %). Auf Instagram hat 004
  bislang **0 Shares** — 001 hatte 33, 003 hatte 10. Shares sind der stärkste
  Verteilungshebel; Likes/Shares zeigen, ob der Hook neugierig macht und hält.
- **Der 001-Hook ist der einzige direkte Gottesspruch als erste Zeile:**
  „Gott sprach zu Noah: ‚Noah. Pump mir eine Arche.'" — direkte Rede, Name,
  absurder Befehl, 8 Wörter. Derselbe Satz steht in Caption, Titel-Nähe und
  Beschreibung. Er ist der Ausreißer nach oben.
- **004 startet mit einem Bericht statt mit einem Bruch:** „Sein Volk betete
  eine goldene Spritze an." — „Sein" ohne Vorgänger, kein Name, keine direkte
  Rede, kein Konflikt in Sekunde 1. Die Caption beginnt ebenso erklärend
  („In Fitland betet das Volk eine goldene Spritze an: …"). Der erste Bildtext
  („DIE HEILIGE SPRITZE.") ist stark, aber die Sprechzeile erklärt statt zu
  provozieren. Der eigentliche Knall-Satz kommt erst in Shot 4 („Das ist ein
  falscher Gott.").
- **Einordnung:** Kleine Stichprobe (n = 4), 004 ist erst 15,5 h alt, und 001
  kann durch frühe Shares/Algorithmus verstärkt worden sein. Das ist kein
  Beweis, sondern ein starkes Signal: Hook früh auf direkte Rede / Konsequenz /
  Konflikt umbauen.

**Messlücke:** YouTube-Analytics („Stayed to watch" / Retention) ist mit dem
aktuellen Token nicht abrufbar — `youtube.force-ssl` liefert bei
`youtubeanalytics.googleapis.com` HTTP 403 (`insufficientPermissions`). Für
echte Hook-Messung braucht es `yt-analytics.readonly` oder einen Blick in
YouTube Studio. Bis dahin sind Likes, Shares und Kommentare die Ersatzsignale.

## Was die Recherche sagt (Stand Dezember 2026)

- **Die Entscheidung fällt in 1,5–3 Sekunden.** YouTube misst offiziell
  „Stayed to watch" (Anteil, der über die ersten Sekunden hinaus bleibt);
  Creator-Studien nennen 70–90 % als gute Werte, unter 60 % als schwach
  (inoffiziell, aber konsistent über Quellen). Shorts laufen stumm — der erste
  Frame, die erste gesprochene Zeile und der erste Bildtext sind zusammen das
  Thumbnail.
- **Hook-Länge:** 3–10 Wörter auf dem Bildschirm, 10–14 Wörter gesprochen;
  genau eine Idee. **Gesprochener Text und Bildtext müssen dieselben Wörter
  sein.** Kein Gruß, kein „Also", kein Aufwärmen — Bewegung/Sprache ab Frame 0.
- **Drei Auslöser, mindestens zwei kombinieren:** Pattern Interrupt (Bild,
  Ton oder Behauptung überrascht), Neugierlücke (offene Schleife, deren
  Auflösung am Ende kommt), Social Proof / konkrete Zahl.
- **Was 2026 zieht:** direkte Rede/Zitat, Ergebnis zuerst („Result-first"),
  konträre Behauptung, Fehlerwarnung („Hör auf …"), konkrete unrunde Zahl,
  Vorher/Nachher, POV, „Niemand redet über …", Frage. **Was nicht mehr zieht:**
  Begrüßungen, „Hast du dich jemals gefragt …", „Lass mich erzählen …",
  Marketing-/KI-Sprech (revolutionär, Gamechanger, ultimativ, transformieren).
- **Newsjacking:** Das Fenster ist Stunden, nicht Tage. Nur echte, verifizierte
  und bereits sichtbar große Themen (< 24–48 h) aufgreifen; niemals Gerüchte,
  keine Clickbait-Namen. Für Pumper Papst gilt zusätzlich die
  [Vermeidungsregel](../channels/pumper-papst/docs/wiki/rules/avoid.md): keine Politik, keine Kriege/Katastrophen,
  keine Krankheiten, keine Angriffe auf echte Personen oder Religion.

### Trendwörter 2026 (Deutschland)

Jugendwort des Jahres 2026 ist **„Ragebait"** (PONS Langenscheidt,
10.10.2026; ~36,5 %), vor **„Peak"** (10/10, das Beste) und **„Crashout"**
(komplett ausrasten). Weitere Top-10-Begriffe: **67 / „Six Seven"** (Insider-
Ausruf ohne feste Bedeutung), **„Du bist gut genug"** (Songzeile/Meme),
**„Gute Käse"** (richtig gut), **„Süper"** (Arda-Saatçi-Meme), **„Schere"**
(mein Fehler), **„Digga"**, **„Macker"**.

**Brand-Fit-Filter:** Die Predigerstimme ist trocken, feierlich, biblisch — zu
viel Jugend-Slang bricht die Figur. Deshalb:

- **Grün:** „Peak" und „Crashout" passen als ironische Zuspitzung in Titel oder
  Caption (z. B. „Crashout im Gym", „Peak Predigt"). Nur pointiert, nicht in
  jede Zeile.
- **Gelb:** „Digga" / „Macker" höchstens in einer Caption, nie als Predigtwort.
- **Rot:** „Ragebait" nicht als echte Wut-Provokation (widerspricht
  [Was zu vermeiden ist](../channels/pumper-papst/docs/wiki/rules/avoid.md)); „67" hat keine Bedeutung und
  verwässert den Witz; „Du bist gut genug" passt nicht zu „Keine Pose. Nur
  Hingabe."

### Trendthemen Dezember 2026 (Deutschland)

Recherchiert am 2026-12-18 — **jede Episode neu prüfen**, Trends verfallen:

- **YouTube-Jahresrückblick Deutschland 2026:** Fußball-WM, Michael Jackson,
  KATSEYE, **Squishy** (Taba-Squishy-ASMR), GTA VI, Michael Olise, Poppy
  Playtime, Tom Holland, Arda Saatçi, Sachsen-Anhalt. Shorts-Treiber: KATSEYE-
  Tanztrend und Squishy-ASMR. → Für uns höchstens als Bild-/Format-Anleihe
  (z. B. „Squishy" als Kontrast zu hartem Eisen), nicht als Hauptthema.
- **Google-Jahresrückblick Deutschland 2026:** Fußball-WM, Ostsee-Wal „Timmy",
  Irankrieg, Handball-EM, GTA 6, Hantavirus, **67 / Six Seven**, Hitze, Claude,
  Christian Ulmen. → Überwiegend Rot (Politik/Krieg/Krankheit/echte Personen).
- **Google Trends Deutschland am 18.12.2026:** Weihnachtslieder /
  Weihnachtsmusik, ZDF Magazin Royale (Finale), Sport und Promis. → Nur der
  Weihnachts-/Advent-Kontext ist saisonal grün; der Rest ist Rot.
- **GymTok 2026:** „Bicep Trend" / „sleeper builds" (unscheinbar aussehen, dann
  Bizeps zeigen; Varianten mit Nicht-Enthüllung), „You Can Ask the Flowers"-
  Gym-Edit, „Diamond Gym Unc" / „El Wiro" / „to the hill". → Grün als
  Format-Anleihe: Der „Sleeper-Build"-Kontrast passt perfekt zu „Lappen →
  muskulöse Stirn".
- **Format-Trend Ende 2026:** **„Step into 2027"** — 7-Sekunden-Clip, in dem
  jemand „2026" anzündet, weggeht und „2027" in Feuerwerk erstrahlt (TikTok/
  Reels/Shorts, Höhepunkt in den letzten Dezemberwochen). → Grün für ein
  Jahreswechsel-Ende (z. B. Testo-Spritze verbrennen → 2027), wenn eine Episode
  vor Silvester erscheint.
- **Saisonal:** Weihnachtslieder/-musik, Advent, Jahresrückblick, Vorsätze
  („Neujahrs-Vorsatz: Beine trainieren"). Gut für Titel/Caption, nicht als
  gezwungener Skript-Witz.

### Newsjacking-Regeln für Pumper Papst

1. **Brand-Fit zuerst:** Passt die News in die Bibelparodie-Gym-Welt und zur
   Geschichte der Episode? Wenn nein: liegen lassen, auch wenn sie viral ist.
2. **Fenster:** Nur Themen der letzten 24–48 h, die schon groß sind; nach 48 h
   wirkt der Aufsprung wie ein Nachzügler.
3. **Verifizieren:** Mindestens zwei seriöse Quellen; keine Gerüchte, keine
   erfundenen Zitate, kein Clickbait mit echten Namen.
4. **Rote Linien:** Politik, Krieg, Krankheit, Tod, Katastrophen, Angriffe auf
   echte Personen oder Religion — siehe [Was zu vermeiden ist](../channels/pumper-papst/docs/wiki/rules/avoid.md).
5. **Immer als Predigt-Witz umbauen, nicht als Nachricht vorlesen:** Die News
   ist die Bühne, der Witz kommt aus unserer Welt (Broses, Rind, Kreatin,
   Petersilie, Beine, Wheymen).
6. **Quelle + Datum im Hook-Brief festhalten**, damit der Trend nachvollziehbar
   ist und nicht versehentlich wiederverwendet wird.

## Hook-Formeln für Pumper Papst

| Muster | Beispiel im Kanal | Warum es wirkt |
|---|---|---|
| **Direkter Gottesbefehl** (direkte Rede, Name, absurdes Verb) | „Gott sprach zu Noah: ‚Noah. Pump mir eine Arche.'" (001) | Stärkster Kanal-Hook: sofort absurd, sofort Konflikt, sofort unsere Welt |
| **Konsequenz / Ergebnis zuerst** | „Nach dem Testo sind ihnen die Muskeln geschmolzen." (005) | Schockbild in einem Satz, offene Frage „Wie kommen sie da raus?" |
| **Absurde Tat** | „Broses zog Kuscheltiere aus dem Lendenschurz." (004, Shot 5) | Bild ist stärker als die Erklärung — der Knall nach vorn ziehen |
| **Konträre Behauptung** | „Salat schrumpft den Bizeps." | Widerspruch als Neugierlücke |
| **Verbot / Fehlerwarnung** | „Wer Leg Day skippt, wird von Gott geskippt." | Regel + Drohung, aber nicht jede Folge als Opener abnutzen |
| **Neugierlücke** | „Was Gott wirklich auf den Berg schrieb." | Offene Schleife, Auflösung am Ende |
| **Konkrete Zahl** | „Zehn Gebote. Keins über Beine." | Unrunde/konkrete Zahl + Widerspruch |
| **Frage / POV** | „Was, wenn dein Bizeps eine Arche wäre?" | Direkte Ansprache, sofortiges Kopfkino |
| **Vorher / Nachher** | „Vorher Testo. Nachher Petersilie." | Kontrast, funktioniert mit Split-Screen oder erstem Schockbild |

Regeln für die Zeile:

- **Maximal 10 Wörter** im Bildtext, Sprechzeile identisch oder fast identisch.
- **Direkte Rede („Gott sprach: …", „Da sprach Broses: …") schlägt Bericht**
  („Sein Volk betete …").
- **Keine Vorgeschichte nötig:** Der Hook muss auch für jemanden funktionieren,
  der 001–004 nicht gesehen hat (kein „Sein Volk", kein „Wie zuvor").
- **Die Auflösung kommt erst am Ende** — der Hook verspricht genau das, was
  die Episode liefert.
- **Erster Ton = Witz des Hooks** (siehe [Sounddesign](/sound-design.md));
  erster Shot zeigt die These, nicht die Umgebung.

## Ablauf: Hook-Recherche vor dem Skript (Teil von G1)

Vor `script.md`/`spoken.md` und vor der G1-Präsentation:

1. **Frisch recherchieren (10–15 min):**
   - Google Trends Deutschland: `https://trends.google.com/trending/rss?geo=DE`
   - YouTube Deutschland: Trends/Shorts-Trends und Jahresrückblick
   - TikTok Creative Center / deutsche Trendwörter und GymTok-Memes
   - 1–2 seriöse News-Quellen auf virale Themen der letzten 24–48 h
   - eigene letzte Episoden: `collectDashboard()` bzw. Dashboard — Likes,
     Shares, Views/h der neuesten Folge prüfen
2. **Filtern:** Brand-Fit + Story-Treue. Frage: *Was ist der eine absurde,
   verbotene oder schockierende Moment dieser Episode?* Trend nur nehmen, wenn
   er diesen Moment schärft.
3. **Drei Hook-Zeilen schreiben** (verschiedene Muster, je ≤ 10 Wörter), die
   beste wählen und die Alternativen im Hook-Brief festhalten.
4. **Hook-Brief ausfüllen** (Kopiervorlage unten) — Datei
   `episodes/<id>-<slug>/work/hook.md`.
5. **Synchron umsetzen:** Zeile 1 in `spoken.md`, Shot 1 in `script.md`
   (Bild, Text, VO, Ton), erste Zeile der Captions in `upload.md` (Instagram +
   TikTok), erste Zeile der Beschreibung, erste Titeloption. Bildtext und
   Sprechtext angleichen.
6. **G1:** Dem Menschen Hook-Zeile, ersten Shot und ersten Sound zusammen
   zeigen; erst danach „script ok".

### Checkliste vor G1

- [ ] Erste 1–3 s: direkte Rede, Behauptung, Konsequenz oder absurde Tat — kein
      Gruß, keine Einleitung, keine Vorgeschichte.
- [ ] Bildtext ≤ 10 Wörter, eine Idee; Sprechtext nutzt dieselben Wörter.
- [ ] Ohne Ton lesbar (eingebrannte Captions, Text im ersten Shot).
- [ ] Offene Schleife: Das Versprechen wird am Ende eingelöst.
- [ ] Funktioniert auch ohne die vorherigen Predigten.
- [ ] Muster/Trend/News recherchiert und mit Datum + Quelle im Hook-Brief.
- [ ] Kein Widerspruch zu [Was zu vermeiden ist](../channels/pumper-papst/docs/wiki/rules/avoid.md).
- [ ] Kein bereits benutzter Hook-Auftakt (001–004 vergleichen).
- [ ] Erster Shot zeigt die These; erster Sound setzt den Witz.
- [ ] Caption beginnt mit dem Hook (nicht mit einer Zusammenfassung).

### Kopiervorlage Hook-Brief

```markdown
# Hook-Brief — Predigt <id>

- **Titel/Arbeitstitel:**
- **Der eine absurde/verbotene/schockierende Moment:**
- **Recherche am:** <YYYY-MM-DD>
- **Trend/News/Quelle:** <URL + was dort stand> (oder „evergreen")
- **Muster:** <Gottesbefehl / Konsequenz / absurde Tat / konträr / Zahl / …>
- **Hook-Zeile (gesprochen):**
- **Hook-Bildtext (identisch, ≤ 10 Wörter):**
- **Erster Shot (Bild):**
- **Erster Sound:**
- **Warum bleibt man bis zum Ende? (Payoff):**
- **Verworfene Alternativen:**
  1. …
  2. …
- **Brand-Fit/Nicht dagegen:** <Vermeidungsregeln geprüft>
```

## Quellen der Recherche (2026-12-18)

- [YouTube Jahresrückblick Deutschland 2026](https://blog.youtube/intl/de-de/creator-and-artist-stories/youtube-recap-deutschland-2026/)
- [Google Trends Deutschland (RSS)](https://trends.google.com/trending/rss?geo=DE)
- [Google-Jahresrückblick 2026 Deutschland (Tageblatt/dpa)](https://www.tageblatt.de/Nachrichten/Fussball-WM-Ostsee-Wal-und-Irankrieg-bei-Google-vorn-795102.html)
- [Jugendwort 2026 „Ragebait" (SWP)](https://www.swp.de/panorama/ragebait-jugendwort-2026-crashout-peak-67-79554562.html)
- [Hook-Formeln für Kurzvideos (Zella)](https://zellahq.com/de/blog/best-hooks-for-short-form-video/)
- [24 Hook-Muster (FastClip)](https://fastclips.app/de/learn/hooks-for-clips)
- [TikTok-Hooks 2026 (OpusClip)](https://www.opus.pro/de-de/blog/tiktok-hooks-hijacking-algorithm-2026)
- [YouTube-Shorts-Retention (Shortimize)](https://www.shortimize.com/blog/youtube-shorts-retention-rate)
- [YouTube-Shorts-Algorithmus 2026 (Vidpal)](https://www.vidpal.ai/blog/how-the-youtube-shorts-algorithm-works-2026)
- [Bicep Trend (Know Your Meme)](https://knowyourmeme.com/memes/bicep-trend)
- [„You Can Ask the Flowers" Gym Edit (Know Your Meme)](https://knowyourmeme.com/memes/you-can-ask-the-flowers-gym-edit)
- [„Step into 2027" Trend (NextReel)](https://nextreel.ai/blog/step-into-2027-reels-mit-ki-erstellen)
- [Newsjacking-Playbook (Vavoza)](https://vavoza.com/uber-eats-nutella-space-delivery-trend-news-jacking-guide/)

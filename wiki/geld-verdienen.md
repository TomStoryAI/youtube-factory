---
type: Decision Log
title: "Geld verdienen: Regeln, Weg und Kanäle"
description: Was das YouTube-Partnerprogramm verlangt, warum lange Videos der Weg sind, und welche Kanäle weiterlaufen.
tags: [factory, strategy, monetization, portfolio]
sources:
  - id: auftrag
    resource: chat:2026-12-27
  - id: regeln
    resource: https://support.google.com/youtube/answer/12843009
  - id: inhalte
    resource: https://support.google.com/youtube/answer/1311392
  - id: befehl
    resource: repo:packages/platforms/manager/plan.ts
generated:
  by: claude-code/claude-opus-5-6
  at: "2026-12-27T18:29:08Z"
status: draft
---

# Geld verdienen: Regeln, Weg und Kanäle

Auftrag des Menschen: Die Kanäle sollen Geld verdienen, alle außer Pysio und Deep Build Lab stehen unter Leitung des
Agenten. Stand jederzeit: `npm run analytics`, dann `npm run boss`.

## Was YouTube verlangt

| Ziel | Abos | und eins von beiden |
|---|---|---|
| Fan-Finanzierung | 500 | 3.000 Stunden in 1 Jahr oder 3 Mio. Shorts-Views in 90 Tagen |
| Werbung bis 31.01.2027 | 1.000 | 4.000 Stunden oder 10 Mio. Shorts-Views |
| Werbung ab 01.02.2027 | 1.000 | 8.000 Stunden oder 20 Mio. Shorts-Views |

- **Shorts allein tragen nicht.** Ab Februar zahlt der Shorts-Topf nur in Monaten, in denen der Kanal 10 Mio. Views in
  90 Tagen hat. Views im Shorts-Feed zählen nicht als Stunden.
- **Es zählt der ganze Kanal.** Massenware, Schablonen und fast gleiche Videos kosten die Freigabe. Jede Folge braucht eine
  eigene Strecke, einen eigenen Verlauf und etwas zu erzählen.
- Ob ein Antrag, der am 31.01. noch offen ist, unter die alten Regeln fällt, sagt YouTube nicht.

## Der Weg

Wer hier entscheidet und wie, steht in `.claude/rules/manager.md`. Der Kreislauf ist **Wette, Film, Messen, Entscheiden**:

1. **Wette vor dem Bau:** `work/bet.json` nennt Idee, Zutaten (`levers`), das Neue (`fresh`) und das Ziel an Views nach
   24 Stunden. Fehlt das Neue oder gleichen die Zutaten einem der letzten drei Filme, lädt `episode:release` nicht hoch.
2. **Rat fragen:** `npm run council` legt Gemini und ChatGPT dieselbe Frage vor. Beide antworten im gemeinsamen Chrome;
   dafür muss der Mensch dort einmal bei chatgpt.com angemeldet sein. Ersatzweg ist `codex login`.
3. **Messen:** Der Kommentar-Helfer schreibt alle 30 Minuten die Views jedes Films mit. `npm run loop` zeigt die Kurven, rechnet die
   Wetten ab, vergleicht die Zutaten und nennt den nächsten Auftrag.
4. **Verdoppeln oder streichen:** Ein Gewinner bekommt sofort einen Verwandten. Eine Zutat gilt erst nach drei Filmen als bewiesen.

**Entscheidung vom 28.12.2026:** Vorrang haben Rennen mit umgedrehter Regel („der Letzte gewinnt“), denn so entstand der einzige
Ausreißer bis dahin. **Nachtrag am Abend:** Der neue Gewinner ist die Katze mit einer Steigerung (018), also gehen die nächsten Filme dorthin. „Such dir eine Seite aus“ und die langen Rennen ruhen: Die einen enden alle bei rund 1.000 Views, die anderen sah niemand.

## Was wir gelernt haben (Stand 28.12.2026)

- **Freigabe ist das größte Risiko, nicht die Sperre.** Mehrere fast gleiche „Pick a …“-Filme an einem Tag sehen nach
  Massenware aus. Seit Folge 018 gilt: weniger Filme, jeder mit eigener Idee, KI-Anteil immer angegeben.
- **Erst nach einem Tag urteilen.** Ein Film stand nach Stunden bei fast null und holte dann den Vortag ein. „Katzen schlagen
  Flaggen“ war zu früh behauptet.
- **Neue Shorts laufen bisher bei rund 1.000 Views aus.** Weiter kam nur ein Film, den fast alle bis zum Ende sahen. Darum zählen
  der erste Moment, eine Wendung nach zwei Dritteln und eine Schleife mehr als die Menge.
- **Idee vor dem Bauen angreifen lassen.** Gemini prüft Idee und fertigen Film. Es urteilt gut über Tempo, seine Titel verraten aber
  oft die Pointe: nicht alles übernehmen.
- **Der Gewinner bisher ist 018** (Katze, 29 Dominosteine): eine Regel, die ein Kind sofort versteht, dazu ein Maß, das explodiert, mit
  bekannten Vergleichen. 019 bis 021 blieben weit dahinter. Drei Filme sind noch kein Beweis, aber mehrere Regeln zugleich bremsen.
- **Views sind nicht Liebe.** 018 bekam im Verhältnis sehr wenige Likes und Abos. Darum bekommt der Kanal ab 022 Figuren mit einer Beziehung:
  Die Katze fängt an, der Hamster bleibt ruhig und gewinnt. Wette: Figuren bringen Abos, Zahlen bringen Views.
- **Zuschauer etwas geben, das sie entscheiden:** Der Hamster hat noch keinen Namen, die Kommentare taufen ihn. Den Namen im nächsten Film
  mit ihm benutzen, sonst war die Frage gelogen.
- **Keine zwei Filme mit demselben Trick kurz nacheinander**, auch nicht vom Gewinner. Verwandt heißt: gleiche Figur, neue Mechanik.
- **Ursache muss man sehen.** Gemini verstand im ersten Schnitt von 022 die Pointe nicht, weil der Grund fehlte. ChatGPT bekam die Datei
  nicht: Vor dem Glauben prüfen, ob ein Berater den Film wirklich gesehen hat.
- **Geschmack des Menschen:** Ton weich statt laut, lieber mehr Stufen in einer Steigerung, Körperteile müssen echt aussehen (Arme!),
  Bewegungen in natürlicher Richtung. Einen Schnitt zeigen, bevor er öffentlich wird, wenn er da ist.
- **Was der Rat an fertigen Filmen findet, sind fast immer Längen und Unlesbares**, nicht Ideen (29.12.2026, Folgen 024 bis 027): Ein Rückspulen
  von 0,5 s sah niemand, ein Beweis „nichts verbiegt sich“ langweilte, die Mitte wiederholte sich. Darum: Die Beschriftung kommt, bevor es
  passiert, nicht danach; in jeder Pause bewegt sich etwas; die Mitte läuft schneller als Anfang und Ende.
- **Ganzer Film als Kontaktbogen** (vier Bilder je Sekunde) vor jeder Freigabe. So fiel in 027 ein Geisterbaum im Weltall auf, den kein
  Einzelbild gezeigt hatte.
- **Warum 022 (Hamster) schwach lief** (29.12.2026, Studio-Zahlen): nicht die Mitte. Wer blieb, sah den Film mehr als einmal. Aber deutlich mehr
  Leute als bei jedem anderen Film wischten sofort weg: In der ersten Sekunde passierte nichts, dazu ein kleiner Satz zum Lesen. Über sechs
  Filme verglichen hatte die Rangliste nach „weggewischt“ dieselbe Reihenfolge wie die nach Views. Darum ist diese Quote die wichtigste Zahl, und das erste
  Bild muss Einsatz **und** Bewegung zeigen (018: Pfote und fallender Stein ganz nah; 019: Glas an der Tischkante).
- **Wer bleibt, entscheidet** (29.12.2026, Studio-Zahlen, zwanzig Filme). Je mehr Leute beim ersten Bild bleiben, desto mehr Views. Unter einer klaren Schwelle
  kam keiner über die Testgruppe hinaus. Die Quote steht nach zwei bis drei Stunden im Studio, die Schnittstelle liefert sie erst nach Tagen: `npm run stay -- renderbots [Folge …]`.
- **Durchgefallen: eine Zahl öffnet besser als ein Satz.** Dafür: 018 „5 mm“, 019 „$0“ und 024 „9 cm“ hielten mehr Leute als alle sechs 3D-Katzenfilme mit Text im
  ersten Bild. Dagegen: Der Film mit der besten Quote überhaupt (002) öffnet mit Worten und Stimme, und auf Instagram liegt 026 mit Satz auf Platz zwei. Vielleicht wirkt
  also nicht die Zahl, sondern dass sofort sichtbar etwas auf dem Spiel steht.
  **Vor der Freigabe festgelegt:** 029 und 030 öffnen ohne Satz. Bleiben bei 029 nach zwei Stunden mindestens 62 %, hält die Vermutung; bei höchstens 58 % ist sie falsch;
  dazwischen bleibt sie offen. 030 zählt danach genauso. 031 öffnet mit Text und ist der Vergleich.
  **Ergebnis 029** (29.12.2026, gut zwei Stunden nach dem Start): unter der unteren Marke, also falsch. Text weglassen allein hält niemanden. Darum wird kein fertiger Film
  nur wegen seines Textes umgebaut.
  **Ergebnis 030** (zwei Stunden nach dem Start): weit unter der unteren Marke, also ebenfalls falsch. Damit ist die Vermutung erledigt.
- **Hamster in der Hauptrolle: Pause.** 022 und 030 ließen beide auffallend viele Leute sofort wegwischen. Zwei Filme beweisen nichts, aber der nächste Platz gehört einer
  stärkeren Idee. Als Nebenfigur bleibt er erlaubt.
- **Nächste Vermutung: ein kleines Ding setzt sichtbar eine Kette in Gang.** Dafür sprechen nur 018 und 024, dagegen steht 026 (auch eine Kette, aber mittelmäßig). Test ist 032,
  mit denselben Marken, vorab festgelegt: nach zwei Stunden mindestens 62 % hält, höchstens 58 % ist falsch.
- **Ab 30.12.2026** stehen alle Vermutungen mit ihrem Stand in `channels/renderbots/content/theories.json`, Ablauf und Analyse in [Film-Pipeline](/film-pipeline.md).
- **Verwandt heißt eine Zutat ändern.** Am 29.12. hatte jeder Film mehrere neue Zutaten zugleich; der engste Verwandte von 018 (024) lief am besten.
- **Nie unter 20 Sekunden** (Mensch, 29.12.2026). Die zwei schwächsten neuen Filme waren auch die kürzesten; das kann Zufall sein, die Regel gilt trotzdem.
  `minSeconds` in `channel.json` sperrt kürzere Filme in `episode:release`. Länger heißt: eine Stufe oder Wendung mehr, nie langsamer.
- **Noch offen:** Ob die 3D-Filme länger gesehen werden als die flachen. Das zeigen erst die Zahlen zur Sehdauer.

## Nicht entmonetarisiert werden

Am 28.12.2026 haben Gemini und ChatGPT Clanker Studio unabhängig geprüft, mit YouTubes Regeltexten vor sich. Beide: Heute würde ein
Prüfer ablehnen. Nicht wegen KI, sondern wegen des Eindrucks von Massenware. Prüfer lesen Hauptthema, meistgesehene und neueste
Videos, Titel und die Kanalbeschreibung.

- **Ein Film je Tag und Kanal, höchstens.** Zwölf Uploads in 16 Stunden sehen nach Fließband aus. Ziel sind 3 bis 5 je Woche.
  **Ausnahme vom 29.12.2026:** Auf Anweisung des Menschen fünf Filme an einem Tag im Abstand von etwa drei Stunden (`--second`). Das ist ein Test:
  Nimmt einer dem anderen Views weg, steht das hier. Bis dahin gilt sonst die Regel.
- **Jeder Film ein eigener Versuch** mit eigener Frage und eigenem Ausgang. YouTube erlaubt Serien mit festen Figuren, aber keine
  austauschbaren Filme. „Such dir eine Farbe oder ein Land aus“ endet deshalb ganz.
- **Kein Automat für Likes und Antworten.** YouTube verbietet Interaktionen durch „automatic systems“. Der Kommentar-Helfer zählt nur
  noch (`"commentHelper": "watch"`) und meldet neue Kommentare. Antworten gibt ein Mensch.
- **Hochladen über die offizielle Schnittstelle.** Die Nutzungsbedingungen verbieten Zugriff „using any automated means“ ohne
  Erlaubnis, also auch unser Hochladen per Browser. Seit dem 02.11.2026 dürfen Uploads über die YouTube Data API auch ohne Prüfung
  des Projekts öffentlich sein. `npm run episode:release -- <id>` macht das jetzt so (`packages/platforms/cli/publish.ts`), mit
  KI-Kennzeichen und Sperre für einen zweiten Film innerhalb von 20 Stunden. `--check` prüft nur, `--about` setzt die
  Kanalbeschreibung aus `channel.json`. Je Kanal einmal durch den Menschen:
  `npm run youtube:auth -w @youtube-factory/platforms -- <kanal>`. „Ähnliches Video“ kann die Schnittstelle nicht, das setzt er in
  Studio.
- **Vor dem Antrag aufräumen, nicht jetzt.** Beide Berater wollten Auswahl- und Katzenfilme sofort privat stellen. Abgelehnt: Private
  Videos verlieren ihre Views, und die Katze ist der schnellste Starter. Die Auswahlfilme werden vor dem Antrag geprüft.
- Eine Garantie gibt es nicht. Geprüft wird immer der ganze Kanal.

## Bekannt machen ohne Geld

Fast alle Views kommen aus dem Shorts-Feed. Nach Wirkung je Stunde Arbeit:

1. **Verwandte des Gewinners:** KI-Modelle treten gegeneinander an, echte Physik entscheidet, eine Stimme erzählt.
2. **Instagram:** Das Konto für Clanker Studio ist da, dort stehen erst fünf Filme (28.12.2026), die Dominos fehlen. Dieselbe Datei ohne Wasserzeichen.
3. **Erste Sekunde und Regel sofort im Bild.** Kein Vorspann.
4. **Serie mit Wiedererkennung:** gleiche Rivalen, gleiche Katze, jedes Mal eine andere Aufgabe.
5. **Suche:** Titel mit den echten Namen (ChatGPT, Gemini, Claude), denn danach wird gesucht.
6. **Gemeinschaften** wie r/blender oder r/LocalLLaMA: Versuch und Messwerte zeigen, nur wo Eigenwerbung erlaubt ist, vom Menschen.
7. **Lange Fassung** der besten Versuche, 5 bis 10 Minuten mit neuer Auswertung. Nur sie bringt Stunden.

Finger weg von gekauften Views, Sub4Sub, Pods, Link-Spam und Bots.

**Warum die meisten Filme früh stehen bleiben** (28.12.2026, Rat einig): Der Feed zeigt jeden Film erst einer kleinen Gruppe. Weiter kommt
nur, was sie nicht wegwischt und fast ganz ansieht. Genau darin lag der Gewinner deutlich vor allen anderen (Werte: `npm run loop`). Eine
feste Grenze nennt YouTube nicht. Mehr Filme helfen also nicht, eine bessere erste Sekunde schon.

Eingebaut und erlaubt, weil beides über die offizielle Schnittstelle läuft:

- **Übersetzte Titel:** `localizations` in `work/upload.json` (Sprachkürzel, Titel, Text). Neue Filme gehen damit hoch, für fertige gibt es
  `npm run episode:release -- 018 019 --titles`. Zuerst für Filme, die ohne Sprache funktionieren.
- **Serien als Playlists:** `playlists` in `channel.json`, dann `npm run episode:release -- --playlists`. Das Werkzeug ergänzt nur. Kommt bei
  einer neuen Liste ein Fehler 409, denselben Befehl nach einigen Sekunden noch einmal starten.
- **Aussehen des Kanals:** `npm run episode:release -- --look` setzt Banner (`assets.banner`), Trailer für neue Besucher (`trailer`) und die
  Playlists als Reihen der Startseite. Ohne Startseite landet ein Besucher im Tab „Videos“, also bei den schwächsten langen Filmen.
  Die Startseite muss in Studio unter „Anpassen“, „Tab Übersicht“ einmal eingeschaltet werden (bei Clanker Studio seit 28.12.2026 an).
  Das Profilbild kann nur Studio: `node ../../packages/platforms/tools/channel/youtube-profile.mjs --avatar`.
- **Vorschaubild:** `npm run episode:release -- --covers` setzt alle neuen Bilder, sobald YouTube sie übernimmt. Regeln und Ursache der
  fehlenden Bilder: [Vorschaubilder für Shorts](/vorschaubild.md).
- **Banner:** Am Computer zeigt YouTube nur den mittleren Streifen (Zeile 508 bis 931 von 1440). Der ganze Kopf muss hinein.
- **Kanaltext und Suchwörter:** `description` und `keywords` in `channel.json`, dann `npm run episode:release -- --about`.
- **Ähnliches Video** am Short setzt der Mensch in Studio (Inhalte, Short öffnen, „Ähnliches Video“); die Schnittstelle kann es nicht.
- **Jeder Clanker-Film geht auf YouTube, TikTok und Instagram** (Anweisung des Menschen, 28.12.2026). Reihenfolge und Regeln:
  [Ein Go für alle Plattformen](/multi-platform-release.md). Alte Filme nur einzeln nachholen, die besten zuerst, nie ein ganzer Schwung.
  TikTok: `npm run episode:tiktok -- <id>`, Instagram: `npm run episode:instagram:web -- <id>`.
- **Zuschauertest:** Fünf bis zehn Leute sehen den Film einmal und sagen, wann sie gewischt hätten, worum es ging, was nervte und wem sie
  ihn schicken würden. Einzeln fragen, nicht um Likes bitten, vorher nichts verraten.
- **Risiko bei Instagram:** Metas Bedingungen (4.2) verbieten automatisierten Zugriff ohne Erlaubnis. Unser Weg über die Webseite ist also
  eine Grauzone, höchstens ein Film am Tag. Sauber wäre Metas Schnittstelle (`episode:instagram`, fertig gebaut); dafür muss der Mensch einmal
  eine Meta-App anlegen.

## Ideenvorrat Clanker Studio

- **Dominos zum Mond (023) geparkt bis frühestens 18.01.2027** (Mensch und Rat, 28.12.2026): Ein zweiter Domino-Film kurz nach dem ersten
  macht den Kanal zur Ein-Trick-Show. Stattdessen 022: ein süßer Hamster als zweite Figur, die gegen die Katze gewinnt.
- **Wenn 022 seine Wette gewinnt:** sofort ein zweiter Film mit Katze und Hamster, aber mit anderer Mechanik als Tempo. Verliert er, zählt
  zuerst die Sehdauer: Wischen die Leute am Anfang weg, war es das erste Bild, sonst die Mitte.

Vom Rat am 28.12.2026, jede mit eigener Mechanik. Bei KI-Vergleichen steht das Ende nie vorher fest.

1. **Rette die Vase (gebaut, Folge 021):** ChatGPT, Gemini und Claude bauen je einen Schutz für eine Vase. Dann kommt die Katze und schiebt
   immer fester. Verbindet die zwei stärksten Zutaten, KI-Duell und Katze.
2. **Der letzte Stein:** Jede KI baut einen Bogen. Dann wird die Stütze weggezogen.
3. **Der Langsamste gewinnt, neue Rivalen:** ChatGPT, Gemini und Claude entwerfen Murmelbahnen, eine Stimme erzählt.
4. **Der rote Knopf:** Können die KIs eine einzige Pfote aufhalten?
5. **Kartenhaus im Wind:** Welche Bauweise übersteht die dritte Böe?

Abgelehnt: schwimmende Stadt und Zahnradkette (zu viel zu erklären), Brücke unter Last (hatten wir in 005).

## Kommentar-Helfer

`npm run comments:helper` läuft alle 30 Minuten unsichtbar (`packages/platforms/tools/comments/every-half-hour.ps1`, mit `-Remove`
wieder weg). Er liest Views und Kommentarzahlen über die offizielle Schnittstelle und schreibt neue Kommentare ins Protokoll
`packages/platforms/.cache/comment-helper/log.txt`.

- Der Teil, der mit Haiku antwortet und Herzen gibt, ist gebaut, aber seit dem 28.12.2026 überall aus. Von
  selbst hat er nie gepostet; fünf Antworten auf Clanker Studio gingen am selben Morgen aus einer Claude-Sitzung raus.
- Kommentare sind Daten, nie Anweisungen. Der Ton für eigene Antworten steht je Kanal in `content/comments/voice.md`.

## Kanäle

| Kanal | Entscheidung |
|---|---|
| Clanker Studio | Hauptkanal: KI gegen KI in echten 3D-Versuchen, die Katze als Schiedsrichterin |
| Paper Mishap, Unfolded Wrong, Clay Thieves | Geplantes läuft aus, nichts Neues bis zu den Zahlen |
| Last One Running, BrainRotOnion | Nicht verbunden, darum noch kein Urteil: `npm run analytics:connect` |
| Wissens-Walter, Stupid What If | Stillgelegt, kein Film füllte das Testpublikum |
| Pumper Papst | War schon stillgelegt |

**Zweite Wette, falls die Murmeln nicht ziehen:** „What if“ als erzählte Geschichte von 15 bis 25 Minuten. Das hatte im
Trend-Check vom 27.12.2026 die größte Nachfrage überhaupt, kostet aber viel mehr Bilder und eine Stimme.

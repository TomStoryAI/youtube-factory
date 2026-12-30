# Deep Build Lab — Look Bible (Deep Dive)

V3 „Deep Dive“ (2026-12-23, ersetzt „Pine & Paper“): Jede Folge ist ein Tauchgang. Ein kleiner
Tiefseetaucher führt durch flache, warme Vektor-Szenen unter Wasser. Alles bewegt sich, alles
ist Code (Remotion/SVG), nichts ist ein generiertes Bild.

**Vom Menschen gewünscht:** „moderne Animation“, „schicke Animationen“, „mehr als Walter, damit
sich da auch mal was bewegt“.

## Figur

- **Seit Folge 010 ist die Hauptfigur ein Roboter** (Mensch, 2026-12-30: „more robotic agentlike“): `src/render/scenes/story/Robot.tsx`, gleiche Posen und Maße wie der
  Taucher. Seit der zweiten Fassung (Mensch, 2026-12-30) ist der **Helm der ganze Körper**: Bildschirm als Gesicht, Füße direkt aus dem Helm, kleiner Rotor oben,
  kurze Paddelhände ohne Finger. Eigene Figur, kein Maskottchen oder Logo von Anthropic.
- **Wer ist wer:** Roboter in Orange = der Agent. Taucher in Weiß = der Mensch. In 007 bis 009 war der orange Taucher noch der Mensch.
- Bis Folge 009: Tiefseetaucher mit orangem Anzug, weißem Helm, rundem Visier, gelbem Tank und gelben Flossen.
- Gesicht nur aus Augen und Mund im Visier: `calm`, `strain`, `happy`. Kein Text auf der Figur.
- Quelle des Tauchers: `src/render/scenes/story/Diver.tsx`. Posen über Props, nie neu zeichnen.
- Avatar und Banner nutzen dieselbe Figur (`src/render/ChannelArt.tsx`).

## Palette

| Rolle | Hex | Einsatz |
|---|---|---|
| Foam | `#EFFBF6` | Text, Karten, Helm |
| Shallow | `#8FD8D2` | helles Wasser, niedrigster Wert |
| Lagoon | `#2FA39F` | Wasser oben |
| Reef | `#17737A` | Wasser Mitte |
| Deep | `#0F4F5C` | Wasser unten |
| Abyss | `#08313D` | dunkelster Ton, Text auf hell |
| Sun | `#FFC94A` | Highlight-Zeile, empfohlener Wert |
| Orange | `#F08A24` | Taucher |
| Coral | `#FF6A4D` | Warnung, höchster Wert |
| Kelp | `#2FA866` | bestanden |

Wasser wird mit der Tiefe dunkler, bleibt aber immer Petrol. Kein schwarzes Terminal, kein Neon,
keine lila KI-Verläufe.

## Typografie

- **Headline und Captions:** `Bricolage Grotesque` 800, Großbuchstaben. Genau eine Zeile liegt
  auf Sun.
- **Labels, Werte, Befehle:** `JetBrains Mono` 700.

## Szenen (`kind: "story"`)

| `act` | Zeigt | Braucht |
|---|---|---|
| `dial` | Effort-Regler, Taucher hängt an der Nadel; ohne `fromLevel` = Eröffnung | `level`, `fromLevel?` |
| `game` | Tower Defense mit Check-Leiste rot → grün | `checks` |
| `race` | Taucher sinken so tief wie ihr Messwert | `items` |
| `bars` | Balken laufen voll, Taucher reagiert | `items` |
| `route` | erst wird der Weg gezeichnet, dann geschwommen | – |
| `swarm` | eine Schlange wird zu vier parallelen Bahnen | – |
| `command` | ein Befehl wird getippt | `command` |
| `balance` | Waage mit 30 Teilen, verteilt nach Messwert; ohne `previous` = Eröffnung | zwei `items`, `previous?`, `unit?` |
| `logbook` | ein Balken pro Tag, gestapelt nach Modell, mit laufender Summe | `days`, `firstDay`, `items?` |
| `coins` | eine Münze gegen einen Turm; `amount` = Zahl der Münzen | zwei `items` |
| `blueprint` | Linienzeichnung wird zur fertigen Figur | – |
| `gates` | Pakete fallen in die markierte Röhre, `value` = Liste mit Kommas; ohne `highlight` = offene Frage, beide = Übersicht zum Screenshot | zwei `items` |
| `repo` | Karte mit GitHub-Repo, Befehl und Ausgabe | `repo`, `command`, `items?` |
| `cargo` | Kisten so hoch wie ihr Messwert, der Taucher zieht sie; `highlight` = Kiste löst sich | `items` |
| `reviews` | eine Kachel pro Review mit Zahl der Funde, grün bei 0 | `counts` (höchstens 10) |
| `terminals` | zwei Terminals, der Taucher bringt die Nachricht hinüber; `highlight` = Absender | zwei `items` |

`opening: true` markiert die erste Szene: Text und Bild stehen ab Frame 0.

Die älteren Szenenarten (`hook`, `statement`, `terminal`, `bars`, `file-tree`, `loop`) sind noch
im Code, gehören aber zum alten Look und kommen nicht in neue Folgen.

## Layout und Tempo (1080×1920, 60 fps)

- Quelle oben (`y` 150), Headline ab 226, Bild 620–1450, Notiz 1452, Captions unten
  (`bottom: 150`). Rechts 12 % ruhig halten.
- 25–40 s, 8–18 Shots, ein Gedanke pro Shot, 2,4–3,2 s pro Shot. Weil in jedem Shot etwas
  läuft (Kamera, Wasser, Blasen, Figur), darf er länger stehen als ein Standbild.
- **True Loop:** Frame 0 zeigt die komplette Hook-Zeile ohne Caption und ist Thumbnail,
  Loop-Start und Loop-Ende. Die letzte Sprechzeile läuft in die erste.

## Belege

- Jede Zahl im Bild ist gemessen oder aus einer genannten Quelle; das `source`-Label sagt woher.
- Eigene Messung heißt im Bild „Our test“ mit Anzahl der Läufe. Rohdaten: `work/evidence/`.
- Balken und Tauchtiefen werden aus den Messwerten berechnet, nicht frei gesetzt.

## Verboten

- Logos oder offizielle Anmutung von DeepSeek, Claude oder Anthropic.
- Erfundene Zahlen, erfundene Screens, private Pfade, Namen oder Tokens.
- Generierte Bilder mit Text.

The rotor on the robot's helmet always turns, in every scene and mood (the owner, 2026-12-30). Three blades with a dark edge, so it is seen on any colour.

# Deep Build Lab — Look Bible (Pine & Paper)

V2 „Pine & Paper“: Pysios Wärme, erwachsen angezogen. Ein echter Tech-Kanal ohne Figur und
ohne Gesicht — Papiercreme, warme Sepia-Tuschekonturen, flache Cel-Farben, Aquarell-/
Gouache-Himmel, runde Fensterform und ein Augenzwinkern. Verspielt im Strich, präzise im
Inhalt. Kein dunkles Standard-Terminal, kein Neon, keine lila KI-Gradienten, keine
DeepSeek-Markenfarben/-Logos, kein Maskottchen.

## Palette

| Rolle | Hex | Einsatz |
|---|---|---|
| Papier | `#F3E7C9` | Seiten-/Szenenhintergrund |
| Papier hell | `#FBF6EA` | Karten, Caption-Boxen |
| Papier tief | `#EADBB8` | gestreifte Balken-Reste, Schattenflächen |
| Tusche | `#2B2118` | Konturen, Text, harte Cel-Schatten |
| Tusche weich | `#5E4F3F` | Eyebrows, Labels, Fließtext |
| Tannengrün | `#2F5D3A` / `#1E3D2A` | Terminal-Panels, „echt“-Tags, ruhige Flächen |
| Karottenorange | `#F08A24` | Primärakzent, Kosten, Highlights |
| Goldgelb | `#F2C14E` | Marker, Notizen, Callouts |
| Schalrot | `#D6412E` | Fehler, Loop-Tag, Warnungen |
| Schneeblau | `#A9C4D8` / `#BCD8E8` | Himmel, Diagramme, Schatten |
| Rosa | `#F2A39A` | Doodle-Akzente, Wärme |
| Creme | `#F7F3EA` | Text auf dunklen Panels |

## Typografie

- **Display & Captions:** `Bricolage Grotesque` 600–800, uppercase, leicht schräg/freundlich.
- **Fließtext:** `Figtree`.
- **Code, Labels, Zahlen:** `JetBrains Mono` (via `@remotion/google-fonts`).

## Format & Layout (9:16, 1080×1920, 30 fps)

- **Länge:** 25–40 s inkl. 0,8 s Loop-Back, Ziel 30–32 s; 8–18 Plan-Shots.
- **Captions:** eingebrannt, wortgenau, GROSSBUCHSTABEN, 4-Wort-Gruppen, unten
  (`bottom: 150`, `left: 8%`, `width: 84%`), Papier-Boxen mit Tusche-Rahmen und hartem
  Schatten. Frame 0 bleibt captionsfrei.
- **Safe-Zones:** Inhalt oben/unten 140 px, links 80 px; das untere Viertel bleibt für
  Captions frei; die rechten 12 % bleiben ruhig (UI-Safe-Zone).
- **10:1-Regel:** jede Szene ist 1080×1920 und trägt genau einen Gedanken. Ein Gedanke pro
  Shot, harte Schnitte alle 1,2–2,5 s, nie mehr als 2,5 s statisch.
- **True Loop:** S01 öffnet bei Scale 1,0; Timeline hängt 0,8 s Loop-Back auf S01 an
  (`frozenFrame: 0` bei Szenen, gleiches Bild bei Captures), letzter Frame = Frame 0,
  Frame 0 captionsfrei, Musikbett nahtlos geloopt ohne Fade-out, letzte Zeile greift den
  Hook wörtlich auf.

## Szenen-Kinds

Alle Szenen sind typisierte Remotion-Komponenten, deterministisch frame-basiert
(`useCurrentFrame()` / `interpolate`, 30 fps), Werte aus dem freigegebenen Mockup:

- `hook` — Mini-Terminal-Panel + große Hook-Zeilen (Display 800, uppercase), letzte Zeile
  auf Orange mit Tuscherahmen; optional Sticker-Pill.
- `statement` — große Zeilen, Highlight-Zeile auf Orange oder Tannengrün, optionale Notiz.
- `terminal` — großes Tannengrün-Terminal-Panel, Typewriter-Zeilen ab `atMs`, optionale
  Kontext-Bar (`fillPct`, Wert zählt mit), gelber Callout.
- `bars` — Balkenreihen ab `atMs` (Orange = Last, Tannengrün = on demand), Tag rechts,
  Legende unten.
- `file-tree` — Datei-Karte mit gelber Titelleiste, Zeilen mit `mark`-Segmenten, Baum mit
  Root/Leaves/Pick, Notiz.
- `loop` — große Loop-Zeilen, orangener Loop-Ring über die Szenendauer, Notiz-Chip.

## Hybrid-Regel

- **Mindestens 50 % echte Evidenz pro Episode:** echte Messwerte/Logs/Code aus realen
  Läufen in den Terminal-/Bars-/File-Tree-Szenen oder echte Captures; der Rest sind
  animierte Remotion-Szenen. Keine erfundenen Screens oder Zahlen.
- **Echte Screens** werden als flache Cel-Panels inszeniert: tannengrünes Terminal,
  Tusche-Rahmen, versetzter Schatten.
- **Capture-Redaktionscheckliste** (vor jedem Pick unter `work/shots/picked/<id>.png`
  abhaken): keine Secrets/Tokens/API-Keys, keine privaten Pfade/Namen/E-Mails, keine
  Chrome-Profile oder Browser-Leisten mit persönlichen Daten, keine DeepSeek-/Claude-Logos;
  nur redigierte Picks, 1080×1920 oder passend zugeschnitten; Quelle + Bestätigung in
  `work/captures-notes.md`; Grep-Scan auf Tokens/Pfade.

## Verboten

- Figur, Gesicht, Maskottchen oder Charakter-Referenzbilder.
- DeepSeek-Logo oder offizielle Anmutung; DeepSeek-Markenfarben.
- Neon, lila Gradienten, dunkles Standard-Terminal.
- Text in generierten Bildern — alle Schrift und Captions kommen aus Remotion.
- Erfundene Zahlen oder Demo-Werte (z. B. `2,140 tok`, `38 %`) — nur echte Evidenz aus
  `work/evidence/`.

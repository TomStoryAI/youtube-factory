# Pysio — Schlafzimmer-Szene komplett in Blender (Design)

**Auftrag (Nutzer, 2026-12-22):** Keine KI-gezeichneten Bilder mehr in diesem Projekt. Die Schlafzimmer-Szene
wird vollständig neu gebaut, alle Assets in Blender. Der Schneemann steht auf und geht die Treppe hoch. Der
Look soll ungefähr dem der Referenzbilder entsprechen.

## Entscheidungen

- **3D-Modelle mit gemaltem Look** statt ausgeschnittener Zeichnungen: Pysio lässt sich von jeder Seite
  zeigen, und eine Kamerafahrt durch Zimmer und Treppenhaus ist möglich.
- **Alles aus Skripten** (`tools/blender/`): Die `.blend` lässt sich jederzeit neu erzeugen, das Timing steht
  in Tabellen.
- **Referenzbilder nur als Stilvorlage**, kein Bild wird geladen.
- **Eine ruhige Einstellung ohne Schnitt**, 30,5 s, 1920×1080, 24 fps, ohne Ton.
- **Eigene Annahmen:** Pysio trägt den Schal schon im Bett. Karottensuche und Gedankenblasen der alten Fassung
  sind nicht enthalten; bestellt waren Aufstehen und Treppe. Keine Nase, und die Karotte guckt unter dem
  Kissen hervor, wie im Skript.

## Prüfung

- `test_scene.py`: keine Sprünge, Füße rutschen nicht, Stufen werden getroffen, Armlängen, Weg am Bett vorbei,
  keine Bilddateien.
- `qa.py`: Format, schwarze oder eingefrorene Bilder, Zucken.
- Über Look und Spiel entscheidet der Nutzer.

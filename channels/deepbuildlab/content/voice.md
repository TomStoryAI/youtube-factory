# Deep Build Lab — Voice Bible

**Status:** Stimme gewählt: Marcus (Mensch, 2026-12-23: „Nimm Marcus“).

## Zielprofil

- Synthetische ElevenLabs-Stimme, **Englisch**, energischer Tech-Erzähler ~165–180 Wpm.
- Klar, trocken-pointiert, kein Hype-Schreien, kein Lachen, kein Werbe-Ton.
- Model `eleven_v4`.
- **Nicht** die Pumper-Papst-Stimme „Elderbark“ (`2HmIg4yvRgcH2ZDgiwGz`).
- **Nicht** die Wissens-Walter-Stimme „Rainer Dubois“ (`1R5QO3JCMyxptmE5d2S1`).
- Startwerte: Stabilität mittel (~0,45), Style/Expressivität niedrig-mittel, Speaker-Boost an.
- Tempo 165–180 Wörter/Min (2,75–3,0 Wörter/s).

## TTS-Stil-Prompt (Englisch)

```
Speak like a sharp, friendly developer explaining something you just measured: confident,
clear, slightly dry, no hype, no shouting, no laugh. Steady pace around 170 words per minute,
crisp articulation, emphasize the key numbers and the final line a little slower and deeper.
```

Hinweis: `eleven_v4` liest keine Szenenbeschreibung — die Lieferung steuern Audio-Tags wie
`[confidently]`, `[dryly]`, `[explaining]`, `[slowly]`; der gesprochene Text bleibt identisch
mit `spoken.md`.

## Voice-ID

- Ausgewählte Voice-ID: `y0s2ExEMuum3muUnA6Zd` („Marcus - Bright, Upbeat and Clear“)
- Datum der Auswahl: 2026-12-23
- Charakter: junger Amerikaner, hell, energisch, klar
- Model: `eleven_v4`.

## Audition 2026-12-23 (Folge 001, gewählt: Marcus)

Drei Takes des ganzen Skripts, `eleven_v4`, je 295 Credits, gleiche Audio-Tags:

| Kandidat | Voice-ID | Länge | Typ |
|---|---|---|---|
| Haven Sands | `x8xv0H8Ako6Iw3cKXLoC` | 36,4 s | trocken, leicht sarkastisch |
| Marcus | `y0s2ExEMuum3muUnA6Zd` | 34,0 s | hell, energisch |
| Zara | `jqcCZkN6Knx8BJ5TBdYR` | 36,2 s | warm, locker |

Rohdateien lokal: `episodes/001-stop-running-opus-56-on-max/work/audio/vo/take-<name>.mp3`.

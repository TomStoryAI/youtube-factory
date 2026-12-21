# Wissens-Walter — Stimme (Voice Bible)

**Status:** gewählt (Gate G3, 2026-12-20) — **Rainer Dubois – Knowledge Transfer**. Vom User bestätigt (Hörprobe in der Audition; Lorenz Beck und andere vorher abgelehnt).
**Nicht** die Pumper-Papst-Stimme „Elderbark" (`2HmIg4yvRgcH2ZDgiwGz`) verwenden.

## Zielprofil

- Deutscher männlicher ElevenLabs-Voice, 50+, warmer Bariton, leicht schnurrig.
- Trocken-humorvoll, selbstsicher, verschmitzt — ein Besserwisser, den man mag.
- Kein Lachen, kein Schreien, kein Werbe-Ton, keine Nachrichtenstimme.
- Model `eleven_v4`; Startwerte: Stabilität mittel-hoch (~0,45), Style/Expressivität niedrig-mittel, Speaker-Boost an.
- Tempo 155–165 Wörter/Min (2,6–2,75 Wörter/s); nicht schneller als 175 Wörter/Min.

## TTS-Stil-Prompt (Deutsch)

```
Sprich wie ein trocken-humorvoller deutscher Besserwisser Ende 50: warme, sonore Baritonstimme, leicht schnurrig, selbstsicher und verschmitzt, mit einem Lächeln in der Stimme. Ruhiges Sprechtempo um 160 Wörter pro Minute, klare Artikulation, keine Werbe- oder Nachrichtenstimme, keine Übertreibung, kein Lachen. Betone die Schlüsselwörter klar; mache kurze, bewusste Pausen vor den Pointen. Die letzte Zeile langsam, tiefer und bestimmt sprechen.
```

## Voice-ID

- Ausgewählte Voice-ID: `1R5QO3JCMyxptmE5d2S1` (Rainer Dubois – Knowledge Transfer)
- Datum der Auswahl: 2026-12-20
- Charakter: tiefe, resonante Bass-Stimme mit Charakter; ruhig, selbstsicher und nachdenklich, für E-Learning/Erklärvideos/Doku. Passt zum Walross-Professor.
- Model: `eleven_v4`; Stabilität ~0,45, Style/Expressivität niedrig-mittel, Speaker-Boost an; Tempo 155–165 Wörter/Min.

## Episode 001 — Take (2026-12-20)

- **Voice:** Rainer Dubois – Knowledge Transfer (`1R5QO3JCMyxptmE5d2S1`), Model `eleven_v4`, `language_code: de`, `generations_count: 1`.
- **Flow:** `awbhLBEBh9gLmiiBf4ut` · Session `WqB0NiCA8DQKXKVYrlAd` · Generation `XIkhLe0CSZkyr1AMKUe0` (40,32 s roh, mit Loop-Auftakt „Na dann gehe ich mal wieder durch die Tür und …").
- **Sprechtext:** `episodes/001-tuereffekt-warum-du-alles-vergisst/spoken.md` (118 Wörter).
- **Stil-Prompt:** Als `eleven_v4`-Audio-Tags umgesetzt (`[casually]`, `[mischievously]`, `[warmly]`, `[curious]`, `[confidently]`, `[explaining]`, `[proudly]`, `[with a dry smile]`, `[brightly]`, `[slowly]`, `[deep voice]`), weil `eleven_v4` keine Szenenbeschreibung liest — die Tags steuern die Lieferung, der gesprochene Text bleibt identisch mit `spoken.md`.
- **Normalisierung:** `npm run episode:voice -- 001 --force --max-pause 0.35 --atempo 0.92` → `work/audio/vo/vo.mp3` 43,76 s (≈162 Wörter/Min), 48 kHz stereo.
- **Verworfen:** Der erste Test-Take mit Lorenz Beck (`ouunbG5xVVZXKLq4Cigw`) wurde vom User abgelehnt.

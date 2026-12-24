# Episode 007 — Warum sich nach dem Drehen die Welt weiterdreht (Produktionsseite)

**Folge 007** · 48,0 s inkl. 0,8 s Loop-Back · 10 Shots · 117 Wörter · Hook-Archetyp **Ergebnis
zuerst** („Dreh dich zehnmal. Die Welt dreht sich weiter.") · Loop: Kommando-Loop „Also: Dreh dich
zehnmal." → „Dreh dich zehnmal. Die Welt dreht sich weiter."
Mid-Century Motion (`kind: "walter"`, 9 neue Acts: `spinHook`, `canals`, `fluidLag`, `hairSignal`,
`stillSpinning`, `brainBelieves`, `eyeJerk`, `settleDial`, `fixPoint`).

## 1. Recherche & Quellen (Stand 2026-12-24, ≥ 3 Quellen pro Kernaussage)

| Kernaussage | Quellen | Einordnung |
|---|---|---|
| Drei Bogengänge im Innenohr, gefüllt mit Flüssigkeit (Endolymphe); Drehung bewegt die Flüssigkeit relativ zum Knochen und biegt die Cupula/Härchen → vestibuläres Signal | Angelaki & Cullen 2008 Annu Rev Neurosci 31, 125–150; Purves et al., Neuroscience 2. Aufl., Kap. „The Vestibular System" (NCBI Bookshelf); Maruta 2024 Front Neurol 15, 1426213 | Cupula ist ein reiner Drehbeschleunigungs-Sensor (keine Gravitation) |
| Nach dem Stopp dreht die Flüssigkeit weiter (Trägheit) → Ohr meldet weiter Drehung, obwohl der Körper steht; Gehirn folgt dem Ohr (Sinneskonflikt) | Angelaki & Cullen 2008; Maruta 2024; StatPearls Nystagmus Types (NBK539711) | „velocity storage": zentrales Arbeitsgedächtnis der Drehung |
| Augen zucken (Nystagmus): langsamer Drift + schnelle Rückstell-Sakkade | StatPearls Nystagmus Types; StatPearls VNG/ENG Testing; Angelaki & Cullen 2008 | peripherer Nystagmus wird durch visuelle Fixation unterdrückt |
| Zeitkonstanten: Flüssigkeit/Cupula/Nerv ~ 4–6 s (3–8 s je nach Quelle), zentrales/perzeptuelles Nachwirken ~ 10–20 s | Choi 2026 Res Vestib Sci 25(1) (Cupula/Nerv 4–6 s; VS-Modell τ 10,9 s); Maruta 2024 (peripher 3–6 s vs. Vestibular/perzeptuell 10–40 s); Corrado et al. 2025 J Neurophysiol (Nerv 4–8 s vs. Yaw 14–18 s) | Spannen variieren; Skript nennt „4–6 s" und „10–20 s" |
| Trick: Hinsetzen + Punkt fixieren beruhigt schneller; anhaltender Schwindel gehört zum Arzt | StatPearls Nystagmus Types / VNG (Fixationssuppression peripherer Nystagmus); allgemeine klinische Einordnung | Kein medizinischer Rat; Caveat im Skript + Beschreibung |

**Wording-Check:** „zehn bis zwanzig Sekunden" = unteres/mittleres Ende der berichteten zentralen
Zeitkonstanten (10–40 s bei Maruta 2024; ~11 s Modell bei Choi 2026). „4–6 s" = Cupula/Nerv
(Choi 2026; Maruta 2024 3–6 s). Keine Diagnose, keine BPPV-Aussage (eigenes Krankheitsbild).

## 2. Voice

- ElevenLabs MCP `creative_generate_speech`, Rainer Dubois (`1R5QO3JCMyxptmE5d2S1`), `eleven_v4`,
  1 Take, Flow `XlN1la1oyIDftPZnSN0R`, Generation `rlAWZpxUoV1Syjuryjcz`, Session
  `nUgXHHMXZcFVFWepZNU1`, 406,5 Credits (≈ 0,08 USD), raw 47,92 s.
- Prompt-Tags: `[dry]`, `[curious]` vor „Stoppst du plötzlich", `[warmly]` vor „Trick:", `[slowly] [deep voice]` vor der Schlusszeile.
- Normalisiert: `episode:voice -- 007 --force --max-pause 0.35 --atempo 1.02` → `vo.mp3` **46,88 s**.
- Captions: Whisper 117 Wörter / 48 Seiten, letzte 46,65 s.

## 3. Sound

8 neue CC0-Cues (Freesound, CC0 geprüft): `spin-whoosh`, `stop-thump`, `water-slosh`, `bubble-drift`,
`plink-signal`, `slosh-stop`, `pop-question`, `eye-snap`; wiederverwendet `ding` (S09) und
`clock-tick` (S08) aus 005. Kein ElevenLabs-SFX. Musikbett `retro-groove.mp3` (48,0 s Loop, −21 dB).
Quellen: `work/audio/sfx/SOURCES.md`.

## 4. Build & QA (2026-12-24)

`episode:timeline -- 007 --force` (Captions verankert: 0 / 3,53 / 7,78 / 12,28 / 15,45 / 20,12 /
25,53 / 29,85 / 36,86 / 43,85 / 47,20 + 0,80 s `10-loop` mit S01 `frozenFrame: 0`),
`episode:build -- 007 --force`, `qa -- 007` → **QA ok**, `final.mp4` **48,000 s, 1080×1920,
30 fps, 1440 Frames, 33,8 MB, True Loop SSIM 0,9923, −14,8 LUFS, TP −3,6 dBFS**.
YouTube-Upload geplant für **2026-12-26T18:00:00+01:00** (`work/upload.json`).

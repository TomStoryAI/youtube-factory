# Episode 006 — Warum Regen nach Erde riecht (Produktionsseite)

**Folge 006** · 48,0 s inkl. 0,8 s Loop-Back · 10 Shots · 117 Wörter · Hook-Archetyp **Mythen-Check**
(„Regen riecht nicht.") · Loop: Satz-Echo „Das war kein Regen." → „Regen riecht nicht."
Mid-Century Motion (`kind: "walter"`, 9 neue Acts: `rainHook`, `geosminSource`, `streptoSpores`,
`noseSpoon`, `rainDrop`, `bubbleBurst`, `dryOils`, `petrichorCard`, `scentMix`).

## 1. Recherche & Quellen (Stand 2026-12-24, ≥ 3 Quellen pro Kernaussage)

| Kernaussage | Quellen | Einordnung |
|---|---|---|
| Regen selbst riecht nicht; der Erdgeruch heißt Petrichor (1964 von Bear & Thomas geprägt: petra = Stein, ichor = Götterblut) | Bear & Thomas 1964 Nature 201, 993–995; Bear & Thomas 1965 Nature 207, 1415–1416; CSIRO-Rückblick | Pflanzenöle, die in Trockenzeiten abgesondert und von Ton/mineralischen Böden aufgenommen werden |
| Hauptakteur Geosmin stammt aus Boden-Bakterien (Actinomyceten, Streptomyces) | Gerber & Lechevalier 1965 Appl Microbiol 13(6), 935–938 (Geosmin-Name: ge = Erde, osme = Geruch); Becher et al. 2020 Nature Microbiology 5, 821–829 (Streptomyces produzieren Geosmin/2-MIB bei der Sporenbildung, locken Springschwänze zur Sporenverbreitung) | Geosmin + 2-MIB werden sporulationsabhängig gebildet |
| Menschliche Nase ist extrem empfindlich: 4–10 ng/L in Wasser (≈ ein Teelöffel in 200 Olympia-Schwimmbecken) | Ball et al. 2024 J Agric Food Chem 72(28), 15865–15874 (OR11A1 als einziger humaner Geosmin-Rezeptor von 616 Varianten; Schwelle 4–10 ng/L, zitiert nach refs 36,41–43); Polak & Provasi 1992 Chem Senses 17(1), 23–26 (Enantiomeren-Empfindlichkeit); Schüttler et al. 2026 Preprint (~9,5 pptv) | Schwellen variieren je Matrix/Methode |
| Regen schlägt den Duft hoch: Tropfen schließen Luftbläschen in porösem Boden ein; Bläschen platzen und schleudern Aerosole hoch | Joung & Buie 2015 Nature Communications 6, 6083 (600 Experimente, 28 Oberflächen, High-Speed-Kameras); Joung, Ge & Buie 2017 Nature Communications 8, 14668 (auch lebende Bodenbakterien als Bioaerosole) | Petrichor-Bezug: Aerosole tragen Bodenstoffe (Geosmin, Öle) |
| Ehrlich: Petrichor ist ein Gemisch – 58 VOCs (Terpene, Benzoide u. a.), je nach Boden/Trockenheit/Mikroben anders | Ghirardo et al. 2026 Global Change Biology 32(10), e71145 (Negev-Trockengradient, 58 VOCs, starker Anfangs-Burst, Ozon-/Aerosol-Potenzial); Schüttler et al. 2026 EGUsphere Preprint (Biokrusten: Geosmin & 2-MIB steigen nach Befeuchtung) | 2026-Gegenprüfung; Schüttler ist Preprint |
| 2026-Kontext: Klimawandel verändert Petrichor | Scientific American, 1.10.2026 „How climate change is altering petrichor" | Nur Hintergrund, nicht im Skript |

**Wording-Check:** „vier Nanogramm pro Liter" = unteres Ende des Bereichs 4–10 ng/L (Ball et al. 2024;
Beschreibung nennt den Bereich). „Über 50 Duftstoffe" = 58 VOCs (Ghirardo et al. 2026). Keine
Aussage zur Evolution der Nase im Skript (nicht belegt). Vor-Re-gen-Ozon nicht im Skript (Quellenlage
dünner als der Boden-Aerosol-Pfad).

## 2. Voice

- ElevenLabs MCP `creative_generate_speech`, Rainer Dubois (`1R5QO3JCMyxptmE5d2S1`), `eleven_v4`,
  1 Take, Flow `dkEUeQqubakq5eYJCbwB`, Generation `8pDFclFvOs1sgh4ApsgO`, Session
  `t6d7I9kGXzdckuaQqQdF`, 396,5 Credits (≈ 0,08 USD), raw 49,92 s.
- Prompt: `[dry]` am Anfang, `[mischievously]` vor „Ehrlich:", `[slowly] [dry]` vor der Schlusszeile.
- Normalisiert: `episode:voice -- 006 --force --max-pause 0.35 --atempo 1.06` → `vo.mp3` **46,94 s**.
- Captions: Whisper 117 Wörter / 50 Seiten, letzte 46,75 s.

## 3. Sound

9 neue CC0-Cues (Freesound, Lizenz auf der Sound-Seite geprüft): `rain-tap`, `sniff`, `water-drip`,
`micro-pop`, `spoon-tink`, `rain-pat`, `bubble-burst`, `leaf-rustle`, `soft-whoosh`; wiederverwendet
`ding` (S04) und `pencil-tick` (S08) aus 005. Kein ElevenLabs-SFX. Musikbett `retro-groove.mp3`
(48,0 s Loop, −21 dB). Quellen: `work/audio/sfx/SOURCES.md`.

## 4. Build & QA (2026-12-24)

`episode:timeline -- 006 --force` (Captions verankert: 0 / 1,59 / 5,48 / 10,24 / 16,36 / 20,56 /
24,83 / 30,64 / 36,84 / 43,60 / 47,20 + 0,80 s `10-loop` mit S01 `frozenFrame: 0`),
`episode:build -- 006 --force`, `qa -- 006` → **QA ok**, `final.mp4` **48,000 s, 1080×1920,
30 fps, 1440 Frames, 33,1 MB, True Loop SSIM 0,9933, −14,8 LUFS, TP −3,7 dBFS**.
YouTube-Upload geplant für **2026-12-25T18:00:00+01:00** (`work/upload.json`).

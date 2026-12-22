# Capsaicin: Warum Chili brennt, obwohl sie nicht heiß ist — Upload Sheet (2026-12-22)

**Status:** **BEREIT ZUM RELEASE** — `final.mp4` gebaut, QA ok, True Loop verifiziert; Release-Ziele: YouTube Shorts · Instagram Reels · TikTok (TikTok-Konto in `channel.json` noch `todo` — Tool meldet ggf. fehlenden Login). YouTube-Metadaten maschinenlesbar in `work/upload.json`.

**Final-Render:** `episodes/003-capsaicin-warum-chili-brennt-obwohl-sie-nicht-heiss-ist/final.mp4` · 50,000 s · 1080×1920 (9:16) · 30 fps · 1500 Frames · H.264 + AAC 48 kHz stereo · 70,1 MB · **−14,4 LUFS** · **True Peak −3,6 dBFS** · **QA ok** · **True Loop verifiziert** (Frame 0 vs. 1499: SSIM 0,991 / PSNR 43,6 dB; Audio-Naht Sample-Sprung 466 vs. mittlerer Schritt 486 = 0,96 → kein Klick; letzte 0,5 s Musikbett mean −35,9 dB, kein Dead Air).
**Sprecher:** Rainer Dubois – Knowledge Transfer (`1R5QO3JCMyxptmE5d2S1`, `eleven_v4`), 1 Take, Flow `GgztamI1JZD3dnJmTChI`, Session `vlxUuXwZXnEyhRzh9W1h`, Generation `D7a754tcAHFrtoxbzntf` (50,88 s roh) → normalisiert `--max-pause 0.35 --atempo 1.04` → 48,81 s; danach ganz leichte Dynamik-Kompression (`acompressor` + `loudnorm I=-16:TP=-2:LRA=7`) für die Loudness-QA (Mix-Limiter 0,65, sonst −15,05 LUFS); Captions 131 Wörter / 51 Seiten, letzte Caption 48,72 s.
**Musik:** `retro-groove.mp3` — 50,0-s-Loop aus Episode 001 (45,0-s-Loop zweimal via `-stream_loop`, 1,5-s-Crossfade, −18,7 LUFS); der neu generierte 003-Master hatte einen Fade-out am Ende und wurde als Reserve behalten (`work/audio/music/master-raw.mp3`). Details `work/audio/music/SOURCES.md`.
**SFX:** `sizzle` + `ding` (Loop-Cues S01/S11, −8 dB), `fire-whoosh` (S02, −14 dB), `pencil-tick` (S04/S09, −8 dB), `ice-clink` (S10, neuer ElevenLabs-SFX, 0,45 s, Peak −3,2 dBFS); **`flood` (S07, ~26,6–30,6 s) auf User-Feedback 2026-12-22 entfernt**. Kein `tada`/`spring-boing`.
**Recherche:** 2026-12-22 · 11 Quellen, jede Kernaussage mit ≥ 3 Quellen, 2025/2026 gegengeprüft (Details `content.md` Abschnitt 3 und 11).

## Title (pick one, <=100 chars)

1. **Capsaicin: Warum Chili brennt, obwohl sie nicht heiß ist** (56 Zeichen) — **Empfohlen**
2. Chili brennt nicht: Warum dein Gehirn Feuer denkt (49)
3. Warum Milch besser gegen Chili hilft als Wasser (46)

**Recommended:** 1 — Keyword „Capsaicin" + Alltagsbegriff „Chili" + konträre Behauptung „brennt, obwohl sie nicht heiß ist" vorn; funktioniert in Suche und Feed.

## Description

```
Chili brennt nicht. Dein Gehirn glaubt das nur. 🌶️🥛
„Na dann beiße ich mal wieder in die Chili und …" – und der Mund steht in Flammen, obwohl die Chili gar nicht heiß ist. Warum? Der Scharfstoff Capsaicin passt in den Hitzerezeptor deiner Zunge – TRPV1, der normalerweise erst ab etwa 43 °C Alarm schlägt (Caterina et al. 1997, Nature; Nobelpreis für Medizin 2021). Der Rezeptor meldet deinem Gehirn „Verbrennung!" – du fühlst Schmerz, den Schutzalarm vor echter Hitze, und dein Körper reagiert mit Schwitzen und roten Wangen. Obwohl nichts verbrennt.

Trick: Milch statt Wasser – am besten eiskalt. Capsaicin löst sich schlecht in Wasser (es verteilt sich eher), während Fett und Milch-Eiweiße es binden und wegspülen. In einem Test mit 72 Personen schlug Milch das Wasser – sogar fettarme (Nolden, Lenart & Hayes 2019). Große Übersichten zeigen: Fett, Eiweiß und Kälte wirken zusammen (Gaiser & Hayes 2023, 2024) – und eine 2026er Studie fand, dass Molkenprotein Capsaicin bindet und die Schärfe um bis zu ~23 % senkt (Jia et al. 2026). Ehrlich eingeordnet: Der genaue Mechanismus ist noch nicht vollständig geklärt; reine Proteinlösungen allein waren in einer Studie nicht besser als Wasser (Gøkhan et al. 2024).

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

## Instagram Reel

**Caption:**
> Chili brennt nicht. Dein Gehirn glaubt das nur. 🌶️
> Capsaicin dockt an denselben Rezeptor wie Hitze – deshalb fühlt sich Chili wie Feuer an, obwohl deine Zunge heil bleibt.
> Trick: Milch statt Wasser – eiskalt. 🥛
> Schick das dem, der bei Chili immer Wasser trinkt. 😄
> #wissen #chili #capsaicin #milch #wissenswalter

## TikTok

**Caption:**
> Chili brennt nicht. Dein Gehirn glaubt das nur. 🌶️
> Capsaicin aktiviert denselben Rezeptor wie Hitze – deshalb brennt es, obwohl nichts heiß ist.
> Trick: Milch statt Wasser – eiskalt. 🥛
> Wissens-Walter · Der wahre Grund #003
> #wissenswertes #chili #milch #chemie #wissen

## Settings

| Field | Value |
|---|---|
| Channel | Wissens-Walter · `UC_yuBdB9QundP9FI-aqZP9Q` · `@wissenswalter` |
| Category | Education (in Studio ggf. auf „Bildung" setzen) |
| Language | Deutsch |
| Audience | Not made for kids (`madeForKids: false`) |
| Paid promotion | No (`paidPromotion: false`) |
| Altered / synthetic content disclosure | Yes (`alteredContent: true` — KI-Bilder, KI-Stimme, KI-Musik/SFX) |
| Visibility | **`public`** — sofort veröffentlichen |
| Cover / Thumbnail | 2160×3840 9:16, in der YouTube-App setzen; Frame ~0:01,0 (S01: Walter mit Chili am Mund, Gedankenblase mit Gehirn + Warnflämmchen) oder S05 (Warnleuchte + Zunge) |
| Playlist | Wissens-Walter – Der wahre Grund |
| Pinned comment | „Wie scharf isst du? 🌶️ Und: Wasser oder Milch gegen Chili? 👇" |
| Video language dropdown | `Deutsch` |

## True-Loop-Nachweis (QA, 2026-12-22)

- **Bild:** `episode:timeline` hängt an den letzten Shot ein 0,8-s-Loop-Back-Segment (`11-loop`, 0:49,20–0:50,00) mit dem S01-Pick `picked/01.png` und Motion `static` (Scale 1,0). S01 (`zoomIn`) öffnet bei Scale 1,0; Frame 0 ist captionsfrei. Im H.264-File: SSIM erstes vs. letztes Frame (0 vs. 1499) **0,991** (PSNR **43,6 dB**, nur Encoder-Rauschen); vorletztes vs. letztes Frame **1,000000** (statischer Hold, 1498 vs. 1499).
- **Audio:** Letzte Zeile „… Also: Milch." → 0,8 s Loop-Back-Bild (Musikbett läuft bis 50,0 s; letzte 0,5 s mean −35,9 dB, kein Dead Air). Musikbett `work/audio/music/retro-groove.mp3` ist ein nahtloser 50,0-s-Crossfade-Loop (aus dem 001-Loop abgeleitet), −18,7 LUFS. Sample-Sprung an der Audio-Naht (letzter → erster Sample) **466** vs. mittlerer normaler Sample-Schritt **486** (Ratio **0,96**) — kein Klick. Loop-Erzählung: „Also: Milch." → „Na dann beiße ich mal wieder in die Chili und …".
- **Loudness:** **−14,4 LUFS** integrated, True Peak **−3,6 dBFS** (QA-Spec −14 ± 1 LUFS, TP ≤ −1).

## Checklist before upload

- [x] Final render passes (1080×1920, 30 fps, 50,0 s ≤ 55 s, −14,4 LUFS, True Peak −3,6 dBFS) — `qa.ts 003` → `QA ok`
- [x] True Loop verifiziert: Frame 0 vs. 1499 SSIM 0,991 / PSNR 43,6 dB; Audio-Naht ohne Klick/Dead Air
- [x] `work/captions.json` non-empty (131 Wörter, 51 Seiten) und Stichprobe gegen Skript geprüft („Capsaicin", „Hitzerezeptor", „dreiundvierzig", „Schutzalarm", „fettarme", „eiskalt" korrekt)
- [x] No text artifacts inside any image; all text comes from Remotion (Kontaktbogen + Final-Stichproben geprüft)
- [x] Wissens-Walter consistent across shots; reference sheet respected (S11 via ElevenLabs nano-banana-3 mit Walter-Refs + S01-Kompositionsref, da Gemini-Tageslimit)
- [x] First frame readable as a hook without sound (S01-Pick, captionsfrei; erste Caption ab Frame 1)
- [x] Facts verified against ≥ 3 sources and checked against 2025/2026; sources listed in description; Milch-Mechanismus-Nuance transparent genannt
- [x] Licensing checked: SFX = Library-CC0 (`sizzle`, `fire-whoosh`) + aus 002 (CC0 `ding`, `pencil-tick`) + 1× ElevenLabs SFX (`ice-clink`, 8,33 Credits); `flood` entfernt; Musik = 001-ElevenLabs-Loop wiederverwendet (50,0-s-Edit); Bilder = Gemini + 1× ElevenLabs (S11); keine Markenlogos
- [x] User-Feedback eingearbeitet: Wassersound (`flood`) in S07 entfernt; Musik-Loop ohne Fade-out-Delle; Skript v3 erklärt „warum Schmerz"
- [x] YouTube Upload ausgeführt und **öffentlich veröffentlicht** — 2026-12-22 10:06 UTC, https://www.youtube.com/shorts/ECnmkIe9RlA (Video-ID `ECnmkIe9RlA`, oEmbed 200)
- [x] Instagram Reel veröffentlicht — 2026-12-22 10:10 UTC, https://www.instagram.com/wissenswalter/reel/DhPzed0IH1-/ (KI-Label an, Facebook-Crosspost aus; `content/instagram/history.jsonl`)
- [ ] TikTok veröffentlicht — **blockiert:** nicht bei TikTok angemeldet im Channel-Chrome-Profil (Login per QR-Code nötig, `node ../../packages/pipeline/tools/tiktok-upload/upload.mjs --login`, danach Upload 003 erneut ausführen)
- [ ] Cover in der YouTube-App wählen (empfohlen ~0:01,0 S01)

## Publish commands

```powershell
cd channels/wissens-walter
npm run episode:release -- 003
npm run episode:instagram:web -- 003
npm run episode:tiktok -- 003
```

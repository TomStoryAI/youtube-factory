# Gain & Able — Upload Sheet (v2, Release)

## Title (pick one, <=100 chars)

1. Der erste Mord beim Bankdrücken | Predigt 006
2. Der erste Mord? Geschah beim Bankdrücken. Wegen Salat. | Predigt 006
3. Geschichten aus der Fibel: Gain & Able | Predigt 006

**Recommended:** 2 — „Der erste Mord? Geschah beim Bankdrücken. Wegen Salat." ist der absurdeste Twist der Folge in einem Satz, weckt sofort Neugier und liefert den Payoff des Videos. (Gewählt für YouTube.)

## Description

Geschichten aus der Fibel: Gain und Able. Gott hatte Hunger und sprach: „Bringt mir Protein. Stellts mir auf den Hanteltisch." Gain brachte einen leckeren Thunfischsalat mit Dill. Able brachte Rind — und Gott roch den Wohlgeruch: „Nice." Da wurde Gain zornig. Der erste Mord geschah beim Bankdrücken. Wegen Salat. Danach: Engelchen, Paradym — das heiligste und beste Gym —, das Gainsmal und ein Wheymen.

Predigt 006 des Pumper Papstes.

#PumperPapst #Bodybuilding #GymHumor #Shorts #Bibelparodie #GainAndAble #Wheymen

## Instagram Reel

**Caption:**
> Geschichten aus der Fibel: Gain und Able.
> Gott hatte Hunger. Gain brachte Thunfischsalat mit Dill. Able brachte Rind. Gott sagte: „Nice."
> Da wurde Gain zornig. Der erste Mord geschah beim Bankdrücken. Wegen Salat.
> Und siehe: Able schwebte als Engelchen ins Paradym, das heiligste und beste Gym. Gain bekam das Gainsmal. Wheymen.
> Predigt 006 des Pumper Papstes.
> #bodybuilding #gymtok #bibel #gymhumor #gains #wheymen #meme #fitnesshumor #bankdrücken #predigt

## TikTok

**Caption:**
> Geschichten aus der Fibel: Gain und Able.
> Gott hatte Hunger. Gain brachte Thunfischsalat mit Dill. Able brachte Rind. Gott sagte: „Nice."
> Da wurde Gain zornig. Der erste Mord geschah beim Bankdrücken. Wegen Salat.
> Und siehe: Able schwebte als Engelchen ins Paradym, das heiligste und beste Gym. Gain bekam das Gainsmal. Wheymen.
> Predigt 006 des Pumper Papstes.
> #gymtok #bodybuilding #bibel #gymhumor #gains #wheymen #meme #fitnesshumor #bankdrücken #predigt

## Settings

| Field | Value |
|---|---|
| Category | Comedy |
| Language | German |
| Audience | Not made for kids |
| Altered / synthetic content disclosure | Yes (AI-generated images and voice) |
| Visibility | Public (release today) |
| Cover | Shorts-Thumbnail in YouTube Studio (Videodetails → Thumbnail): `work/cover.jpg` (1080×1920, 304 KB, aus Shot 13 — weinender Gain mit Thunfischsalat) |
| Cover frame | ~1:16 (alter Gain mit leuchtendem Gainsmal, Dill-Gewand und Fisch-Pantoffeln) or ~0:38 (die fallende Langhantel) |
| Tags | Pumper Papst, Gain & Able, Gain und Able, Predigt 006, Geschichten aus der Fibel, Thunfischsalat, Dill, Bankdrücken, Paradym, Gainsmal, Engelchen, Bibelparodie, Bodybuilding Humor, Gym Humor, Predigt, Shorts, Wheymen |
| Playlist | Die Fibel |
| Pinned comment | „GESCHICHTEN AUS DER FIBEL: GAIN & ABLE. / Der erste Mord geschah beim Bankdrücken. Wegen Salat. 💪 / Predigt 005 (BROSES FINALE): https://www.youtube.com/shorts/LvgJW-kNfME" (in `work/post-release.json`) |
| Post-Release | `work/post-release.json` → `npm run episode:postrelease -- 006` (Playlist, Kommentar + Anpinnen, Cover) |

## Channel assets

- Banner (2560×1440, JPG <6 MB): `content/channel/pumper-papst-banner.jpg`
- Profile picture (800×800, PNG, circular-safe): `content/channel/pumper-papst-profile.png`

## Checklist before upload

- [x] Final render passes `npm run qa -- 006` (1080×1920, 30 fps, 85,4 s)
- [x] `episodes/006-gain-able/work/captions.json` non-empty (160 words, 79 pages, from ElevenLabs word timings)
- [x] No text artifacts inside any image; all text comes from Remotion
- [x] Characters consistent across shots; reference sheets respected
- [x] First frame readable as a hook without sound
- [x] AI disclosure enabled
- [x] Instagram Reel and TikTok captions filled in
- [x] Licensing checked for every asset (ElevenLabs free tier is testing/non-commercial; move to paid before monetization; SFX CC0 Freesound, siehe `work/audio/sfx/SOURCES.md`)
- [x] Review feedback: `shimmer` bei ~43,6 s entfernt (Klingeln), neu gebaut, QA ok

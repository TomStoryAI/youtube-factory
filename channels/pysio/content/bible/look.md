# Pysio — Look Bible

The look is the promise: **a classic Franco-Belgian comic album, brought to life as 2D cartoon
animation.** Old Asterix albums are the north star for *feeling* — inked contours, flat bright
cel colours on the characters, gouache-painted backgrounds, warm earthy palette, big expressive
noses and eyes, a twinkle of humour in every line. It is a style homage only: original
characters, never Asterix, Obelix, Idéfix or any existing comic character, logo or lettering.

## The method: Gemini look + Seedance start frames (ElevenLabs only)

The old Remotion/code-puppet pipeline is archived and no longer used. Production runs exclusively
through ElevenLabs:

- **Look-dev keyframes (Gemini) = visual canon.** They define the inked character look, the
  gouache/watercolour rooms and the palette. They are concept art, not final animation frames, and
  contain known continuity deviations (see `pysio.md` and `tree-house.md`).
- **Approved start frames = the per-shot art.** For every shot, a 16:9 start frame is built from the
  look-dev references and the Pysio look-lock, corrected for continuity (4 coal buttons, 6-dot coal
  mouth, one pillow, toy fire engine instead of the old car, no carrot where it should be hidden,
  kitchen designed from the plan), and approved by the human before any video generation.
- **One Seedance 2.5 clip per shot, start-frame-only.** Each clip shows one calm continuous action,
  keeps the room, camera and Pysio's appearance from the start frame, and adds no dialogue audio in
  the video model — voices, music, SFX, title and subtitles are added in post-production. Feeding an
  extra character reference alongside the room caused drift in the Kling prototype and is avoided.
- **One paper world.** Paper grain, light and palette stay consistent across start frames, clips and
  the hand-lettered title card added in the edit.

## Approved look (G1, 2026-12-16)

- **Pysio character standard = variant B** (keyframe `01-portrait-b`): bolder, livelier ink
  contours and richer gouache; snow on the bedroom floor; warm golden morning light.
- **Tree exterior = variant A** (keyframe `02-tree-exterior`): the big decorated Christmas tree
  glowing in a blue-gold dawn wood — lighter watercolour sky, golden star on top, glowing
  round home in the foot of the trunk.
- Interior rooms and cels follow variant B's ink strength; plates combine painted gouache
  backgrounds with inked, flat-coloured cel characters as described below.

## The style in words

Hand-drawn classic Franco-Belgian comic album of the 1960s/70s:

- warm sepia-black ink contours with varying line weight, clear rounded shapes, minimal hatching;
- flat, saturated colour fills on characters (cel paint), no gradients, no glossy highlights;
- backgrounds painted in gouache and watercolour on paper: visible paper texture, soft brush
  edges, loose but readable shapes;
- friendly caricatured figures with big expressive eyes and noses, readable silhouettes;
- warm earthy palette, morning sunlight through round windows, cool snow-blue shadows.

**Never:** 3D render look, digital gloss, airbrushed gradients, neon, pure black or pure white,
photoreal, anime, generic "AI storybook" softness, or lettering inside the art.

## Palette

| Role | Hex |
|------|-----|
| Ink (warm sepia-black) | `#2B2118` |
| Snow light / cel white | `#F7F3EA` |
| Snow shadow blue | `#A9C4D8` |
| Morning sky blue | `#BCD8E8` |
| Pine green | `#2F5D3A` |
| Deep pine | `#1E3D2A` |
| Warm wood | `#B5723C` |
| Dark wood | `#6E3F22` |
| Scarf red | `#D6412E` |
| Carrot orange | `#F08A24` |
| Golden yellow | `#F2C14E` |
| Paper cream | `#F3E7C9` |
| Cheek pink | `#F2A39A` |

Light: warm morning sun through round windows; snow-blue shadows; long soft rays. Cheerful and
cosy — never gloomy, never harsh contrast.

## Hard rules

1. **No text of any kind in generated art** — no lettering, signage, logos or watermarks. The
   only on-screen lettering is the hand-lettered title card and the subtitles, both added in
   post-production.
2. **No extra characters in backgrounds.** The approved start frame defines Pysio, the room and the
   interactive props for the whole clip. (Look-dev keyframes are concept art for review, not final
   animation frames.)
3. **Never name Asterix, Obelix, Idéfix, Uderzo or any existing comic in an image prompt.**
   Describe the craft in the words above. No copyrighted reference scans are committed; the
   style lives in this document.
4. **16:9 widescreen** (1920×1080 delivery; start frames composed in 16:9, at least 1920×1080
   when available). Keep the lower ~12 % and the outer edges free of critical detail for
   subtitles, clouds, sparks and title overlays.
5. **No scary, loud or flashing imagery.** Faces are friendly; shadows are soft and blue; even
   the "problem" (the missing nose) is played for warmth and giggles.

## The exact style suffix (image prompts)

Every image prompt for Pysio ends with this text, verbatim (German prompts, as in look-dev):

```
STIL: handgezeichneter klassischer frankobelgischer Comic-Album-Stil der 1960er/70er Jahre — Tuschekonturen in warmem Schwarzbraun mit variierender Strichstärke, klare runde Formen, flächige leuchtende Farben bei den Figuren, Hintergründe wie mit Gouache und Aquarell auf Papier gemalt (sichtbare Papierstruktur, weiche Pinselränder), warme Erdtöne: Ocker, Ziegelrot, Tannengrün, Schneeweiß mit eisblauen Schatten, Karottenorange. Liebenswürdige karikaturistische Figuren mit großen Nasen und sehr ausdrucksstarken Augen. Kein 3D-Look, kein Digitalglanz, kein Neon. Bildformat Querformat 16:9 (widescreen). Keine Schrift, keine Buchstaben, keine Logos, kein Wasserzeichen.
```

English equivalent (for tools that prompt in English):

```
STYLE: hand-drawn classic Franco-Belgian comic album style of the 1960s/70s — warm sepia-black
ink contours with varying line weight, clear rounded shapes, flat bright cel colours on the
characters, backgrounds painted in gouache and watercolour on paper (visible paper grain, soft
brush edges), warm earth palette of ochre, brick red, pine green, snow white with ice-blue
shadows and carrot orange; friendly caricatured figures with big expressive eyes and noses.
No 3D look, no digital gloss, no neon. 16:9 widescreen. No text, no letters, no logos, no
watermark.
```

## Rooms of the tree house

| Room | Description |
|------|-------------|
| Tree exterior | Giant snowy Christmas tree in a winter forest at dawn; round cottage in the trunk with **three glowing round windows** (as in `02-tree-exterior-b.jpg`), round wooden door with wreath, chimney thread of smoke. Shown **only** in the intro (zoom in) and outro (zoom out) — no yard, no outdoor fire engine |
| Bedroom | **1st floor (1. OG):** round warm wooden walls, pine garland, lantern, big round window north, small wooden bed on the west wall with cream blanket and huge fluffy white pillow, toys scattered (blocks, dino, board game — no car), round doorway east to the winding stairs (down to EG, up to the attic playroom) |
| Stairs | Inside the trunk: winding wooden stairs connecting all three floors (EG hallway + bathroom + kitchen ↔ 1. OG bedroom ↔ attic playroom), warm lanterns, pine garlands, round window with snow |
| Toy room / playroom | **Attic (top floor):** round room under the roof, colourful round rug, shelves of toys, **red toy fire engine** (not a bobby car), green toy dinosaur underneath it, wooden blocks, board game without readable writing, ball, basket |
| Bathroom | **Ground floor (EG, west):** round room with pale-blue tiles, bathtub on feet, washbasin and round mirror, towel, shelf with bath toys, striped bath mat, yellow rubber duck under the mat |
| Kitchen | **Ground floor (EG, east, opposite the bathroom):** round warm wooden walls, cream tiles behind the counter, round window east, cream/white vintage fridge with red handle on the east wall, counter with sink and little stove, shelf with cups/plates/teapot, small wooden table with two stools. Inside the fridge: milk, butter, cheese, jam, berries — no carrots. **No Gemini reference image yet — start frame to be created** |
| Drawing corner | Nook in the attic playroom (not visited in Episode 1, kept for later episodes): small wooden table, cup of coloured pencils, crayons, white sheets, a child's wax-crayon drawing of an orange carrot |

See `content/bible/tree-house.md` for the binding room layout and continuity rules.

## Look-dev versus production art

Look-dev keyframes (Gemini) exist to choose the style, palette, Pysio's design and mood. They
are **not** final frames and are not consistent in every detail (see the deviation list in
`pysio.md`). Production uses approved, continuity-corrected start frames built from these
references plus one Seedance 2.5 clip per shot (see `docs/wiki/production-pipeline.md`).

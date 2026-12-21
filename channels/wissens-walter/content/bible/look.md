# Wissens-Walter — Look Bible

Mid-century editorial gouache: a 1970s encyclopedia / retro educational poster brought to life.
Bold ink outlines, flat gouache colour blocks, limited palette, dry wit. Nothing photoreal,
nothing glossy, nothing generic AI-fantasy.

## Style

Mid-century modern editorial gouache illustration, 1970s encyclopedia and retro educational
poster style. Bold dark ink outlines, flat gouache colour blocks with subtle paper grain,
clean warm cream background, subject in the upper two-thirds. Dry, knowing, slightly
deadpan tone — the picture winks at the viewer, it never shouts.

## Palette

| Role | Hex | Use |
|---|---|---|
| Mustard yellow | `#E0A526` | kitchens, sunbursts, Walter's tweed jacket, accents |
| Deep teal | `#1F5C63` | backgrounds, shadows, bow tie, cabinets, cool contrast |
| Warm cream | `#F4E9D2` | paper/background base, captions area, highlights |
| Tomato red | `#D6452F` | punchlines, X marks, stamps, plaques, key objects |
| Ink black | `#1E1B18` | outlines, text-free silhouettes, deep shadow |

No neon, no saturated cyan/magenta, no pure black, no pure white, no glossy 3D.

## Light

Flat, even poster light with one warm key from the upper left and flat teal shadow blocks.
No realistic rendering, no lens flare, no bokeh. Depth comes from overlapping flat colour
shapes and clean tonal steps, not from gradients.

## Composition (all images 9:16)

- Subject in the upper two-thirds; face in the upper third when it matters.
- Clear space in the bottom quarter for captions.
- Keep the right 12% visually quiet (UI safe zone). No critical detail there.
- One idea per image: Walter plus one clear visual metaphor (door, brain, stack of cards, stamp).
- **TRUE LOOP IS MANDATORY (hard channel rule, user requirement):** every Wissens-Walter short
  must loop seamlessly, visually and audibly.
  - **Picture:** S01 must open at scale 1.0 (motion `zoomIn`). `episode:timeline` automatically
    appends a 0.8 s loop-back segment (`<lastId>-loop`, motion `static` at `scale(1)`, image =
    the first shot's picked image, e.g. `picked/01.png`), so the last frame is pixel-identical to
    frame 0. Frame 0 stays free of captions (the first caption appears one frame / 33 ms later).
    Overlays must not extend into the last 0.8 s. The payoff shot may show its own image (e.g.
    milk bottle on the table) and then cut to the S01 pick for the loop-back.
  - **Audio:** the last spoken line must hand off straight into the opening line — no dead air,
    no click, no abrupt cut. The music bed is built as a seamless crossfade loop over the full
    episode length (end = start; never a fade-out at the end). The hook SFX on 0.0 s (door-click,
    ding) carries the seam. The episode's opening line should set the loop up verbally
    (ep. 001: „Na dann gehe ich mal wieder durch die Tür und …" ⇄ „… Es war die Tür.").
  - **QA:** render lossless stills of frame 0 and the last frame (must be byte-identical; in the
    H.264 file SSIM > 0.99), and check the audio seam (last 100 ms not silent, sample jump at the
    seam no larger than ordinary sample steps). Implemented in `src/episodes/timeline.ts`
    (`LOOP_BACK_SECONDS`, `addLoopBack`) and `src/render/CaptionOverlay.tsx`.
- Never stretch: images are generated 9:16 and cropped with object-fit cover later.

## Text rule

**No text of any kind in any generated image.** No captions, no lettering, no signage, no
numbers, no watermarks, no signatures. All text is added in Remotion.

## The character: Wissens-Walter (identity-locked)

Recurring host: a kindly anthropomorphic **walrus professor**, the same walrus in every episode. Never a human, never a realistic animal — a flat-gouache storybook walrus in a tweed jacket. Reference images live in `content/bible/walter/`.

**Core identity (verbatim in every prompt with the character):**

```
Wissens-Walter, the same recurring character: a kindly anthropomorphic walrus professor in his late 50s — a stocky, round grey-brown walrus with a big bushy cream-white walrus moustache, two short ivory tusks peeking out beneath it, thick grey eyebrows, round brass wire-rimmed glasses, small friendly dark eyes and whisker dots on his cheeks, wearing a mustard-yellow tweed professor jacket with brown elbow patches over a cream shirt, a dark teal knitted bow tie and a small plain round blue enamel pin on his lapel, with a yellow pencil tucked behind his ear. Dry, knowing half-smile, one eyebrow slightly raised, never winking.
```

## The exact style suffix

Every image prompt in this project ends with this line, verbatim:

```
vertical 9:16, mid-century modern editorial gouache illustration, 1970s encyclopedia and retro educational poster style, bold dark ink outlines, flat gouache colour blocks with subtle paper grain, limited palette of mustard yellow #E0A526, deep teal #1F5C63, warm cream #F4E9D2, tomato red #D6452F and ink black #1E1B18, clean warm cream background, subject in the upper two-thirds, clear space in the bottom quarter for captions, keep the right 12% visually quiet, no text, no letters, no numbers, no watermark, no signature
```

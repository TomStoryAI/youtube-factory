# Wissens-Walter — Look Bible (Mid-Century Motion)

V2 „Mid-Century Motion" (2026-12-24, user decision: „redo the next episode of walter … NO MORE
GEMINI. Instead use remotion and make a knowledge video that is fun to watch with the walrus
as main character"). Every Walter episode is animated Remotion / React / SVG code. **No Gemini,
no generated images, no image model anywhere in the channel pipeline.**

Spec: `docs/superpowers/specs/2026-12-24-wissens-walter-remotion-animation-design.md`.

## Style DNA

Mid-century editorial gouache: a 1970s encyclopedia / retro educational poster brought to
life. Bold dark ink outlines, flat colour blocks, limited palette, warm cream paper with a
subtle deterministic grain, dry wit. Nothing photoreal, nothing glossy, nothing generic
AI-fantasy. Now drawn as vector animation: everything that explains also moves.

## Palette (`src/render/theme.ts`)

| Role | Hex | Use |
|---|---|---|
| Mustard | `#E0A526` | Walter's tweed jacket, highlighted headline block, glow, feathers |
| Deep teal | `#1F5C63` | armchair, caption plate, backgrounds, bow tie |
| Teal dark | `#17474D` | shadows, desk body, bow tie |
| Warm cream | `#F4E9D2` | paper/background base, caption text |
| Tomato red | `#D6452F` | punchlines, X marks, spots, sparks, warning waves |
| Ink | `#1E1B18` | outlines, text, silhouettes |
| Walrus | `#8B7F76` / `#6F655E` | Walter's skin and dark tones |
| Moustache / tusk | `#EFE4C8` / `#F8F1DD` | moustache, brows, tusks |
| Enamel blue | `#2F6FB3` | the small lapel pin |

No neon, no pure black or white, no gradients beyond flat tonal steps, no glossy 3D.

## Typography

- **Headline and captions:** `Anton`, uppercase, ink on cream (headline) / cream on teal (caption
  plate); one headline line sits on a flat mustard block (`highlightIndex`).
- **Labels, numbers, source tags:** `JetBrains Mono` 500/700.

## Layout (1080×1920, 30 fps)

- **Top (y ≈ 116):** short poster headline, 1–4 lines, auto-fitted to the safe width. Frame 0 of
  shot 01 shows the complete hook headline (thumbnail, loop start and loop end). `source` tag
  above the headline (y ≈ 54) where a claim cites a study.
- **Middle (y ≈ 500–1460):** animated stage with Walter and the explanation props. Right 12 %
  stays visually quiet. Optional `note` pill at y ≈ 1462.
- **Bottom (`bottom: 128`):** caption plate — deep teal rounded plate, cream Anton ~60 px,
  spoken word in mustard. From `work/captions.json`; hidden on frame 0.
- Slow push-in on every shot (`scale 1 → 1.035`), drifting paper shapes and grain behind.

## The character: Wissens-Walter (one code rig)

Recurring host: a kindly anthropomorphic **walrus professor** in his late 50s — stocky grey-brown
walrus, big bushy cream-white moustache, two short ivory tusks, thick grey eyebrows, round brass
wire-rimmed glasses, small friendly dark eyes, whisker dots, mustard-yellow tweed professor
jacket, cream shirt, dark teal bow tie, small blue enamel pin, yellow pencil behind the ear.

- One source of truth: `src/render/scenes/walter/Walter.tsx` (extended from the channel emblem
  in `tools/assets.mjs`). Never redraw the walrus per episode; pose it through props only:
  position, scale, tilt, flip, `armL`/`armR` angles, `look`, `talk`, and moods `dry`, `knowing`,
  `bored`, `surprised`, `delighted`, `strained`, `focused`.
- Breathing bob, blinking and subtle talking run on the frame clock. Held props (feather, pencil,
  clipboard, palm) attach through `walterHands()` from `motion.ts`.
- No text on the figure.

## Scenes (`kind: "walter"`)

`plan.json` shots use `source: "scene"` and `scene: { kind: "walter", props }`; zod validates
every act in `packages/pipeline/episodes/scenes.ts`. Renderer: `src/render/scenes/walter/`
(`WalterScene.tsx` maps every act to a component). Acts of episode 005:

| `act` | Shows | Needs |
|---|---|---|
| `tickle` | Walter in the teal armchair, feather over his own open palm; thought bubble with feather + laughing face + red X. `payoff: true` = knowing smile, inviting tilt, bubble with laugh, second walrus and feather (S10). | – |
| `tickleCompare` | Split stage: foreign feather → big laugh + rings; own hand → bored, tiny ripple, one chirping cricket. | two `items` |
| `gentleStroke` | Armchair, gentle feather; left bubble tingle swirl, right bubble laughing face with tomato X. | two `items` |
| `brainCopy` | Brain profile, copy token zips along dashed path into the mustard cerebellum; Walter points with pencil. | `command`, `copy`, `target` |
| `cerebellumDesk` | Control desk: retro time dial + palm map with converging crosshair + prediction arrow. | `when`, `where`, `prediction` |
| `volumeKnob` | Walter turns a big retro knob down; shrinking signal rings to the touch card; thought bubble walrus silhouette. | `from`, `to`, `knowLabel` |
| `studyScans` | Researcher Walter (clipboard + pencil) before the 1998 board with two scan cards and scanner rings. | `year`, two `items` |
| `cableLink` | Glowing mustard cable from the touch strip to the cerebellum, sparks along it; palm with tiny swirl below. | `strength`, `touch` |
| `delayArc` | Lab table, feather over palm, dashed arc + time dial counting the delay, late double ripple, surprised eyes. | `delayMs`, two `items` |

Every act also takes `lines` (1–4), optional `highlightIndex`, `note`, `source`.

## Motion rules

- Every shot moves for its whole length: Walter breathes/blinks/talks, props animate, backdrop
  drifts, camera pushes in. No static cards.
- Land the beat named in the script: a copy zips into the cerebellum, the knob goes down, the
  delayed wave arrives and Walter's eyes widen, the payoff smiles knowingly.
- SFX cues from `plan.json` stay tied to the action; frame 0 is the exact loop frame, so the
  opening scene must read complete at frame 0.

## True loop (hard channel rule)

- Shot 10's last 0.8 s is `10-loop`: the pipeline appends a `scene.frozenFrame = 0` copy of shot
  01, rendered through Remotion `<Freeze frame={0}>`; last frame = frame 0 pixel for pixel.
- Caption plate returns `null` on frame 0; the loop-back segment carries no overlay or SFX.
- Audio seam unchanged: last spoken line runs into the first, music bed is a seamless loop;
  `loopSeamQa: true` checks SSIM ≥ 0.99 and a non-silent last 100 ms.

## Forbidden

- Generated images, Gemini, any image/video model for Walter.
- Text baked into shapes (all text comes from Remotion), pure black/white, neon, purple AI
  gradients, glossy 3D, logos or real people.
- Changing the walrus design per episode or drawing a second walrus style.

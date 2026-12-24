# Wissens-Walter: animated Remotion look ("Mid-Century Motion"): design

**Date:** 2026-12-24 · **Status:** approved by the human in chat (G1: „i lgo ahead i want to see how it looks“, 2026-12-24) · **Scope:**
`channels/wissens-walter/` (look, renderer, config), the shared scene schema in
`packages/pipeline/episodes/scenes.ts`, and the redo of episode 005 (Selbstkitzeln)

## Why

The human wants the next Wissens-Walter episode redone: **no more Gemini**, animations built
with **Remotion** like Deep Build Lab, and a knowledge video that is fun to watch with **Walter
the walrus as the main character**. The next episode is 005 "Warum du dich nicht selbst kitzeln
kannst": it is not released yet (no `release.json` / `upload.json`, G4/G5 open) and its
pictures are ten Gemini-generated gouache stills. Episode 005's script, spoken text, voice take
(Rainer Dubois, G3 passed 2026-12-23), captions, music bed and SFX stay; only the picture track
and everything needed to make it are redone. From now on every Walter episode is code-animated,
no generated images.

## Decided by the human

- "redo the next episode of walter. check how deepestbuild lab is building its animations.
  NO MORE GEMINI. Instead use remotion and make a knowledge video that is fun to watch with
  the walrus as main character." (2026-12-24)

## Agent's calls (correctable)

- "Redo the next episode" = episode 005 Selbstkitzeln, keeping the approved script and voice
  take; the ten Gemini stills are replaced, not the script.
- The new look keeps the Walter palette and mid-century gouache style DNA, but drawn as vector
  animation (Remotion + React + SVG), no image model anywhere in the Walter pipeline.
- One new scene kind `walter` with Walter-specific acts; Deep Build Lab's `story` kind and its
  ocean world stay untouched.
- Captions move from screen centre to a teal plate at the bottom, because the middle of the
  frame is now the animated stage.
- Review calls after the builder check: for 005 the animated G2 preview uses the **real
  caption-anchored timeline** from `work/captions.json` and shows the new bottom caption plate
  (muted) so motion timing and caption fit are judged on the real cut; later episodes without
  voice/captions at G2 fall back to the caption-free `durationHint` preview like Deep Build
  Lab. The `scene.kind` union grows, so Deep Build Lab's `SceneRenderer.tsx` gets one
  `default: throw new Error(...)` line (no behaviour change) to keep shared typecheck green.
  Released plans 001–004 get `"source": "capture"` added to their shots so `episode:check`
  stays green under `scenes: true` (their `final.mp4` and content are untouched).

## How Deep Build Lab builds its animations (reference)

- Every shot is a typed scene in `plan.json`: `source: "scene"`, `scene: { kind, props }`; a
  `SceneRenderer` maps the kind to a React/Remotion component. Nothing is an image.
- One character rig per channel (`Diver.tsx`, 167 lines): a single SVG figure posed via props
  (position, tilt, arm angles, mood, kick). Acts draw it on a shared full-frame `<svg>`
  (`Stage`, `ocean.tsx`), animate with frame-clamped `ramp()` and `useSpring()`, and keep
  everything moving (slow push-in, background drift, bubbles) so a shot can hold 2.5–5 s.
- Render shell: `Episode.tsx` lays every shot in a `<Sequence>`; `Shot.tsx` renders the scene;
  the closing 0.8 s loop-back re-renders shot 01 with `scene.frozenFrame = 0` via Remotion
  `<Freeze>`, so frame 0 and the last frame are pixel-identical; captions are a bottom plate
  with the spoken word highlighted from exact ElevenLabs word times; frame 0 is caption-free.
- Review: `npm run episode:contact -- <id>` renders a small animated preview video (0.5 scale,
  3 workers) and an HTML contact sheet where every card loops its own seconds. Stills are not
  enough to judge animation.
- Sound: few quiet sounds matched to motion; music bed; loop seam QA (`loopSeamQa: true`).
- Schema: `packages/pipeline/episodes/scenes.ts` validates `kind` + props with zod before a
  render starts (`parseScene`, `parsePlan`, `parseEpisode`).

## What episode 005 already has

- `episodes/005-warum-du-dich-nicht-selbst-kitzeln-kannst/`: `script.md`, `spoken.md`,
  `content.md` (14 sources), `prompts.md` (old Gemini prompts), `upload.md` (title, description,
  Instagram/TikTok captions ready), `final.mp4` (built from Gemini stills, G4 open).
- `work/plan.json`: 10 shots, `targetDuration` 48, audio paths, each shot has `id`, `beat`,
  `scriptLine`, `keywords`, `durationHint`, `sfx` — and an old Gemini `prompt`/`refs`.
- `work/audio/vo/vo.mp3` (46.98 s), `raw.mp3`, `music/retro-groove.mp3`, 12 SFX cues,
  `work/captions.json` (50 pages, last caption 46.78 s), timeline times 0 / 2.48 / 6.52 / 11.26
  / 16.18 / 21.04 / 26.81 / 31.11 / 36.63 / 42.44 / 47.20 + 0.8 s loop-back = 48.0 s.
- Channel config `pipeline.config.ts`: `scenes: false, promptBased: true, loopSeamQa: false`.
- A code-drawn walrus already exists as channel art: `tools/assets.mjs` `walterEmblem()`
  draws the front-facing walrus head, glasses, moustache, tusks, tweed jacket, bow tie, pin and
  pencil as SVG in the channel palette (`assets/avatar.svg`). It is the basis for the rig.

## Approaches

1. **Channel scene kind `walter` in the shared schema + Walter renderer (chosen).** Add
   `'walter'` to `SCENE_KINDS` in `packages/pipeline/episodes/scenes.ts` with a zod-validated
   `WalterSceneProps`; live in `channels/wissens-walter/src/render/scenes/walter/`. The channel
   owns its acts and look; the shared pipeline keeps validating typed scenes; Deep Build Lab's
   `story` is untouched. Reusable for every later Walter episode.
2. Reuse `kind: 'story'` and add Walter acts to `STORY_ACTS`: mixes channels; the story renderer
   and ocean world live in Deep Build Lab. Rejected.
3. Keep the generated images and only add motion: still needs Gemini. Rejected.

## Look v2: "Mid-Century Motion"

Same aesthetic DNA as the look bible: mid-century editorial gouache / 1970s encyclopedia,
bold ink outlines (`#1E1B18`), flat colour blocks, dry wit. Now everything is vector animation
on warm cream paper (`#F4E9D2`) with soft paper-grain specks, mid-century geometric shapes
(sunburst rays, circles, arcs) drifting slowly, and a slow push-in on every shot.

Palette (existing emblem tokens, unchanged): mustard `#E0A526`, deep teal `#1F5C63`, teal-dark
`#17474D`, warm cream `#F4E9D2`, tomato red `#D6452F`, ink `#1E1B18`, walrus grey-brown
`#8B7F76`, walrus-dark `#6F655E`, moustache `#EFE4C8`, tusk `#F8F1DD`, enamel blue `#2F6FB3`.
No neon, no pure black/white, no glossy 3D, no gradients beyond flat tonal steps.

Typography: `Anton` (already loaded) for headline + captions, uppercase; `JetBrains Mono` for
small labels, numbers and source tags.

Layout (1080×1920, 30 fps):
- **Top:** short poster headline, 1–3 lines, Anton ~64–78 px ink on cream, one line sits on a
  mustard block (like Deep Dive's `highlightIndex`). Right 12 % stays quiet. Frame 0 of shot 01
  shows the complete hook line (thumbnail, loop start and loop end).
- **Middle (y ~500–1470):** the animated stage with Walter and the props/explanation.
- **Bottom (`bottom: 150`):** caption plate — deep teal rounded plate, cream Anton ~62 px,
  spoken word in mustard with pop; from existing `captions.json`; hidden on frame 0.
- Small source/note tag under the stage (mono, ink-soft) where relevant (e.g. "Blakemore et al.,
  1998", "Nur eine Studie – kein Medizin-Rat").
- `AmbientLayer` (drifting notes) is retired: scenes carry their own motion.

### Walter — the rig (`scenes/walter/Walter.tsx`)

One source of truth for the character, extended from `walterEmblem()`: upper-body walrus
professor (tweed jacket, cream shirt, teal bow tie, blue pin, pencil behind ear, big cream
moustache, two tusks, round brass glasses, bushy brows, whisker dots, forehead wrinkles).

- Props: `x`, `y`, `scale`, `tilt`, `flip`; `mood`: `dry` (default half-smile, one brow
  raised), `knowing`, `bored`, `surprised`, `delighted`, `strained`, `focused`; `armL` / `armR`
  angles (0 = down, 90 = out/forward, 180 = up) with flipper-hands; optional `hold` prop drawn
  into a flipper (feather, pencil, clipboard, knob); `look` (−1…1, pupils/head); `talk` (0…1
  mouth flutter); automatic breathing bob and blinking on the frame clock.
- Ink strokes `#1E1B18`, flat palette fills, no text on the figure.

## Scene kind `walter` — schema and acts

```ts
// packages/pipeline/episodes/scenes.ts
export const WALTER_ACTS = [
  'tickle', 'tickleCompare', 'gentleStroke',
  'brainCopy', 'cerebellumDesk', 'volumeKnob',
  'studyScans', 'cableLink', 'delayArc',
] as const;
export interface WalterItem { label: string; value: string; amount: number /* 0–100 */; }
export interface WalterSceneProps {
  act: WalterAct;
  lines: string[];            // 1–4 headline lines
  highlightIndex?: number;    // one line on mustard
  note?: string;              // small line under the stage
  source?: string;            // small source tag
  // act-specific (all validated by zod):
  payoff?: boolean;           // tickle: knowing smile + inviting gesture (S10)
  items?: WalterItem[];       // tickleCompare / gentleStroke / studyScans / delayArc
  command?: string; copy?: string; target?: string;            // brainCopy labels
  when?: string; where?: string; prediction?: string;          // cerebellumDesk labels
  from?: number; to?: number; knowLabel?: string;              // volumeKnob 0–100 + bubble text
  year?: string;              // studyScans ("1998")
  strength?: number; touch?: string;                           // cableLink 0–100, touch-area label
  delayMs?: number;           // delayArc ("200 ms")
}
```

Validation mirrors `storyProps`: `act` enum; `lines` 1–4; `highlightIndex` in range;
`tickleCompare`/`gentleStroke`/`studyScans`/`delayArc` need exactly two `items`;
`brainCopy`/`cerebellumDesk`/`volumeKnob`/`cableLink` need their required params;
`studyScans` needs `year`; `delayArc` needs `delayMs`. `parseScene` picks the schema per kind.

### Episode 005 shot plan (approved script, new pictures)

Every shot keeps its id, beat, spoken line, keywords, `durationHint` and SFX. Headlines reuse
the approved script's Bildtext ideas shortened to poster lines; full copy is reviewed in the
animated G2 preview.

| # | Voice (unchanged) | Act + what moves | Headline (proposed) | Sounds (existing) |
|---|---|---|---|---|
| 01 | Kitzel dich selbst. Es kitzelt nicht. | `tickle`: Walter in teal armchair, flipper holds cream feather swishing over his own open palm; deadpan brow, blink; tiny "nothing" ripple / cricket. Static from frame 0 (thumbnail/loop). | Kitzel dich selbst. / **Es kitzelt nicht.** | feather-swoosh 0.0, ding 0.4 |
| 02 | Fremde Finger kitzeln sofort. Deine eigene Hand? Fast nichts. | `tickleCompare`: split stage. Left: a foreign feather/flipper tickles Walter → big laugh bounce + expanding laugh rings, label "Fremde Finger · sofort". Right: Walter tickles own palm → flat, bored, tiny ripple, label "Eigene Hand · fast nichts". | Fremde Finger: / **sofort.** / Eigene Hand: fast nichts. | tickle-giggle 0.0, cricket-chirp +2.4 |
| 03 | Der Grund: Bevor du dich bewegst, schickt dein Gehirn eine Kopie des Befehls ins Kleinhirn. | `brainCopy`: retro brain profile with labelled regions; a glowing mustard copy-token (flipper-move symbol) zips along a dashed path into the cerebellum; Walter points with pencil. | Der Grund: / **Kopie ins Kleinhirn** | whoosh-paper +1.2 |
| 04 | Das Kleinhirn rechnet aus, wann und wo deine Hand ankommt – und sagt die Berührung voraus. | `cerebellumDesk`: cerebellum as a tiny control desk with retro time dial and palm map with crosshair; dashed prediction arrow aligns; Walter points. | Das Kleinhirn / **rechnet voraus** | clock-tick 0.0 |
| 05 | Kommt sie genau wie vorhergesagt, dämpft dein Gehirn das Signal. Es weiß ja: Das bin ich. | `volumeKnob`: Walter twists a big retro volume knob down; tap-wave shrinks on its way to the touch centre; thought bubble "Das bin ich" with walrus silhouette. | Signal gedämpft: / **Das bin ich.** | balloon-deflate 0.0 |
| 06 | Schon 1998 zeigte eine Hirn-Studie: Bei eigenen Berührungen bleibt das Tastzentrum leiser. | `studyScans`: Walter as researcher with clipboard before an experiment board; two brain-scan cards — foreign feather: large tomato spot; own flipper: small pale spot; retro scanner ring sweeps. | Studie 1998: / **Tastzentrum leiser** | pencil-tick 0.0 |
| 07 | Je stärker dein Kleinhirn mit dem Tastzentrum verbunden ist, desto weniger kitzelt es. | `cableLink`: cerebellum node ↔ touch-strip node joined by a thick glowing mustard cable with travelling sparks (strength drives thickness), palm with tiny swirl below; Walter nods. | Starke Verbindung, / **weniger Kitzel** | rubber-band-pluck 0.0 |
| 08 | Schon eine Verzögerung von 200 Millisekunden genügt: Dann wird die eigene Berührung deutlich kitzliger. | `delayArc`: Walter at retro lab table, feather leaves own palm; dashed arc + "200 ms" dial; touch arrives late as double wave; Walter's eyes widen in surprise. | Nur 200 ms: / **schon kitzliger** | echo-boop +0.2 |
| 09 | Ganz weg ist es nicht: Leichtes Streicheln kitzelt auch bei eigener Hand ein bisschen – das Lach-Kitzeln nicht. | `gentleStroke`: Walter in armchair strokes own forearm lightly with feather, small amused look; two bubbles — tiny tingle swirl ("Streicheln · ein bisschen") vs laughing face with thick tomato X ("Lach-Kitzeln · nein"). | Streicheln: ein bisschen. / **Lach-Kitzeln: nein.** | toy-squeak +0.2, giggle-burst +1.8 |
| 10 | Dein Gehirn ist schneller als du. Also: Kitzel jemand anderen. | `tickle` `payoff: true`: same framing as S01 (armchair, feather on palm), now knowing smile + flipper inviting to the side; thought bubble: laughing face, a second person, feather. Loop-back 0.8 s = S01 frozen frame 0. | Dein Gehirn ist schneller. / **Kitzel jemand anderen.** | feather-swoosh 0.0, ding 0.4 |

Renderer files:
- `scenes/walter/Walter.tsx` — rig; `stage.tsx` — `Stage`, `PaperBackdrop` (grain + drifting
  shapes per act), `ramp`, `useSpring`, `Headline`, `Note`, `SourceTag`; `props.tsx` — reusable
  SVG pieces (`Feather`, `Brain`, `Palm`, `Bubble`, `Wave`, `Dial`, `Knob`, `Spark`, `Arrow`,
  `Armchair`); `WalterScene.tsx` — act switch + shared layout (push-in, headline, source);
  act groups `TicklingActs.tsx`, `BrainActs.tsx`, `StudyActs.tsx`.
- `SceneRenderer.tsx` in `src/render/` maps `scene.kind === 'walter'` to `<WalterScene>`;
  `Shot.tsx` renders `shot.scene` through it (loop-back scene renders on `frozenFrame: 0`
  through `<Freeze>` exactly like Deep Build Lab); no `<Img>` path is used when `scene` is set.
- `CaptionOverlay.tsx`: bottom teal plate, cream Anton, mustard spoken word, frame 0 clean.

## Pipeline and channel changes

- `channels/wissens-walter/pipeline.config.ts`: `scenes: true`, `promptBased: false`,
  `loopSeamQa: true`, `syncPromptsFromSheet: false`, `promptsMode: 'shot-sheet'`; scaffold text
  and upload checklist rewritten for the animated look (checklist says "all scenes drawn in
  Remotion code, no generated images"). `maxEpisodeSec` 55, target 25–55, 8–26 shots stay.
- `package.json`: add `episode:contact` (channel-local animated contact sheet, adapted from
  Deep Build Lab with Walter palette) and keep `qa`, `episode:*`; remove `gemini:check` from
  Walter's scripts. `episode:images`/Gemini is no longer part of the Walter flow.
- `prompts.md` for scene episodes: `episode:prompts -- 005` writes the shot sheet (no Gemini
  prompts).
- `src/cli/episode-contact.ts` + `src/contact/episode-sheet.ts`: one 0.5-scale preview video
  (concurrency 3) + HTML where each card loops its own seconds; stills for posters. The G2 gate
  for Walter is this animated preview (no image picks). When `work/captions.json` exists (005:
  G3 already passed), the preview manifest is built with `buildManifest(plan, captions, …)`
  and built from the real caption anchors, with the captions file staged into `build/public`
  and the caption plate visible; otherwise it uses `buildPreviewManifest` (caption-free,
  `durationHint` timing, like Deep Build Lab). No change to shared `preview.ts`.
- `packages/pipeline/episodes/scenes.ts` adds `'walter'` to `SCENE_KINDS`; Deep Build Lab's
  `src/render/SceneRenderer.tsx` gets a `default: throw new Error(\`unsupported scene kind\`)`
  guard (typecheck only, no behaviour change). Released `work/plan.json` of 001–004 get
  `"source": "capture"` on every shot so `episode:check -- 00x` stays valid with
  `scenes: true`; their content and `final.mp4` stay untouched.
- `work/plan.json` of 005: shots rewritten to `source: "scene"` with `walter` props; `refs`,
  `styleSuffix`, old prompts removed from the plan; audio block, captions, sfx untouched.
- Unchanged: `vo.mp3`, `raw.mp3`, `captions.json`, music, 12 SFX, `spoken.md`, `script.md`
  voice lines, `upload.md` texts (status line updated after build), episode 001–004 files.

## Gates for redoing 005

- **G1 (this document):** look + scene plan approved by the human.
- **G2:** animated contact sheet preview (`episode:contact -- 005`) opened in the browser;
  human approves motion or gives a change list. No images are generated.
- **G3:** already passed (existing voice take).
- **G4:** `episode:timeline -- 005`, `episode:build -- 005 --force`, `qa -- 005`, loop seam
  SSIM ≥ 0.99 (scenes + frozen frame 0), `final.mp4` reviewed by the human.
- **G5:** upload, unchanged, explicit human go; not part of this redo until G4 passes.

## Testing and docs

- TDD: scene schema tests in `packages/pipeline/episodes/scenes.test.ts` for the `walter` kind
  (accepts valid acts, rejects unknown act/missing props/out-of-range highlight); plan/timeline
  test with a scene-only Walter plan; Walter contact sheet test (ranges, escaping); pure helper
  tests in the renderer (act list, `ramp`/layout helpers). `npm run check` stays green.
- Wiki: update `channels/wissens-walter/content/bible/look.md` (new look, no generated images),
  `docs/wiki/look.md` (add "Mid-Century Motion" page or rewrite), episode 005 wiki page and
  `log.md`; update shared wiki only where a lesson is shared (e.g. "scene channels use an
  animated contact sheet at G2" if it belongs in `wiki/`). `npm run wiki:check` green.
- Old Gemini reference images (`content/bible/walter/*.png`, `episodes/005/work/shots/`) stay
  on disk as history (gitignored/raw), not used by the new look; `tools/ww-ref-prompts.mjs`
  and old `ww-*` tools are left alone unless they block typecheck.

## Not part of this

Episode 006 topic or script (needs a fresh G1 and topic choice), changing Deep Build Lab's
look or scenes (only the one-line `default` typecheck guard), changing the voice or the 005
script, uploading (G5), Instagram/TikTok account work, deleting old episode folders.

## What's left to the builder

Exact coordinates, timing curves and props inside each act; the final wording/line breaks of
the short headline lines and small labels (within the approved voice lines, shown at G2);
whether an act needs a small extra element for timing; the contact-sheet page styling.

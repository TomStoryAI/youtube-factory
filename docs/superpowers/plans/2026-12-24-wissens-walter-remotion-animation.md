# Wissens-Walter „Mid-Century Motion" Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Redo Wissens-Walter episode 005 (Selbstkitzeln) as a code-animated Remotion film with Walter the walrus as the main character, and make the animated look the channel's pipeline — no Gemini, no generated images.

**Architecture:** Extend the shared scene schema with a `walter` scene kind (zod-validated acts). Build the Walter renderer next to Deep Build Lab's pattern: one posable SVG rig (`Walter.tsx`), paper-world stage helpers, nine story acts, `SceneRenderer` + `Shot` scene branch, bottom caption plate, frozen frame-0 loop-back. A channel-local `episode:contact` renders a 0.5-scale animated preview from the real caption-anchored timeline and opens as the G2 contact sheet. Episode 005 keeps its approved script, voice take, captions, music and SFX; only pictures and config change.

**Tech Stack:** TypeScript, React 19, Remotion 4, SVG, zod 4, vitest, tsx, Biome.

**Spec:** `docs/superpowers/specs/2026-12-24-wissens-walter-remotion-animation-design.md`

## Global Constraints

- 1080×1920, 30 fps; episode 005 target 48.0 s incl. 0.8 s loop-back, hard cap 55 s.
- Palette tokens only: mustard `#E0A526`, teal `#1F5C63`, tealDark `#17474D`, cream `#F4E9D2`, tomato `#D6452F`, ink `#1E1B18`, walrus `#8B7F76`, walrusDark `#6F655E`, moustache `#EFE4C8`, tusk `#F8F1DD`, blue `#2F6FB3`. No pure black/white, no neon, no glossy 3D, no generated images.
- All text comes from Remotion (Anton for headline/captions, JetBrains Mono for labels/numbers/source).
- True loop: frame 0 of shot 01 is caption-free and pixel-identical to the last frame (loop-back scene rendered with `frozenFrame: 0` through `<Freeze>`); page 01 headline stands complete from frame 0.
- Episode 005 voice, captions, music, SFX, `spoken.md` voice lines stay unchanged; 12 SFX cues stay.
- Run channel commands in `channels/wissens-walter/`; root commands from the repo root. Never `npm install` inside a workspace.
- TDD: write the failing test first; `npm run check` green per commit; conventional commits.
- Gate: stop at **G2** after the animated contact preview is shown; no full `episode:build`, no upload before the human answers.
- Do not commit `build/`, `.secrets/`, `node_modules/`, raw media or final videos.

## Review Focus

- **Loop seam and frame 0:** `<Freeze frame={0}>` of scene 01 must render identically to episode frame 0, and captions must stay hidden on frame 0 → timeline test asserts the `-loop` shot carries `scene.frozenFrame === 0` + `motion static`; caption helper test asserts frame 0 has no active caption.
- **Schema drift between plan and renderer:** every act accepted by `parseScene({kind:'walter'})` must have a component in the act map → test iterating `WALTER_ACTS` against `ACT_COMPONENTS`.
- **Old episodes after the config flip:** 001–004 plans must keep validating under `scenes: true` → CLI check of all plans in verification step; unit test loads 001 plan with the Walter config.
- **Character pose geometry:** props held in flipper hands must follow the arm angles → pure `walterHands()` geometry test (angle 0 = down, 90 = out, 180 = up, flip mirrors x).
- **Contact preview accuracy:** with captions present the preview must use caption-anchored timings and show captions, without captions it falls back to `buildPreviewManifest` → unit test on `previewManifestFor()` in the sheet/CLI module.

---

### Task 1: Shared scene kind `walter` (schema + tests + Deep Build Lab guard)

**Files:**
- Modify: `packages/pipeline/episodes/scenes.ts`
- Modify: `packages/pipeline/episodes/scenes.test.ts`
- Modify: `channels/deepbuildlab/src/render/SceneRenderer.tsx`

**Interfaces:**
- Produces (exported from `@youtube-factory/pipeline/episodes/scenes`):
  - `WALTER_ACTS = ['tickle','tickleCompare','gentleStroke','brainCopy','cerebellumDesk','volumeKnob','studyScans','cableLink','delayArc'] as const`; `type WalterAct`
  - `interface WalterItem { label: string; value: string; amount: number }` (amount 0–100)
  - `interface WalterSceneProps { act: WalterAct; lines: string[]; highlightIndex?: number; note?: string; source?: string; payoff?: boolean; items?: WalterItem[]; command?: string; copy?: string; target?: string; when?: string; where?: string; prediction?: string; from?: number; to?: number; knowLabel?: string; year?: string; strength?: number; touch?: string; delayMs?: number }`
  - `SCENE_KINDS` includes `'walter'`; `SceneSpecMap['walter'] = WalterSceneProps`; `parseScene` validates with `walterProps`.
- Validation rules (in `superRefine`): `lines` 1–4; `highlightIndex` in range; `tickleCompare`/`gentleStroke`/`studyScans`/`delayArc` need `items` of exactly 2; `brainCopy` needs `command`, `copy`, `target`; `cerebellumDesk` needs `when`, `where`, `prediction`; `volumeKnob` needs `from`/`to` 0–100 and `knowLabel`; `cableLink` needs `strength` 0–100 and `touch`; `studyScans` needs `year`; `delayArc` needs integer `delayMs` 50–2000; item `amount` 0–100.

- [ ] **Step 1: Write the failing tests** in `scenes.test.ts`: update `SCENE_KINDS` expectation to include `'walter'`; add cases accepting each of the nine acts with valid props, and rejecting: unknown act, `lines: []`, five lines, out-of-range `highlightIndex`, `tickleCompare` with one item, `studyScans` without `year`, `delayArc` with `delayMs: 20`, `volumeKnob` with `from: 120`.
- [ ] **Step 2: Run `npx vitest run packages/pipeline/episodes/scenes.test.ts`** from repo root — fails (unknown kind `walter`).
- [ ] **Step 3: Implement** `WALTER_ACTS`, `WalterItem`, `WalterSceneProps`, `walterProps` zod schema, register in `SCENE_KINDS`/`SceneSpecMap`/`PROPS_SCHEMAS`. In `channels/deepbuildlab/src/render/SceneRenderer.tsx` add `default: throw new Error(\`unsupported scene kind: ${scene.kind satisfies never}\`)` (or typed helper) so the exhaustive switch compiles and behavior is unchanged.
- [ ] **Step 4: Run** `npx vitest run packages/pipeline/episodes/scenes.test.ts` and `npm run typecheck` — PASS.
- [ ] **Step 5: Commit** `feat(pipeline): add walter scene kind for animated story acts`.

### Task 2: Walter config flip, scripts, legacy plan migration

**Files:**
- Modify: `channels/wissens-walter/pipeline.config.ts`
- Modify: `channels/wissens-walter/package.json`
- Modify: `channels/wissens-walter/episodes/001..004-*/work/plan.json` (add `"source": "capture"` to every shot)
- Test: `channels/wissens-walter/src/config.test.ts` (new)

**Interfaces:**
- Config: `scenes: true`, `promptBased: false`, `loopSeamQa: true`, `syncPromptsFromSheet: false`, `promptsMode: 'shot-sheet'`, `styleSuffixFromLook: false`; keep `maxEpisodeSec: 55`, target 25–55, planShots 8–26, `whisperLanguage: 'de'`, `loopBackSeconds: 0.8`.
- Scaffold script notes say look `content/bible/look.md` „Mid-Century Motion" with `walter` scenes; upload checklist replaces image items with "all scenes drawn in Remotion code, no generated images; frame 0 caption-free and identical to last frame; loop seam QA passed".
- `package.json`: add `"episode:contact": "tsx src/cli/episode-contact.ts"`; remove `"gemini:check"`.

- [ ] **Step 1: Write failing test** `src/config.test.ts`: `config.format.scenes === true`, `promptBased === false`, `loopSeamQa === true`; `loadPlan('001', '..', config)` (root = channel dir) succeeds and shot 1 has `source: 'capture'`; a minimal Walter scene plan validates and exposes `scene.kind === 'walter'`.
- [ ] **Step 2: Run** `cd channels/wissens-walter && npx vitest run src/config.test.ts` — fails.
- [ ] **Step 3: Implement** config flip + package scripts + migrate 001–004 plans with a small node one-off (set `source: 'capture'` on shots missing `source`; validate JSON round-trip unchanged otherwise).
- [ ] **Step 4: Run** the test and `npm run episode:check -- 001`, `002`, `003`, `004` — pass.
- [ ] **Step 5: Commit** `feat(wissens-walter): switch channel to Remotion scenes, retire Gemini`.

### Task 3: Renderer foundation — theme, fonts, stage, Walter rig, shell

**Files:**
- Create: `channels/wissens-walter/src/render/theme.ts`, `scenes/walter/stage.tsx`, `scenes/walter/Walter.tsx`, `scenes/walter/props.tsx`, `scenes/walter/WalterScene.tsx` (act map placeholder, filled in Task 4)
- Create: `src/render/SceneRenderer.tsx`
- Modify: `src/render/Shot.tsx`, `Episode.tsx` (drop AmbientLayer), `CaptionOverlay.tsx` (bottom teal plate), `fonts.ts` (Anton + JetBrains Mono), `Root.tsx` (scene fallback props)
- Create tests: `src/render/theme.test.ts`, `src/render/scenes/walter/stage.test.ts`, `src/render/scenes/walter/Walter.test.ts`

**Interfaces:**
- `PALETTE` in `theme.ts` with the 11 tokens from Global Constraints.
- `stage.tsx`: `W = 1080`, `H = 1920`; `ramp(frame, from, to, a = 0, b = 1): number`; `useSpring(delay = 0, damping = 13, stiffness = 130): number`; `Stage({children})`; `PaperBackdrop({variant: 'room' | 'lab' | 'brain' | 'board'}): JSX.Element`; `Headline({lines, highlightIndex}): JSX.Element` (top block, Anton, mustard block on highlighted line, visible from local frame 0); `Note({text})`, `SourceTag({text})`.
- `Walter.tsx`: `type WalterMood = 'dry' | 'knowing' | 'bored' | 'surprised' | 'delighted' | 'strained' | 'focused'`; `Walter(props)` with `x, y, scale?, tilt?, flip?, mood?, armL?, armR?, look?, talk?`; `export function armVector(angleDeg: number, length = 250): {x: number; y: number}` (`0` down, `90` out, `180` up); `export function walterHands(pose: {x:number;y:number;scale?:number;tilt?:number;flip?:boolean;armL?:number;armR?:number}): {left:{x:number;y:number}; right:{x:number;y:number}}` (shoulders in rig space at `(-210, 430)` / `(210, 430)`, names are the walrus's own left/right before flip).
- `SceneRenderer.tsx`: `{scene: SceneSpec; durationInFrames: number}`; `case 'walter'` → `<WalterScene>`; wraps in `<Freeze frame={scene.frozenFrame}>` when defined; otherwise throws.
- `Shot.tsx`: when `shot.scene` is set, render `<SceneRenderer>` inside an `AbsoluteFill` with cream background (no `<Img>`, no motion transform).
- `CaptionOverlay.tsx`: bottom plate (`bottom: 150`, left 8 %, width 84 %), teal background, cream Anton 62, spoken word mustard `#E0A526` pop, returns `null` on frame 0; export pure `captionState(pages, frame, fps)` returning `{page, activeIndex} | null` for tests.
- `Episode.tsx`: remove `AmbientLayer` render/import.
- `fonts.ts`: `CAPTION_FONT` = Anton; `MONO_FONT` = JetBrains Mono 500/700.

- [ ] **Step 1: Write failing tests**: palette values; `ramp` clamps; `armVector(0)`≈`{0,250}`, `armVector(90)`≈`{250,0}`, `armVector(180)`≈`{0,-250}`; `walterHands` at scale 2 moves hands ±420 px and `flip` mirrors x; `captionState` returns null on frame 0 and finds the active token at a later frame.
- [ ] **Step 2: Run** `cd channels/wissens-walter && npx vitest run src/render` — fails.
- [ ] **Step 3: Implement** the files listed; rig extended from `walterEmblem()` geometry (head, glasses, brows, eyes, nose, whisker dots, tusks, moustache, smile, jacket, shirt, bow tie, pin, pencil) plus torso, two flipper arms/hands and expression logic.
- [ ] **Step 4: Run** channel tests + `npm run typecheck` in channel — PASS.
- [ ] **Step 5: Commit** `feat(wissens-walter): add Mid-Century Motion renderer foundation and walrus rig`.

### Task 4: Nine acts + episode 005 scene plan

**Files:**
- Create: `src/render/scenes/walter/TicklingActs.tsx` (`TickleAct`, `TickleCompareAct`, `GentleStrokeAct`), `BrainActs.tsx` (`BrainCopyAct`, `CerebellumDeskAct`, `VolumeKnobAct`, `CableLinkAct`, `DelayArcAct`), `StudyActs.tsx` (`StudyScansAct`)
- Modify: `src/render/scenes/walter/WalterScene.tsx` (act switch `ACT_COMPONENTS: Record<WalterAct, React.FC<ActProps>>`), `props.tsx`
- Modify: `episodes/005-warum-du-dich-nicht-selbst-kitzeln-kannst/work/plan.json` (scene shots, exact table below)
- Regenerate: `episodes/005.../prompts.md` via `npm run episode:prompts -- 005`
- Test: `src/render/scenes/walter/acts.test.ts`

**Interfaces:**
- `interface ActProps { props: WalterSceneProps; durationInFrames: number }`; `export const ACT_COMPONENTS: Record<WalterAct, React.FC<ActProps>>` exported from `WalterScene.tsx`.
- `WalterScene` composes: push-in wrapper `scale(1 + ramp(frame,0,durationInFrames)*0.035)`, `PaperBackdrop` variant per act (room: tickle/tickleCompare/gentleStroke; brain: brainCopy/cerebellumDesk/cableLink; lab: volumeKnob/delayArc; board: studyScans), act, `SourceTag`, `Headline`, `Note`.
- Animation beats per spec table: every act must move continuously (Walter breath/blink/mouth, prop motion, backdrop drift) and land the beat named in the spec.

**Episode 005 plan (keep id, beat, scriptLine, keywords, durationHint, sfx exactly; replace prompt/refs with scene):**

| id | scene.props |
|---|---|
| 01 | `{act:'tickle', lines:['Kitzel dich selbst.','Es kitzelt nicht.'], highlightIndex:1}` |
| 02 | `{act:'tickleCompare', lines:['Fremde Finger kitzeln sofort.','Eigene Hand: fast nichts.'], highlightIndex:1, items:[{label:'Fremde Finger',value:'sofort',amount:100},{label:'Eigene Hand',value:'fast nichts',amount:12}]}` |
| 03 | `{act:'brainCopy', lines:['Der Grund:','Kopie ins Kleinhirn'], highlightIndex:1, command:'Bewegung', copy:'Kopie', target:'Kleinhirn'}` |
| 04 | `{act:'cerebellumDesk', lines:['Das Kleinhirn','rechnet voraus'], highlightIndex:1, when:'wann?', where:'wo?', prediction:'Vorhersage'}` |
| 05 | `{act:'volumeKnob', lines:['Signal gedämpft:','Das bin ich.'], highlightIndex:1, from:85, to:20, knowLabel:'Das bin ich'}` |
| 06 | `{act:'studyScans', lines:['Studie 1998:','Tastzentrum leiser'], highlightIndex:1, year:'1998', items:[{label:'Fremde Feder',value:'laut',amount:100},{label:'Eigene Hand',value:'leise',amount:22}], source:'Blakemore, Wolpert & Frith, 1998'}` |
| 07 | `{act:'cableLink', lines:['Starke Verbindung,','weniger Kitzel'], highlightIndex:1, strength:85, touch:'Tastzentrum'}` |
| 08 | `{act:'delayArc', lines:['Nur 200 ms:','schon kitzliger'], highlightIndex:1, delayMs:200, items:[{label:'sofort',value:'kaum Kitzel',amount:15},{label:'200 ms später',value:'kitzliger',amount:100}]}` |
| 09 | `{act:'gentleStroke', lines:['Streicheln: ein bisschen.','Lach-Kitzeln: nein.'], highlightIndex:1, items:[{label:'Streicheln',value:'ein bisschen',amount:22},{label:'Lach-Kitzeln',value:'nein',amount:0}]}` |
| 10 | `{act:'tickle', payoff:true, lines:['Dein Gehirn ist schneller.','Kitzel jemand anderen.'], highlightIndex:1}` |

Each shot: `"source": "scene"`, keep `"motion": "static"` (ignored for scenes). Plan top-level: drop `imageOptions`, `styleSuffix`, `refs`; keep `id`, `title`, `slug`, `sourceScript`, `script`, `targetDuration: 48`, `audio`.

- [ ] **Step 1: Write failing test** `acts.test.ts`: `Object.keys(ACT_COMPONENTS)` equals `WALTER_ACTS` set; scene props of every 005 plan shot pass `parseScene` (read the plan JSON via `fs`); `buildTimeline` on the 005 plan + `work/captions.json` keeps the existing boundaries (0, 2.48, 6.52, 11.26, 16.18, 21.04, 26.81, 31.11, 36.63, 42.44, 47.2, 48) and the `10-loop` shot has `loopBack: true`, `motion.type === 'static'`, `scene.frozenFrame === 0`.
- [ ] **Step 2: Run** channel tests — fails.
- [ ] **Step 3: Implement** the nine acts and the plan. Keep `BrainCopyAct` etc. understandable: draw regions from simple SVG shapes/curves; animate tokens along paths with `ramp`; use `walterHands` for held feather/pencil/clipboard.
- [ ] **Step 4: Run** channel tests, `npm run episode:prompts -- 005`, `npm run episode:check -- 005`, `npm run typecheck` — pass.
- [ ] **Step 5: Commit** `feat(wissens-walter): add tickling story acts and animated 005 plan`.

### Task 5: Animated contact sheet CLI for Walter

**Files:**
- Create: `src/cli/episode-contact.ts`, `src/contact/episode-sheet.ts`, `src/contact/episode-sheet.test.ts`
- Uses `package.json` script from Task 2.

**Interfaces:**
- `episode-sheet.ts`: `escapeHtml(value: string): string`; `interface PreviewClips { src: string; ranges: Record<string, [number, number]> }`; `renderEpisodeContactHtml(plan, stills: Record<string,string>, clips?: PreviewClips): string` with Walter palette (cream page, teal text, mustard accents), one card per shot with looping `<video class="clip">` when clips exist, tags `scene`/`walter`/sfx cues, spoken line; full preview player; German/English labels fine.
- `previewManifestFor(plan, paths, config, root = '.')` (in `episode-contact.ts` or a small `src/contact/preview.ts` exported for test): if `existsSync(paths.captions)` → read captions, return `buildManifest(plan, captions, paths, config)` (parse via `parseEpisode(manifest, config)`); else return `buildPreviewManifest(plan, paths, config)`. Also returns `withCaptions: boolean`; copies captions to `build/public/<paths.captions>` when used.
- CLI: prints `wrote <contact> (N shots, animated/stills only)`, renders `work/shots/stills/preview.mp4` with `remotionCli` `--scale=0.5 --concurrency=3 --muted`, extracts each shot still at `start + 0.8*(end-start)` with ffmpeg.

- [ ] **Step 1: Write failing tests** for `escapeHtml` and `renderEpisodeContactHtml` (card per shot, video data-start/end when clips given, script injected only with clips) and for `previewManifestFor` using the 005 plan + a tiny temp captions fixture (captions path chosen, captionsFile present) vs missing captions (no captionsFile).
- [ ] **Step 2: Run** tests — fail.
- [ ] **Step 3: Implement** CLI + sheet; reuse `buildManifest`, `buildPreviewManifest`, `remotionCli`, `stagedPath`.
- [ ] **Step 4: Run** tests — pass.
- [ ] **Step 5: Commit** `feat(wissens-walter): add animated contact sheet preview`.

### Task 6: Docs and wiki for Mid-Century Motion

**Files:**
- Modify: `channels/wissens-walter/content/bible/look.md`, `README.md`, `docs/wiki/look.md`, `docs/wiki/index.md`, `docs/wiki/episode-005-kitzeln.md`, `docs/wiki/log.md`, `episodes/005.../script.md` (note that pictures are animated scenes; VO and Text unchanged)

**Rules:** OKF-v0.3 — concept frontmatter `generated.at` now UTC, `status: draft`, sources must exist (`repo:docs/superpowers/specs/2026-12-24-wissens-walter-remotion-animation-design.md`, `repo:channels/wissens-walter/src/render/scenes/walter/Walter.tsx`); `log.md` no frontmatter, newest entry on top `## 2026-12-24`.

- [ ] **Step 1:** Rewrite `content/bible/look.md` as „Mid-Century Motion": style DNA, palette, Walter rig + moods, headline/caption layout, acts list, true loop, „no generated images / no Gemini", forbidden list.
- [ ] **Step 2:** Update wiki pages + log + README pipeline (no Gemini; `episode:contact`; `episode:check`; build).
- [ ] **Step 3:** Run `npm run wiki:check` from repo root — pass.
- [ ] **Step 4: Commit** `docs(wissens-walter): document Mid-Century Motion look and pipeline`.

### Task 7: Render animated G2 preview and stop at the gate

- [ ] **Step 1:** From `channels/wissens-walter`: `npm run episode:check -- 005` (ok) and root `npm run check` (all green).
- [ ] **Step 2:** `npm run episode:contact -- 005` — renders preview video + stills + `work/shots/contact.html`.
- [ ] **Step 3:** Open `work/shots/contact.html` in the user's browser (memory rule) and inspect several stills / the preview yourself for obvious layout bugs.
- [ ] **Step 4:** Show the user the contact sheet path and summarize; **stop at G2** and wait for approval or a change list. Do not run `episode:build` yet.

### Task 8 (after G2 approval): final build, QA, G4

- [ ] `npm run episode:timeline -- 005` → 48.0 s manifest with scene shots + `-loop` frozen scene; check timings unchanged (0 / 2.48 / 6.52 / 11.26 / 16.18 / 21.04 / 26.81 / 31.11 / 36.63 / 42.44 / 47.20 / 48).
- [ ] `npm run episode:build -- 005 --force` → render + mix + QA + loop seam (SSIM ≥ 0.99). If SSIM fails, re-render visual with `npx remotion render src/render/index.ts Episode build/out/005-visual.mp4 --props=episodes/005.../work/episode.json --crf=14 --jpeg-quality=95`, re-mix and QA.
- [ ] `npm run qa -- 005`; update `upload.md` status, episode wiki page and log; root `npm run check`; commit; **stop at G4** for human review.

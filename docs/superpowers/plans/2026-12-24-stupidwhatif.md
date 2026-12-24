# Stupid What If Implementation Plan

**Goal:** A new channel whose episodes are data files a small model can write.
**Architecture:** Loose `cartoon` kind in the shared schema; strict schema, drawing kit and check in the channel.
**Tech Stack:** Remotion, React SVG, zod, vitest. **Spec:** `../specs/2026-12-24-stupidwhatif-design.md`

## Global Constraints

- 1080x1920, 30 fps, 25-45 s, loop-back 0.8 s, frame 0 complete and caption-free.
- Colours only from `theme.ts`. No fonts or Remotion hooks inside thing drawings.
- Do not touch `youtube-upload/` (another session is editing it).

## Review Focus

- Unknown thing, pose or spot: the message names the shot and the allowed words.
- Two things on one spot: check fails.
- A thing leaves before it enters: check fails.
- First shot with an entrance: check fails, the loop would jump.
- Long bubble text: check fails instead of running off the frame.

## Tasks

- [x] 1. `profileOf` in `platformSession` (`tools/channel/config.mjs`); test in `config.test.mjs`.
- [x] 2. `cartoon` in `SCENE_KINDS`; test in `scenes.test.ts`.
- [x] 3. `src/cartoon/schema.ts`: `parseCartoon(input)`, `checkShots(shots): string[]`; tests for Review Focus.
- [x] 4. Kit: `theme.ts`, `Face.tsx`, `Dave.tsx`, `things.tsx`, `sets.tsx`, `Cartoon.tsx`; palette test.
- [x] 5. Renderer, captions, channel art, contact sheet, catalogue generator with freshness test.
- [x] 6. Episode 001: script, spoken text, plan, animated preview.
- [ ] 7. Skill, wiki, README; all parts of `npm run check` green.
- [x] 8. YouTube channel created, id stored. Stop at G1.

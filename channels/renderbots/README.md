# Clanker Studio

Formerly Render Bots; the folder and scripts keep the slug `renderbots`.

English YouTube Shorts: AI bots get the same 3D job, we measure the results and set them in motion.

- Look `content/bible/look.md`, voice `content/voice.md`, trend searches `content/trends.json`
- Wiki `docs/wiki/index.md`, design `docs/superpowers/specs/2026-12-23-renderbots-design.md`

## From test to film

```bash
npm run trends -- renderbots                        # repo root: what gets views now
node tools/bench/run.mjs --out <dir> --sculta <pkg>  # same task for both tools; render nothing meanwhile
node tools/bench/summary.mjs <out.json> <run dirs>   # evidence file
<python> tools/blender/clips.py <episode folder>     # clips, through the overload guard
node tools/audio/synth.mjs <episode folder>          # own music and sounds
npm run episode:voice -- 001 --force
node tools/audio/captions.mjs <episode folder>       # exact captions
npm run episode:timeline -- 001 --force && npm run episode:build -- 001 --force && npm run qa -- 001
```

Each shot is drawn in `src/render/Episode.tsx` by its id. The pictures in `work/shots/picked/` only
satisfy the shared pipeline.

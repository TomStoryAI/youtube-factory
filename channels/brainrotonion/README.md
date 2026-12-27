# BrainRotOnion

Onions. Polite at first. Then not anymore.

YouTube Shorts without a voice, 30 seconds, made to loop. Pictures: Three.js. Story, sounds and upload texts: `content/films.json`. Music: `tools/audio/score.mjs` (001) and `tools/audio/score<id>.mjs`. The creatures are precomputed by `tools/bake.mjs`, which `episode:animate` runs by itself.

```bash
npm run episode:animate -- 001 stills 0,1.5,4   # single pictures and a sheet in build/
npm run episode:animate -- 001 film             # final pictures
npm run episode:make -- 001                     # sounds, music, plan, upload texts
npm run episode:timeline -- 001 && npm run episode:build -- 001
npm run episode:release -- 001                  # upload, only after the human's go
```

Details: `docs/wiki/index.md`.

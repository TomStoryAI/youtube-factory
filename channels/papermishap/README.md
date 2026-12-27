# Paper Mishap

Pip has three seconds and three ways: A looks great, B looks sensible, C looks awful. A and B go wrong, C is right, and behind it wait the next three ways.

YouTube Shorts without words, 20 to 24 seconds, made to loop. One script per film in `tools/three/` (001 to 003: `tools/blender/`), story, sounds and upload texts in `content/films.json`.

```bash
npm run episode:animate -- 004 film   # pictures
node ../unfoldedwrong/tools/episode.mjs 004                 # sounds, plan, upload texts
npm run episode:timeline -- 004
npm run episode:build -- 004     # film with sound, all checks
npm run episode:release -- 004   # upload
```

Details: `docs/wiki/index.md`.

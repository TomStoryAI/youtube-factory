# Paper Mishap

Pip has three seconds and three ways: A looks great, B looks sensible, C looks awful. A and B go wrong, C is right, and behind it wait the next three ways.

YouTube Shorts without words, 20 to 24 seconds, made to loop. One script per film in `tools/blender/`, story, sounds and upload texts in `content/films.json`.

```bash
python ../unfoldedwrong/tools/blender/render.py papermishap 001 film    # pictures
node ../unfoldedwrong/tools/episode.mjs 001                 # sounds, plan, upload texts
npm run episode:timeline -- 001
npm run episode:build -- 001     # film with sound, all checks
npm run episode:release -- 001   # upload
```

Details: `docs/wiki/index.md`.

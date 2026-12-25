# Clay Thieves

A raccoon, a gull or a mouse steals something small. Payback follows within seconds. The calm orange cat has seen it all.

YouTube Shorts without words, 20 to 24 seconds, made to loop. One script per film in `tools/blender/`, story, sounds and upload texts in `content/films.json`.

```bash
python ../unfoldedwrong/tools/blender/render.py claythieves 001 film    # pictures
node ../unfoldedwrong/tools/episode.mjs 001                 # sounds, plan, upload texts
npm run episode:timeline -- 001
npm run episode:build -- 001     # film with sound, all checks
npm run episode:release -- 001   # upload
```

Details: `docs/wiki/index.md`.

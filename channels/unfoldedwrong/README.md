# Unfolded Wrong

A picture shows something bad. The paper unfolds and it was something else; the second fold turns it round once more. At the end everything folds back into the first picture.

YouTube Shorts without words, 20 to 24 seconds, made to loop. One script per film in `tools/blender/`, story, sounds and upload texts in `content/films.json`.

```bash
python ../unfoldedwrong/tools/blender/render.py unfoldedwrong 001 film    # pictures
node tools/episode.mjs 001                 # sounds, plan, upload texts
npm run episode:timeline -- 001
npm run episode:build -- 001     # film with sound, all checks
npm run episode:release -- 001   # upload
```

Details: `docs/wiki/index.md`.

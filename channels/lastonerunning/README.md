# Last One Running

Something huge is coming, and somebody has to make it to the end.

YouTube Shorts without words, 20 to 30 seconds, made to loop. Pictures: Three.js, drawn by the installed Chrome. Story, sounds and upload texts: `content/films.json`.

```bash
npm run episode:animate -- 001 stills 0,1.5,4   # single pictures and a sheet in build/
npm run episode:animate -- 001 draft            # whole film with little motion blur
npm run episode:animate -- 001 film             # final pictures
npm run episode:animate -- 001 play             # watch it live in the browser
npm run episode:make -- 001          # sounds, plan, upload texts
npm run episode:timeline -- 001 && npm run episode:build -- 001
npm run episode:release -- 001       # upload, only after the human's go
```

Details: `docs/wiki/index.md`.

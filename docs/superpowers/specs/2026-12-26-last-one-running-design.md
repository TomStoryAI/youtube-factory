# Last One Running: Three.js films without a voice

**Date:** 2026-12-26 · **Status:** first film drafted, waiting for G1

## Goal

A new channel whose films are drawn with Three.js and need no voice. Idea, rules and stories: `channels/lastonerunning/docs/wiki/look.md`.

## Design

- `tools/three/kit.js`: figures and animals. `world.js`: road, radar sign, name tags, dust. `e<id>.js`: one film as a function of time.
- `tools/three/render.mjs` opens the installed Chrome, asks for each picture and writes `build/public/clips/<id>/f_0000.jpg`, the format every silent channel uses. From there the existing pipeline takes over.
- A picture depends only on its time. So pictures can be drawn in any order, three pages work at once, and the last picture fits the first.
- The small server listens on 127.0.0.1 only and serves only `.js` and `.html` from the film folder and from Three.js.

## Checks

- Tests: the radar follows the facts of the film, the end equals the start, the server refuses other files.
- `episode:build` checks format, loudness and loop as for every silent channel.

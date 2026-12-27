# Log

## 2026-12-27

**Update** New look from film 004 on: lit paper theatre in Three.js, dusk ([Look](look.md)). The human found the old look ugly and chose dusk over day.
Films 001 to 003 stay with Blender in `animation.json`. Film 004 "Which Balloon Would You Grab?" is uploaded and scheduled for 2026-12-28 20:00.

**Update** Rendering on a laptop with two graphics cards: Chrome took the slow one (3 pictures a second in draft). With `--force_high_performance_gpu`
it was about 18. The flag is not in the shared renderer yet.

**Fix** The loop check failed (0.986, needs 0.99) although the first and last picture were the same file: only the compression differed.
`packages/pipeline/episodes/build.ts` now gives the first and last three pictures a fixed quality (`q=6`): 0.996. Moving the key frame to the
very last picture made it worse (0.974). Test such changes on the real ends of the film; a clip of six pictures gave the wrong answer.

## 2026-12-25

**Creation** Channel created from the YouTube Factory template.

**Update** First three films made with our own kit, no voice; look page and picture of the channel written.

**Update** Released on YouTube: 1 [Only One Door Is Safe](https://www.youtube.com/shorts/wEaqh2Ar_Fw) public on Dec 25;
2 [Gold, Stone or Thread](https://www.youtube.com/shorts/__8MEi0sRu4) planned for Dec 26, 20:00;
3 [Which Rope Would You Pull](https://www.youtube.com/shorts/267c6QYPlsg) planned for Dec 27, 20:00. Compare views and swipe-aways 48 hours after each launch.

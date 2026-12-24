# Voice

**Voice:** "Older Joe", ID `qxePw1S1QmBgjlU3GIy5` (chosen by the agent for 001, published 2026-12-24). Keep it
unless the human wants another one.

How 001 was made: one take of the whole script with tags such as `[deadpan]`, then
`npm run episode:voice -- 001 --max-pause 0.26 --atempo 1.14`. The voice has sharp peaks; if QA says the
video is too quiet, compress `vo.mp3` lightly (`acompressor=threshold=-22dB:ratio=3:attack=4:release=90:makeup=2`).

- One English narrator, calm and deep, like a nature documentary about a very small animal.
- Never amused. Short pause after every full stop; the pause is where the laugh goes.
- Model `eleven_v4`, about 155 words per minute.
- Not the voices of the other channels: Elderbark (Pumper Papst), Marcus (Deep Build Lab), Hope (Clanker
  Studio), Rainer Dubois (Wissens-Walter).

Since 002: `--max-pause 0.2 --atempo 1.2` and the same light compression; about 85 words become 28 seconds.
If you cut a silent gap into `vo.mp3`, check `captions.json`: Whisper pulls the next word into the gap.

## Sound

- Few, dry sounds that hit the action: chewing, a small drum hit, one quack. See `wiki/sound-design.md` at the
  repo root.
- Quiet, serious music, as in an old school film. It must not know that it is a comedy.
- Our own waltz: `node tools/make-music.mjs`; copy it into `work/audio/music/` of the episode, gain −3 dB.
- Our own cartoon sounds: `node tools/make-sfx.mjs <folder>` (duck, fanfare, squeak, creak, slam, farts, meow,
  purr, bells, ding, sneeze, whoosh, typing, stretch).
- Free sounds: `fetch-sfx.mjs`. The site allows 10 searches a day, so plan them, and it overwrites
  `SOURCES.md` on every run.
- **Phones play almost nothing below 500 Hz.** Measure a key sound with
  `-af highpass=f=500,volumedetect`; the big gag should be at least as loud there as the voice.
- A sound on top of a word changes the word: "fart" became "fight". Transcribe the final mix with Whisper.
- Never place a sound on the punch word or on "Day ...". Put it just after.
- Sources and licences go into `content/library/audio/*/SOURCES.md`.

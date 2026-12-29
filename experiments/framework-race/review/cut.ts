/** Review cut 3, timed by the real voice. One bar of music is 2 s. */
export const FPS = 60;
export const BAR = 2;
export const TOTAL = 24;
/** The voice says "Pick fast, because..." first; the film moves it to its end. The recording is silent here. */
export const VOICE_CUT = 2.0;
/** Where "Pick fast, because..." starts in the film. */
export const VOICE_TAIL = TOTAL - VOICE_CUT;

type Word = readonly [text: string, from: number, to: number];
/** Words as shown, with their seconds in the recording as ElevenLabs reports them. */
const SPOKEN: readonly (readonly Word[])[] = [
  [['Things', 2.04, 2.32], ['are', 2.36, 2.4], ['getting', 2.48, 2.72], ['more', 2.8, 2.96], ['beautiful', 3.04, 3.44], ['by', 3.52, 3.68], ['the', 3.72, 3.76], ['second.', 3.92, 4.64]],
  [['Amazing', 4.88, 5.44], ['scenes', 5.52, 5.84], ['pop', 5.92, 6.08], ['up', 6.16, 6.24], ['from', 6.32, 6.48], ['almost', 6.56, 6.96], ['nothing.', 7.04, 7.6]],
  [['This', 8.08, 8.32], ['is', 8.48, 8.56], ['p5.js.', 8.72, 9.84]],
  [['This', 10.24, 10.56], ['is', 10.72, 10.8], ['GSAP.', 10.88, 11.76]],
  [['And', 11.84, 11.92], ['this', 12, 12.32], ['is', 12.48, 12.56], ['Three.js.', 12.64, 13.68]],
  [['Same', 13.92, 14.16], ['AI,', 14.24, 14.88], ['new', 14.96, 15.12], ['framework,', 15.2, 15.92], ['new', 16, 16.16], ['look.', 16.24, 16.56]],
  [['We', 16.96, 17.04], ['never', 17.12, 17.28], ['asked', 17.36, 17.56], ['for', 17.6, 17.68], ['trees,', 17.76, 18.2], ['by', 18.24, 18.32], ['the', 18.36, 18.4], ['way.', 18.48, 18.72]],
  [['This', 19.2, 19.36], ['PixiJS', 19.44, 20.16], ['one', 20.24, 20.4], ['is', 20.48, 20.56], ['even', 20.68, 20.8], ['made', 20.88, 20.96], ['of', 21.04, 21.12], ['fish.', 21.2, 21.68]],
  [['Which', 22.16, 22.32], ['one', 22.4, 22.48], ['do', 22.52, 22.56], ['you', 22.64, 22.72], ['like', 22.8, 22.88], ['most?', 22.96, 23.52]],
  [['Pick', 0, 0.24], ['fast,', 0.32, 0.88], ['because...', 0.96, 1.9]],
];
const film = (t: number) => (t < VOICE_CUT ? t + VOICE_TAIL : t - VOICE_CUT);
const words = SPOKEN.map((line) => line.map(([w, from, to]) => ({ w, from: Math.round(film(from) * FPS), to: Math.round(film(to) * FPS) })));
/** A line and its picture come a moment before the first word. */
const starts = words.map((line, i) => (i ? line[0].from - 5 : 0));
const FRAMES = TOTAL * FPS;
export const LINES = words.map((line, i) => ({ words: line, from: starts[i], frames: (starts[i + 1] ?? FRAMES) - starts[i] }));

/** `line` is where a picture begins; it runs on until the next one. `at` is the frame inside the clip. */
const PICTURES = [
  { show: 'trees', line: 0, at: FRAMES - starts[8] },
  { show: 'p5', line: 1, at: 0 },
  { show: 'gsap', line: 3, at: 3.2 * FPS },
  { show: 'three', line: 4, at: 2.8 * FPS },
  { show: 'canvas', line: 6, at: 3 * FPS },
  { show: 'fish', line: 7, at: 4 * FPS },
  // Ends one frame before the first shot goes on: that is the loop.
  { show: 'trees', line: 8, at: 0 },
];
export const SHOTS = PICTURES.map((p, i) => ({ show: p.show, at: p.at, from: starts[p.line], frames: (PICTURES[i + 1] ? starts[PICTURES[i + 1].line] : FRAMES) - starts[p.line] }));

/**
 * Music and sounds for a film cut from clips: the soft wooden tune of 034 under everything, and one sound for every movement one sees.
 * An event is [second, kind, note?, seconds?]: heave, pop, wobble, slide, step, look.
 */
import { hall } from '../domino/sound.mjs';
import { jelly, kalimba, mwip, pop, STEP, slide, thumb } from '../door/sound.mjs';
import { RATE } from '../race/sound.mjs';

const MELODY = [
  72, 0, 76, 79, 0, 76, 74, 0, 72, 0, 69, 72, 0, 74, 72, 0, 71, 0, 74, 79, 0, 74, 71, 0, 72, 76, 0,
  74, 72, 0, 67, 0,
];
const BASS = [48, 55, 45, 52, 43, 50, 48, 55];
const CHORD = [
  [64, 67],
  [60, 64],
  [62, 67],
  [64, 67],
];
/** kind → [sample, loudness, room] */
const SOUND = {
  heave: (note = 55, long = 0.25) => [mwip(note, long), 0.36, 0.15],
  pop: (note = 340) => [pop(note), 0.85, 0.35],
  wobble: (note = 98) => [jelly(note), 0.42, 0.12],
  slide: (note = 60, long = 0.6) => [slide(note, long), 0.2, 0.25],
  step: (note = 72) => [kalimba(note, 0.25), 0.16, 0.25],
  look: (note = 55) => [kalimba(note, 0.9), 0.32, 0.35],
};

/** `parts`: [{ from, lift, hush }]: every smaller hole lifts the tune; hush: only the bass goes on. */
export function score(seconds, parts, events) {
  const total = Math.round(seconds * RATE);
  const dry = [new Float32Array(2 * total), new Float32Array(2 * total)];
  const send = [new Float32Array(2 * total), new Float32Array(2 * total)];
  // Everything twice, only the second round is kept: the end rings into the start.
  const put = (sample, at, gain, pan = 0, wet = 0.18) => {
    for (const round of [0, total]) {
      const from = Math.round(at * RATE) + round;
      for (let i = Math.max(0, -from); i < sample.length && from + i < 2 * total; i++)
        for (const s of [0, 1]) {
          const x = sample[i] * gain * Math.min(1, s ? 1 + pan : 1 - pan);
          dry[s][from + i] += x;
          send[1 - s][from + i] += x * wet;
        }
    }
  };
  const part = (t) => parts.findLast((p) => t >= p.from - 0.01);
  for (let i = 0; i < Math.round(seconds / STEP); i++) {
    const t = i * STEP;
    const { lift = 0, hush = false, still = false } = part(t);
    if (still) continue;
    const note = MELODY[i % 32];
    if (note && !hush)
      put(kalimba(note + lift), t + (i % 2 ? 0.03 : 0), 0.2, i % 4 ? 0.18 : -0.18, 0.32);
    if (i % 2 === 0) put(thumb(BASS[(i / 2) % 8] + lift), t, hush ? 0.2 : 0.26, 0, 0.08);
    if (i % 4 === 2)
      for (const [k, n] of CHORD[Math.floor(i / 8) % 4].entries())
        put(kalimba(n + lift, 0.6), t + 0.012 * k, 0.085, k ? 0.3 : -0.3, 0.3);
  }
  for (const [at, kind, note, long] of events) {
    if (!SOUND[kind]) throw new Error(`no sound for ${kind}`);
    const [sample, gain, wet] = SOUND[kind](note, long);
    put(sample, at, gain, 0, wet);
  }
  const wet = send.map(hall);
  return dry.map((side, s) => {
    // A cloth over everything: nothing sharp is left.
    let [a, b] = [0, 0];
    return side
      .map((x, i) => {
        a += (Math.tanh((x + wet[s][i] * 0.55) * 1.1) - a) * 0.42;
        b += (a - b) * 0.42;
        return b;
      })
      .slice(total);
  });
}

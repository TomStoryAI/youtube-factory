/** The music is as unimpressed as the cat: a lullaby that goes on while everybody roars far away. Only the cucumber
 * stops it. Two ways to play it: 'dream', a real harp over soft strings, and 'calm', the clock and the wood of the bread film. */
import { cut, knock, PLAYED, play, strings, thump } from '../kit/real.mjs';
import { air, all, desk, flump, pad, popp, VOICES } from '../kit/voices.mjs';
import { RATE } from '../race/sound.mjs';
import { GUESTS, SECONDS, TIMES } from './model.mjs';

/** One note of the lullaby, and one key for every guest. */
const STEP = 0.28;
const KEYS = [
  { bass: 41, notes: [53, 60, 65, 69] },
  { bass: 43, notes: [55, 62, 67, 70] },
  { bass: 45, notes: [57, 64, 69, 72] },
  { bass: 46, notes: [58, 65, 70, 74] },
  { bass: 36, notes: [55, 60, 64, 72] },
];
const WALK = [0, 1, 2, 3, 2, 1];

/** A soft spring that lets go: up two octaves, wobbling less and less. No metal in it. */
function spring(seconds) {
  const out = new Float32Array(Math.round(seconds * RATE));
  let phase = 0;
  for (let i = 0; i < out.length; i++) {
    const u = i / out.length;
    const t = i / RATE;
    const wobble = 1 + 0.2 * (1 - u) ** 2 * Math.sin(2 * Math.PI * 11 * t);
    phase += (2 * Math.PI * 120 * 4 ** (u ** 0.8) * wobble) / RATE;
    const loud = Math.min(1, t / 0.012) * (1 - u) ** 1.2;
    out[i] = loud * (Math.sin(phase) + 0.35 * Math.sin(2 * phase) + 0.12 * Math.sin(3 * phase));
  }
  return out;
}

const STYLES = {
  dream: {
    note: (m, s = 1.5) => PLAYED.harp(m, s),
    deep: (m, s = 1.2) => play('bass', m, s, { fall: s / 2 }),
    bed: (notes, s) => strings(notes, s),
    bedGain: 0.07,
    small: (m) => PLAYED.harp(m, 0.7),
    land: (put, at) => {
      put(thump('bdrum_mp_1', { from: 0.03, long: 1.1 }), at, 0.4, 0, 0.3);
      put(knock(41, 0.5), at, 0.4, 0, 0.3);
    },
    clock: 0,
    roar: 0.3,
  },
  calm: {
    note: (m, s = 1.1) => VOICES.tiptoe(m, s),
    deep: (m, s = 0.8) => VOICES.marimba(m, s),
    bed: (notes, s) => pad(notes, s),
    bedGain: 0.03,
    small: (m) => popp(m + 5, 0.045),
    land: (put, at) => put(flump(47, 0.5, 0.03), at, 0.5, 0, 0.25),
    clock: 1,
    roar: 0.2,
  },
};

/** `opening` as in film.js: from above everybody roars at once, and both new ones have a camera that flies. */
export function compose(purr, style = 'calm', opening = 'jaws') {
  const { put, hum, mix } = desk(SECONDS);
  const { all: together, hush, roll, rest, see, know, go, space, back, look, flee, land } = TIMES;
  const [_rex, dog, shark, giant] = GUESTS;
  const S = STYLES[style];

  // Far away behind her, as if somebody had left a film on in the next room.
  const says = {
    rex: (at, g) =>
      put(cut('trex', 0.2, 1.55, { speed: 0.96, high: 2600, soft: [0.12, 0.6] }), at, g, 0.15, 0.4),
    dog: (at, g) =>
      all(
        [
          [4.38, 4.92, 0],
          [5.38, 5.8, 0.36],
        ],
        ([a, b, d]) =>
          put(
            cut('dog', a, b, { speed: 0.97, high: 2600, soft: [0.02, 0.2] }),
            at + d,
            g,
            -0.4,
            0.4,
          ),
      ),
    shark: (at, g) =>
      put(
        cut('dragon', 8.2, 9.8, { speed: 1.08, high: 2200, soft: [0.15, 0.7] }),
        at,
        g,
        0.4,
        0.45,
      ),
    giant: (at, g) =>
      put(cut('dragon', 5.5, 7.3, { speed: 0.88, high: 2200, soft: [0.15, 0.8] }), at, g, 0, 0.5),
  };
  for (const x of GUESTS) says[x.id](x.roar, S.roar);
  if (opening === 'above')
    for (const x of GUESTS.slice(1)) says[x.id](0.1 * GUESTS.indexOf(x), 0.55 * S.roar);
  // The camera comes down to her, and at the end it goes back up: soft air, and a few notes that fall or climb.
  if (opening !== 'behind')
    for (const [at, notes] of [
      [1.45, [77, 74, 72, 69, 65]],
      [SECONDS - 1.05, [65, 69, 72, 74, 77]],
    ]) {
      put(
        air(
          0.95,
          (u) => 0.03 + 0.05 * Math.sin(Math.PI * u),
          (u) => Math.sin(Math.PI * u) ** 1.5,
        ),
        at,
        1.1,
        0,
        0.3,
      );
      notes.forEach((m, i) => {
        put(S.note(m, 0.8), at + 0.12 + 0.14 * i, 0.16, 0.1 * i - 0.2, 0.4);
      });
    }
  for (const x of GUESTS) says[x.id](together + 0.06 * GUESTS.indexOf(x), 0.6 * S.roar);

  // The lullaby. Every guest lifts it a little; nobody disturbs it.
  const parts = [
    [0, dog.at],
    [dog.at, shark.at],
    [shark.at, giant.at],
    [giant.at, together],
    [together, hush],
  ];
  parts.forEach(([from, to], n) => {
    const { bass, notes } = KEYS[n];
    const count = Math.round((to - from) / STEP);
    const step = (to - from) / count;
    put(S.bed(notes.slice(1), to - from + 0.4), from, S.bedGain, 0, 0.5);
    for (let i = 0; i < count; i++) {
      const at = from + i * step;
      if (i % 4 === 0) put(S.deep(i % 8 ? bass + 7 : bass), at, 0.4, 0, 0.15);
      put(S.note(notes[WALK[i % 6]] + (i % 12 === 9 ? 12 : 0)), at, 0.3, i % 2 ? 0.2 : -0.2, 0.35);
      if (S.clock) put(popp(i % 2 ? 69 : 74, 0.045), at, 0.1, i % 2 ? 0.25 : -0.25, 0.2);
    }
  });
  // She purrs through all of it. It stops only when she understands.
  const asleep = hum(purr, know + 0.5).slice(0, Math.round((know + 0.05) * RATE));
  put(
    asleep.map((v, i, x) => v * Math.min(1, (x.length - i) / 700)),
    0,
    0.24,
    0,
    0.05,
  );

  // Quiet. Three heaves, three notes, each one asks a little more.
  all([0.12, 0.5, 0.88], (d, i) => {
    put(S.note([60, 62, 64][i]), roll + d, 0.3, 0.4, 0.35);
    put(S.small([72, 74, 76][i]), roll + d + 0.17, 0.16, 0.45, 0.35);
  });
  put(S.deep(48, 0.8), rest, 0.36, 0.3, 0.2);
  // She looks. Two notes that do not know yet.
  put(S.note(65), see + 0.05, 0.28, 0, 0.35);
  put(S.note(64), see + 0.4, 0.3, 0, 0.35);
  // Now she knows: nothing at all, but for a heart.
  all([0.12, 0.3, 0.44, 0.54], (d, i) => put(S.deep(36, 0.3), know + d, 0.24 + 0.05 * i, 0, 0.05));

  // Up: a spring lets go, the air rushes, and a run of notes climbs after her.
  put(spring(1.2), go, 0.3, 0, 0.25);
  put(
    air(
      1.35,
      (u) => 0.03 + 0.09 * u,
      (u) => Math.min(1, u * 6) * (1 - u) ** 0.8,
    ),
    go,
    1.8,
    0,
    0.3,
  );
  put(flump(41, 0.4, 0.03), go, 0.36, 0, 0.25);
  const up = [53, 55, 57, 60, 62, 65, 67, 69, 72, 74, 77];
  up.forEach((m, i) => {
    const u = (i / up.length) ** 0.85;
    put(S.note(m, 0.9), go + 0.12 + u * 1.0, 0.3, 0.6 * u - 0.3, 0.4);
  });
  // Space: slow, wide and lovely.
  put(S.bed([65, 69, 72], back - space + 0.3), space, 1.4 * S.bedGain, 0, 0.7);
  put(S.deep(41, 2), space, 0.34, 0, 0.4);
  all([65, 69, 72, 77, 76, 72], (m, i) =>
    put(S.note(m, 1.9), space + 0.06 + 0.28 * i, 0.32, i % 2 ? 0.3 : -0.3, 0.7),
  );

  // Four monsters look at a vegetable, and leave on tiptoe, faster and faster.
  all([53, 52], (m, i) => put(S.note(m), look + 0.06 + 0.26 * i, 0.32, 0, 0.3));
  const run = [65, 62, 60, 57, 55, 53, 50, 48, 45, 43];
  run.forEach((m, i) => {
    put(S.note(m, 0.6), flee + 1.05 * (i / run.length) ** 0.8, 0.26, -0.4 + 0.08 * i, 0.3);
  });
  // Back on the very same place.
  S.land(put, land);
  all([53, 60, 65, 69], (m, i) => put(S.note(m), land + 0.05 * i, 0.24, -0.2 + 0.13 * i, 0.4));
  // It rolls after him: small, quick, gone.
  for (let i = 0; i < 7; i++)
    put(S.small(60 + (i % 2) * 5), land + 0.16 + 0.075 * i, 0.16 - 0.012 * i, 0.4 + 0.05 * i, 0.3);
  // Nothing happened: the lullaby starts again, and so does she.
  for (let i = 0, at = land + 0.83; at < SECONDS - 0.1; i++, at += STEP) {
    if (i % 4 === 0) put(S.deep(i % 8 ? 48 : 41), at, 0.4, 0, 0.15);
    put(S.note(KEYS[0].notes[WALK[i % 6]]), at, 0.3, i % 2 ? 0.2 : -0.2, 0.35);
    if (S.clock) put(popp(i % 2 ? 69 : 74, 0.045), at, 0.1, i % 2 ? 0.25 : -0.25, 0.2);
  }
  put(hum(purr, SECONDS - land - 0.85), land + 0.9, 0.24, 0, 0.05);
  return mix();
}

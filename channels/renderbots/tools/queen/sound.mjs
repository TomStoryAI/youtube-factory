/** A small march for a queen, played by real people. Everybody says something real when they see her come; every landing is wood and a drum. */
import { cut, knock, PLAYED, play, strings, swell, thump, tumble } from '../kit/real.mjs';
import { air, all, desk } from '../kit/voices.mjs';
import { BACK, PAWN, PIECES, RISE, SECONDS } from './model.mjs';

const CHORDS = [
  [41, 57, 60, 65],
  [46, 58, 62, 65],
  [43, 55, 58, 62],
  [48, 55, 58, 64],
  [41, 57, 60, 65],
  [50, 57, 62, 65],
  [36, 55, 60, 64],
];
export function compose(purr) {
  const { put, hum, mix } = desk(SECONDS);
  const last = PIECES.at(-1);
  // The march: low, high, high; it holds its breath whenever she is in the air.
  const flying = (t) => PIECES.some((p) => t > p.jump - 0.05 && t < p.land + 0.12);
  let k = 0;
  for (let at = 0.02; at < last.jump; at += 0.255, k++) {
    if (flying(at)) continue;
    const c = CHORDS[PIECES.filter((p) => p.land < at).length];
    if (k % 2 === 0) put(PLAYED.marimba(k % 4 ? c[0] + 7 : c[0], 0.6), at, 0.42, 0, 0.12);
    else all(c.slice(1), (m, i) => put(PLAYED.tiptoe(m), at, 0.17, -0.25 + 0.25 * i, 0.2));
    if (k % 4 === 0) put(PLAYED.flute(c[3], 0.3), at, 0.13, 0.1, 0.25);
  }
  put(hum(purr, 1.6), 0, 0.14, -0.1, 0.1);
  // What they say when they see her come.
  const SAYS = {
    dog: () => cut('whimper', 7.94, 8.42, { speed: 0.9, high: 4500 }),
    cow: () => play('slide', 45, 0.6),
    shark: () => cut('squeak', 0.43, 0.67, { speed: 0.6, high: 3500 }),
    elephant: () => play('slide', 50, 0.7),
    rex: () => cut('trex', 2.4, 3.2, { speed: 1.25, high: 5000 }),
    giant: () => cut('growl', 0.2, 1.1, { speed: 0.9, high: 3000 }),
  };
  PIECES.forEach((p, i) => {
    const side = p.at[0] > 0 ? 0.35 : -0.35;
    const long = p.land - p.jump;
    // Off she goes: a pluck that jumps up.
    put(play('viola', 55 + i, 0.25), p.jump, 0.34, side * -0.6, 0.2);
    put(play('viola', 62 + i, 0.3), p.jump + 0.07, 0.34, side * -0.6, 0.2);
    put(
      air(
        long,
        () => 0.07,
        (u) => Math.sin(Math.PI * u) ** 2,
      ),
      p.jump,
      0.8,
      0,
      0.25,
    );
    put(SAYS[p.id](), p.land - Math.min(0.42, long) - 0.02, 0.4, side, 0.3);
    if (p === last) return;
    // Flat: a drum, a knock one step lower every time, and a squeezed toy.
    put(
      thump('bdrum_f_1', { from: 0, long: 0.8 + 0.1 * i, speed: 1.15 - 0.07 * i }),
      p.land,
      0.5 + 0.03 * i,
      side,
      0.2,
    );
    put(knock(60 - 3 * i, 0.5 + 0.1 * i), p.land, 0.7, side, 0.2);
    put(
      cut('squeak', 0.19, 0.31, { speed: 0.85 - 0.08 * i, high: 4000, soft: [0.004, 0.05] }),
      p.land + 0.05,
      0.32,
      side,
      0.15,
    );
    put(PLAYED.harp(CHORDS[i + 1][3] + 12, 1), p.land + 0.12, 0.14, -side, 0.4);
  });
  // The big one lets his air out. It takes a while.
  put(thump('bdrum_f_1', { from: 0, long: 2, speed: 0.8 }), last.land, 0.75, 0, 0.3);
  put(knock(36, 1), last.land, 0.8, 0, 0.3);
  const long = last.flat + 0.15;
  put(
    cut('dragon', 6.0, 6.0 + 0.8 * long, { speed: 0.8, high: 4000, soft: [0.05, 0.7] }),
    last.land + 0.05,
    0.42,
    0,
    0.3,
  );
  // Down and down, on the slowest of all slides.
  put(
    cut('slide', 3.75, 5.45, { speed: 1.7 / (long + 0.1), high: 2600, soft: [0.05, 0.1] }),
    last.land + 0.12,
    0.24,
    0.1,
    0.3,
  );
  put(
    air(
      long,
      () => 0.12,
      (u) => (1 - u) ** 0.6 * Math.min(1, u * 9),
    ),
    last.land + 0.05,
    0.4,
    0,
    0.2,
  );
  put(cut('squeak', 0.43, 0.67, { speed: 0.7, high: 3500 }), last.land + long + 0.1, 0.3, 0, 0.3);
  all([53, 57, 60, 65, 69, 72, 77], (m, i) =>
    put(PLAYED.harp(m, 1.2), last.land + long + 0.28 + 0.05 * i, 0.2, -0.3 + 0.1 * i, 0.5),
  );
  // Somebody was forgotten. His steps are tiny.
  const { show, run, there, crown, off, gone } = PAWN;
  put(
    cut('squeak', 0.55, 0.64, { speed: 1, high: 4500, soft: [0.004, 0.04] }),
    show + 0.02,
    0.24,
    0.05,
    0.3,
  );
  put(PLAYED.box(77, 1), show + 0.05, 0.16, 0.05, 0.4);
  const TROT = [77, 81, 79, 82, 81, 84, 82, 86];
  let n = 0;
  for (let at = run + 0.08; at < there - 0.05; at += 0.145, n++) {
    const near = (at - run) / (there - run);
    put(knock(60 + (n % 2) * 5, 0.05), at, 0.18 + 0.16 * near, 0.1 * (n % 2 ? 1 : -1), 0.15);
    if (n % 2 === 0) put(PLAYED.box(TROT[(n / 2) % 8], 0.7), at, 0.13 + 0.05 * near, 0.15, 0.35);
    if (n % 4 === 0) put(PLAYED.tiptoe(n % 8 ? 48 : 53), at, 0.2, 0, 0.15);
  }
  // The crown.
  put(
    air(
      0.42,
      () => 0.05,
      (u) => u ** 2,
    ),
    crown - 0.42,
    0.7,
    0.2,
    0.3,
  );
  all([72, 76, 79, 84], (m, i) =>
    put(PLAYED.box(m, 1.4), crown + 0.05 * i, 0.22, 0.1 + 0.08 * i, 0.5),
  );
  put(strings([53, 60, 64, 67], 1.3), crown, 0.06, 0, 0.5);
  // She is not amused.
  put(play('viola', 55, 0.25), BACK.jump, 0.36, -0.2, 0.2);
  put(play('viola', 62, 0.3), BACK.jump + 0.07, 0.36, -0.2, 0.2);
  put(swell(cut('bdrum_roll_short_1', 0.3, 1.2, { high: 1500 })), BACK.land - 0.9, 0.45, 0, 0.2);
  put(
    air(
      BACK.land - BACK.jump,
      () => 0.07,
      (u) => Math.sin(Math.PI * u) ** 2,
    ),
    BACK.jump,
    1,
    0,
    0.3,
  );
  put(thump('bdrum_f_1', { from: 0, long: 1.6 }), BACK.land, 0.65, -0.2, 0.3);
  put(knock(41, 1), BACK.land, 0.8, -0.2, 0.3);
  put(PLAYED.low(41, 0.7), BACK.land + 0.45, 0.24, -0.2, 0.35);
  put(PLAYED.low(40, 0.9), BACK.land + 0.78, 0.24, -0.2, 0.35);
  put(PLAYED.box(84, 0.5), 18.17, 0.16, 0.3, 0.3);
  put(
    cut('squeak', 0.55, 0.64, { speed: 0.9, high: 4500, soft: [0.004, 0.04] }),
    18.2,
    0.24,
    0.3,
    0.25,
  );
  put(PLAYED.marimba(41, 1.2), 18.36, 0.42, 0, 0.3);
  for (let at = off, j = 0; at < gone - 0.1; at += 0.075, j++)
    put(
      knock(62 + (j % 2) * 5, 0.05),
      at,
      0.36 * (1 - (at - off) / (gone - off)),
      0.4 + 0.4 * ((at - off) / (gone - off)),
      0.2,
    );
  // And everybody comes up again, one knock higher every time.
  tumble(put, [53, 57, 60, 65, 69, 72], RISE + 0.06, RISE + 0.06 + 0.26 * 5, {
    gain: 0.5,
    big: [0.4, 0.12],
    hurry: 1,
  });
  PIECES.forEach((q, i) => {
    const at = RISE + 0.26 * i;
    const side = q.at[0] > 0 ? 0.3 : -0.3;
    put(play('viola', 53 + [0, 4, 7, 12, 16, 19][i], 0.4), at + 0.06, 0.34, side, 0.3);
  });
  return mix([
    [0, 0.85],
    [last.jump, 1.0],
    [last.land, 1.1],
    [show, 0.8],
    [run, 0.62],
    [crown - 0.2, 0.85],
    [BACK.land, 1.15],
    [18, 0.8],
    [RISE, 1.0],
    [SECONDS, 0.85],
  ]);
}

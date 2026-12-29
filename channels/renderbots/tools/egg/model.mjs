/** Everything of the film "Save the Egg" that picture and sound share. Results come from tools/arena/egg.mjs. */
import { clamp, lerp, smooth } from '../snow/model.mjs';

export { clamp, lerp, smooth };
export const EPISODE = 'episodes/025-chatgpt-vs-gemini-vs-cat';
export const FPS = 60;
/** The two columns, left and right: where they stand in the picture, in units of 10 cm. */
export const AIS = [
  { id: 'gemini', name: 'GEMINI', color: '#6ba8ff', brick: '#3f7fe8', x: -3.45 },
  { id: 'chatgpt', name: 'CHATGPT', color: '#35dc9c', brick: '#1fae7a', x: 3.45 },
];
export const LABEL = {
  yarn: ['YARN', '0.2 kg'],
  mug: ['MUG', '0.5 kg'],
  cactus: ['CACTUS', '2 kg'],
  melon: ['MELON', '6 kg'],
  tv: ['TV', '12 kg'],
  anvil: ['ANVIL', '40 kg'],
  washer: ['WASHER', '70 kg'],
  piano: ['PIANO', '250 kg'],
  taxi: ['TAXI', '1,500 kg'],
};
/** Lowest point of a thing on the shelf, and how fast it falls. */
export const DROP = { x: 0.2, y: 15 };
/** Where the shelf ends; the things fall in front of it. */
export const EDGE = -1.95;
/** The middle of a thing on the shelf: only just behind the edge, so that one push is enough. */
export const STANDS = EDGE - 0.15;

/** The paw needs this long to push a thing off the shelf; the right column comes a little later. */
export const PUSH = 0.15;
export const LATER = 0.07;
/** At the end of a round the thing goes away and everything has come to rest. */
export const TIDY = 0.14;
/** The first second: two eggs without any protection, and the melon is already in the air. */
export const BARE = { at: -0.3, to: 1.3 };
export const BUILD = [1.3, 2.9];
const LONG = {
  yarn: 1.15,
  mug: 1.05,
  cactus: 1.05,
  melon: 1.1,
  tv: 1.15,
  anvil: 1.25,
  washer: 1.75,
  piano: 4.3,
  taxi: 3.7,
};
export const ROUNDS = [];
{
  let at = BUILD[1];
  for (const [name, long] of Object.entries(LONG)) {
    ROUNDS.push({ name, at, to: at + long });
    at += long;
  }
}
export const [PIANO, TAXI] = ROUNDS.slice(-2);
export const END = TAXI.to;
/** When it is clear that an egg has survived the piano. */
export const SAFE = PIANO.at + 2.35;
export const SECONDS = END + 1.35;
/** Two new eggs land, and the first melon is already on its way: the film starts again. */
export const NEW = END + 0.25;
export const AGAIN = SECONDS + BARE.at;

/** Slow motion where it is decided: so many seconds longer than in the test. The picture and the sound use the same clock. */
const SLOW = { washer: 0.35, piano: 0.7, taxi: 0.8 };
/** Seconds of the test since the push, as seconds of the film, and back. */
export const slowed = (name, s) => s + (SLOW[name] ?? 0) * smooth(0.36, 0.78, s);
export function real(name, t) {
  if (!SLOW[name] || t <= 0) return t;
  let [a, b] = [0, t];
  for (let i = 0; i < 40; i++) {
    const m = (a + b) / 2;
    if (slowed(name, m) < t) a = m;
    else b = m;
  }
  return (a + b) / 2;
}
/** So many pictures of a round have the thing in them; then it is taken away. */
const THERE = 156;

/** The round in which the egg is lost, or -1 if it never is. */
export const lossOf = (test) => test.rounds.findIndex((r) => r.lost);
export const roundOf = (test, name) => test.rounds.find((r) => r.name === name);

/**
 * What one column shows at a moment: which test, which picture, and how much of the thing is there.
 * `next` is the state after the round, mixed in by `tidy` while the thing goes away.
 */
export function sceneAt(tests, t, column) {
  const start = t >= AGAIN - PUSH ? t - SECONDS : t;
  if (start < BARE.to) {
    const test = tests.bare;
    const [r] = test.rounds;
    const tau = start - BARE.at - LATER * column;
    const f = clamp(r.from + tau * FPS, r.from, r.to - 1);
    const push = clamp((tau + PUSH) / PUSH);
    return { test, name: 'melon', f, push, tidy: 0, after: r.to - 1, bare: true, tau };
  }
  const test = tests[AIS[column].id];
  if (t < BUILD[1]) return { test, f: 0, building: t - BUILD[0], tidy: 0, tau: -1 };
  const now = ROUNDS.findLast((r) => t >= r.at);
  const r = roundOf(test, now.name);
  if (!r) {
    // This AI is out, the cat only plays with the other one. But a tower may fall over to it.
    const last = test.rounds[lossOf(test)];
    if (now.name === 'taxi') {
      const tau = real(now.name, t - now.at - PUSH - LATER);
      const f = clamp(test.wreck.from + tau * FPS, test.wreck.from, test.wreck.to - 1);
      return { test, f, tidy: 0, tau: -1, out: true };
    }
    return { test, f: last.to - 1, tidy: 0, tau: -1, out: true };
  }
  const seen = t - now.at - PUSH - LATER * column;
  const tau = real(now.name, seen);
  return {
    test,
    name: now.name,
    f: clamp(r.from + tau * FPS, r.from, r.from + THERE - 1),
    push: clamp((tau + PUSH) / PUSH),
    tidy: smooth(now.to - TIDY, now.to, t),
    after: r.to - 1,
    tau,
  };
}
/** The moment in the film at which picture f of a round is seen. */
export const momentOf = (test, name, f, column) => {
  const r = roundOf(test, name);
  const at = test.pictures.bare ? 0 : ROUNDS.find((x) => x.name === name).at + PUSH;
  return at + LATER * column + slowed(name, (f - r.from) / FPS);
};

/** The body between two recorded pictures: straight line, shortest turn. */
export function between(a, b, k) {
  const out = a.map((x, i) => (i < 3 ? lerp(x, b[i], k) : 0));
  const same = a[3] * b[3] + a[4] * b[4] + a[5] * b[5] + a[6] * b[6] < 0 ? -1 : 1;
  for (let i = 3; i < 7; i++) out[i] = lerp(a[i], b[i] * same, k);
  const long = Math.hypot(...out.slice(3));
  for (let i = 3; i < 7; i++) out[i] /= long;
  return out;
}

/** Sudden changes of speed: [picture, how hard, body, where]; body -1 is the falling thing. */
export function bumps(pictures, from, to, hard = 6) {
  const out = [];
  const bodies = [-1, ...pictures[from].bodies.keys()];
  for (const b of bodies) {
    const at = (i) => (b < 0 ? pictures[i].thing : pictures[i].bodies[b]);
    let quiet = 0;
    for (let f = from + 2; f < to; f++) {
      const [p, q, r] = [at(f - 2), at(f - 1), at(f)];
      if (!p || !q || !r || f < quiet) continue;
      // Falling freely is no bump: gravity alone changes the speed by 98.1 / 60 per picture.
      const jump =
        Math.hypot(r[0] - 2 * q[0] + p[0], r[2] - 2 * q[2] + p[2] + 98.1 / FPS ** 2) * FPS;
      if (jump < hard || r[2] < -1) continue;
      out.push([f - 1, jump, b, r[0]]);
      quiet = f + 6;
    }
  }
  return out.sort((a, b) => a[0] - b[0]);
}

/** The picture in which the thing of a round stops falling freely. */
export function touchOf(test, r) {
  for (let f = r.from + 2; f < r.to; f++) {
    const [p, q, n] = [f - 2, f - 1, f].map((k) => test.pictures[k].thing[2]);
    if (n - 2 * q + p > 0.01) return f - 1;
  }
  return r.to - 1;
}
/** Everything that can be heard of the test, at its moment in the film: { at, hard, body, x, name, column, first, lost }. */
export function noises(tests) {
  const out = [];
  const shown = [{ name: 'melon', at: BARE.at - PUSH, to: BARE.to, bare: true }, ...ROUNDS];
  for (const now of shown)
    for (const [column, { id, x }] of AIS.entries()) {
      const test = now.bare ? tests.bare : tests[id];
      const r = roundOf(test, now.name);
      if (!r && now.name === 'taxi') {
        const zero = now.at + PUSH + LATER;
        const end = test.wreck.from + Math.floor(real(now.name, now.to - zero) * FPS);
        for (const [f, hard, body, where] of bumps(
          test.pictures,
          test.wreck.from,
          Math.min(end, test.wreck.to),
        ))
          out.push({
            at: zero + slowed(now.name, (f - test.wreck.from) / FPS),
            hard,
            body,
            x: x + where,
            name: now.name,
            column,
          });
      }
      if (!r) continue;
      const zero = now.at + PUSH + LATER * column;
      const end = Math.min(
        r.to,
        r.from + Math.floor(real(now.bare ? '' : now.name, now.to - TIDY - zero) * FPS),
      );
      const at = (f) => zero + slowed(now.bare ? '' : now.name, (f - r.from) / FPS);
      const first = touchOf(test, r);
      out.push({
        at: at(first),
        hard: 60,
        body: -1,
        x: x + DROP.x,
        name: now.name,
        column,
        first: true,
      });
      for (const [f, hard, body, where] of bumps(test.pictures, first + 1, end))
        out.push({ at: at(f), hard, body, x: x + where, name: now.name, column });
      if (test.broken !== null && test.broken > r.from && test.broken < end)
        out.push({ at: at(test.broken), hard: 60, body: 0, x, name: now.name, column, lost: true });
    }
  return out.sort((a, b) => a.at - b.at);
}

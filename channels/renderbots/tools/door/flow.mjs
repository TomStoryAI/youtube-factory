/**
 * Her body as dough: every slice of her has a width and a length of its own, pushed by the ring and pulled back by springs.
 * What the ring takes in width goes into length first, the rest swells beside it. The ring is rubber: it gives, and it swings back.
 * `c` counts along her from the middle of the trunk (tail negative, nose positive), `w` is the same way in the room, 0 = middle of the wall.
 */
import { clamp, LONG, lerp, smooth, trunk } from './model.mjs';

export const [FROM, TO, N] = [-2.3, 2.1, 177];
const GAP = (TO - FROM) / (N - 1);
/** Half the thickness of the rubber where it holds her. */
export const LIP = 0.11;

/** Her outline at rest: trunk, neck, head, and behind her two feet and a tail that is laid back. */
export function outline(c) {
  const head = Math.sqrt(clamp(1 - ((c - 1.3) / 0.46) ** 2)) * 0.43;
  const throat = c > 0.6 && c < 1.4 ? 0.25 : 0;
  const tail = c < -0.85 ? 0.09 * smooth(-2.25, -2.0, c) + 0.012 : 0.012;
  const feet = c < -0.7 ? 0.2 * smooth(-1.72, -1.5, c) : 0;
  return Math.max(trunk(clamp((c / LONG + 1) / 2) * 2 - 1), head, throat, tail, feet);
}
const REST = Array.from({ length: N }, (_, i) => outline(FROM + i * GAP));
// A soft outline: no slice is suddenly wider than its neighbour.
for (let k = 0; k < 6; k++)
  for (let i = 1; i < N - 1; i++) REST[i] += (REST[i - 1] + REST[i + 1] - 2 * REST[i]) * 0.25;

/** How wide she can be next to a ring of radius r: rounded shoulders, not a plate. */
export function room(w, r) {
  const d = Math.max(0, Math.abs(w) - LIP);
  // The tighter the ring, the longer the neck that everybody sees.
  const taper = 0.32 + 1.5 * Math.max(0, 0.22 - r);
  return r + 0.72 * (1 - Math.exp(-((d / taper) ** 1.15)));
}
const LONGEST = 2.3;

/** `motion(t)` answers { at, hole, free }: the slice c = -at is in the ring. Two rounds, the second is kept, so the end runs into the start. */
export function simulate(motion, seconds, { rate = 480, keep = 120 } = {}) {
  const steps = Math.round(seconds * rate);
  const every = rate / keep;
  const frames = Math.round(seconds * keep) + 1;
  const wide = new Float32Array(frames * N).fill(1);
  const place = new Float32Array(frames * N);
  const rings = new Float32Array(frames * 3);
  const q = new Float64Array(N).fill(1);
  const qv = new Float64Array(N);
  const s = new Float64Array(N).fill(1);
  const sv = new Float64Array(N);
  const w = new Float64Array(N);
  const first = motion(0);
  let [r, rv, push, pv] = [first.hole, 0, 0, 0];
  const swell = [0, 0];
  const dt = 1 / rate;
  let last = first.at;
  for (let n = -steps; n <= steps; n++) {
    const t = ((n % steps) + steps) % steps === 0 && n > 0 ? seconds : ((n + steps) % steps) / rate;
    const { at, hole, free } = motion(t);
    const speed = Math.abs(at - last) < 0.2 ? (at - last) / dt : 0;
    last = at;
    // Where every slice is: added up from the ring outwards in both directions.
    const m = clamp((-at - FROM) / (TO - FROM)) * (N - 1);
    const mi = Math.min(N - 2, Math.floor(m));
    const mk = m - mi;
    const stretch = lerp(s[mi], s[mi + 1], mk);
    w[mi] = -mk * GAP * stretch;
    w[mi + 1] = (1 - mk) * GAP * stretch;
    for (let i = mi + 2; i < N; i++) w[i] = w[i - 1] + ((s[i] + s[i - 1]) / 2) * GAP;
    for (let i = mi - 1; i >= 0; i--) w[i] = w[i + 1] - ((s[i] + s[i + 1]) / 2) * GAP;
    if (free) for (let i = 0; i < N; i++) w[i] = at + FROM + i * GAP;
    // The rubber: her width opens it, her way drags its lip along.
    const thick = free ? 0 : lerp(REST[mi], REST[mi + 1], mk);
    const load = Math.max(0, thick - hole);
    const wish = hole + 0.36 * load;
    rv += ((wish - r) * 1500 - rv * 13) * dt;
    r = Math.max(0.03, r + rv * dt);
    const drag = Math.tanh(load * 8) * clamp(0.55 + Math.abs(speed) * 0.5) * 0.14;
    pv += ((drag - push) * 1300 - pv * 9) * dt;
    push += pv * dt;
    // Each side keeps its own weight: what is missing swells beside the ring.
    const missing = [0, 0];
    const share = [1e-6, 1e-6];
    for (let i = 0; i < N; i++) {
      const side = w[i] < 0 ? 0 : 1;
      const area = REST[i] * REST[i];
      const d = Math.abs(w[i]);
      const near = Math.exp(-(((d - 0.62) / 0.42) ** 2));
      missing[side] += area * (1 - q[i] * q[i] * s[i]);
      share[side] += area * near * 2;
    }
    // Too heavy goes away faster than too light comes back: she never looks blown up.
    for (const k of [0, 1])
      swell[k] = clamp(
        swell[k] +
          (missing[k] / share[k]) * (missing[k] < 0 ? 26 : 14) * dt * (free ? 0 : 1) -
          swell[k] * (free ? 6 * dt : 0),
      );
    for (let i = 0; i < N; i++) {
      const k = w[i] < 0 ? 0 : 1;
      const d = Math.abs(w[i]);
      const full = REST[i] * (1 + swell[k] * Math.exp(-(((d - 0.62) / 0.42) ** 2)));
      // The lip travels with her, so she is thinnest where the lip is and not in the middle of the wall.
      const lip = Math.abs(w[i] - push);
      const max = free ? 9 : room(w[i] - push, r);
      // Close to the ring there is no choice, further away she wobbles like a pudding.
      const firm = free ? 0 : Math.exp(-((Math.max(0, lip - LIP) / 0.16) ** 2));
      // In the rubber she fills all the room there is, next to it her shoulders are round.
      const edge = lerp(5, 24, firm);
      const target = full / (1 + (full / max) ** edge) ** (1 / edge) / REST[i];
      const longer = Math.min(LONGEST, Math.max(1, 1 / Math.min(1, target)) ** 0.9);
      const a = i ? q[i - 1] : q[i];
      const b = i < N - 1 ? q[i + 1] : q[i];
      qv[i] +=
        ((target - q[i]) * lerp(620, 5200, firm) +
          (a + b - 2 * q[i]) * 5200 -
          qv[i] * lerp(20, 120, firm)) *
        dt;
      sv[i] += ((longer - s[i]) * lerp(1100, 3200, firm) - sv[i] * lerp(30, 90, firm)) * dt;
    }
    for (let i = 0; i < N; i++) {
      q[i] = Math.min(1.75, Math.max(0.03, q[i] + qv[i] * dt));
      s[i] = Math.min(LONGEST, Math.max(0.8, s[i] + sv[i] * dt));
      if (!free && Math.abs(w[i] - push) < LIP) q[i] = Math.min(q[i], r / REST[i]);
    }
    // Rubber clings: as long as she is too wide for the hole there is no air between them.
    let li = 1;
    while (li < N - 1 && w[li] < push) li++;
    const filled = REST[li] * q[li];
    if (REST[li] > hole && r > filled) {
      const pull = 1 - Math.exp(-60 * dt);
      r = Math.max(hole, r - (r - filled) * pull);
      rv = Math.min(0, rv);
    }
    if (n >= 0 && n % every === 0) {
      const f = n / every;
      for (let i = 0; i < N; i++) {
        wide[f * N + i] = q[i];
        place[f * N + i] = w[i] - at;
      }
      rings.set([r, push, load], f * 3);
    }
  }
  /** The body at a moment. `line`: width and place of every slice, for the picture; place is counted from the middle of the trunk. */
  function state(t) {
    const f = clamp(t / seconds) * (frames - 1);
    const i = Math.min(frames - 2, Math.floor(f));
    const k = f - i;
    const line = new Float32Array(N * 2);
    for (let j = 0; j < N; j++) {
      line[2 * j] = lerp(wide[i * N + j], wide[(i + 1) * N + j], k);
      line[2 * j + 1] = lerp(place[i * N + j], place[(i + 1) * N + j], k);
    }
    const of = (j) => lerp(rings[i * 3 + j], rings[i * 3 + 3 + j], k);
    const read = (c, what) => {
      const x = clamp((c - FROM) / (TO - FROM)) * (N - 1);
      const j = Math.min(N - 2, Math.floor(x));
      const beyond = what ? c - Math.min(TO, Math.max(FROM, c)) : 0;
      return lerp(line[2 * j + what], line[2 * j + 2 + what], x - j) + beyond;
    };
    return {
      line,
      ring: { r: of(0), push: of(1), load: of(2) },
      width: (c) => read(c, 0),
      place: (c) => read(c, 1),
      /** Which slice is at this place? */
      slice(p) {
        if (p <= line[1]) return FROM + p - line[1];
        for (let j = 1; j < N; j++)
          if (line[2 * j + 1] >= p) {
            const [a, b] = [line[2 * j - 1], line[2 * j + 1]];
            return FROM + (j - 1 + (p - a) / Math.max(1e-6, b - a)) * GAP;
          }
        return TO + p - line[2 * N - 1];
      },
    };
  }
  return state;
}
export const rest = (c) => {
  const x = clamp((c - FROM) / (TO - FROM)) * (N - 1);
  const j = Math.min(N - 2, Math.floor(x));
  return lerp(REST[j], REST[j + 1], x - j);
};

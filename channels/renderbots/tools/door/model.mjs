/** The cat and the hole: what a hole does to her, and what she does in the three openings. One unit is her height at the shoulder. */
const TAU = Math.PI * 2;
export const clamp = (x) => Math.min(1, Math.max(0, x));
export const lerp = (a, b, k) => a + (b - a) * k;
export const smooth = (a, b, t) => {
  const u = clamp((t - a) / (b - a));
  return u * u * (3 - 2 * u);
};
export const during = (t, a, b, c, d) => smooth(a, b, t) * (1 - smooth(c, d, t));

export const SECONDS = 2.2;
/** Free radius of the hole, its height above the floor, and half the thickness of the wall. */
export const HOLE = { r: 0.2, y: 0.74, half: 0.15 };
/** The open doorway next to it. */
export const DOOR = { left: 0.59, right: 1.71, high: 1.98 };

/** Her trunk from the tail (-1) to the neck (1): half the thickness without any wall. Her behind is the problem. */
export const LONG = 1.02;
export function trunk(s) {
  const u = clamp((s + 1) / 2);
  const round = Math.min(1, Math.sqrt(clamp(u / 0.17) * (2 - clamp(u / 0.17))));
  const front = Math.min(1, Math.sqrt(clamp((1 - u) / 0.2) * (2 - clamp((1 - u) / 0.2))));
  return round * front * (0.31 + 0.17 * Math.exp(-(((u - 0.25) / 0.19) ** 2)));
}

/** Smaller holes keep her thin for longer: a neck that everybody sees. In the first hole nothing changes. */
export const neck = (hole) => Math.min(1, (hole / HOLE.r) ** 0.6);
/** How far from the middle of the hole anything can be, at a distance z from the middle of the wall. */
export function limit(z, hole = HOLE.r) {
  const d = Math.max(0, Math.abs(z) - HOLE.half);
  return hole + neck(hole) * (2.1 * d ** 0.72 + 7 * d * d);
}
/** Where a point goes that would be `rho` away from the middle. What the wall takes comes out as a bulge beside it. */
export function squeezed(rho, z, bulge, hole = HOLE.r) {
  const d = Math.max(0, Math.abs(z) - HOLE.half);
  // Behind a longer neck the bulge sits further from the wall and may be fatter.
  const tight = 1 - neck(hole);
  const place = (d - 0.24 - 0.3 * tight) / (0.2 + 0.1 * tight);
  const wide =
    rho * (1 + bulge * Math.exp(-(place ** 2)) * Math.exp(-((rho / (0.5 + 0.1 * tight)) ** 6)));
  return wide / (1 + (wide / limit(z, hole)) ** 4) ** 0.25;
}
const STEPS = 160;
/** Volume of the trunk when its middle is at z = at. */
export function volume(at, bulge, hole = HOLE.r) {
  let sum = 0;
  for (let i = 0; i < STEPS; i++) {
    const s = -1 + (2 * (i + 0.5)) / STEPS;
    const r = bulge === undefined ? trunk(s) : squeezed(trunk(s), at + s * LONG, bulge, hole);
    sum += Math.PI * r * r * ((2 * LONG) / STEPS);
  }
  return sum;
}
/** The bulge that keeps her as heavy as she is. */
export function bulgeAt(at, hole = HOLE.r) {
  const full = volume(at);
  let [low, high] = [0, 3];
  if (volume(at, 0, hole) >= full * 0.9999) return 0;
  for (let i = 0; i < 24; i++) {
    const middle = (low + high) / 2;
    if (volume(at, middle, hole) < full) low = middle;
    else high = middle;
  }
  return (low + high) / 2;
}

/** A paw that pulls: it stands and slides back while she pulls, then it is lifted and set down in front. */
function step(t, phase, beat, far) {
  const u = (((t / beat + phase) % 1) + 1) % 1;
  if (u < 0.68) return { z: lerp(far, -far, smooth(0, 0.68, u)), y: 0 };
  const k = (u - 0.68) / 0.32;
  return { z: lerp(-far, far, k * k * (3 - 2 * k)), y: 0.13 * Math.sin(Math.PI * k) };
}

/** The moments of the later drafts: the face comes free, and the back half is gone. */
export const FREE = 0.74;
export const GONE = [0.62, 1.12];
const BLINKS = { a: [0.3], b: [1.12], c: [], d: [1.0], e: [] };
/**
 * Everything about her at a moment. at: middle of the trunk before the wall; turned: we see her from behind;
 * head: [x, y, z] from the front of the trunk; look: [right, up]; paws and feet: [x, y, z] on the floor.
 */
export function pose(draft, t) {
  const id = draft === 'f' ? 'd' : draft;
  const blink = Math.max(0, ...BLINKS[id].map((b) => 1 - Math.abs(t - b) / 0.08));
  const beat = 0.55;
  const pull = Math.sin((t / beat) * TAU);
  if (id === 'd') {
    // Her face is half through and squashed all round; then it comes free with a jump.
    const free = smooth(FREE - 0.06, FREE + 0.1, t);
    const spring = free * Math.exp(-Math.max(0, t - FREE - 0.1) * 9) * Math.sin((t - FREE) * 26);
    const strain = (1 - free) * Math.sin(t * 34) * 0.012;
    const door = during(t, 1.36, 1.54, 1.88, 2.04);
    return {
      at: lerp(-1.4 + 0.07 * smooth(0, FREE, t), -0.88, free) + strain + 0.07 * spring,
      swing: 0,
      head: [
        0.02 * Math.sin(t * 17) * (1 - free),
        -0.02 + 0.17 * smooth(FREE, FREE + 0.35, t),
        0.3,
      ],
      look: [lerp(0.42 + 0.1 * Math.sin(t * 9) * (1 - free), 1.2, door), 0.04 + 0.05 * free],
      tilt: 0.12 * Math.sin(t * 8.5) * (1 - free) + 0.12 * during(t, 1.0, 1.15, 1.3, 1.45),
      lid: lerp(0.3 * free, 0.1, door),
      blink,
      paws: [-1, 1].map((x) => ({ x: x * 0.2, y: 0, z: -0.62, air: true })),
      feet: [-1, 1].map((x) => ({ x: x * 0.24, y: 0, z: -1.5 })),
      tail: 0.4 * Math.sin((t / 1.1) * TAU),
    };
  }
  if (id === 'e') {
    // First the joke: back half here, face there. Then all of her goes through, the tail last.
    const go = smooth(GONE[0], GONE[1], t);
    const at = 0.36 - 0.05 * smooth(0, 0.6, t) - 1.95 * go;
    const wait = 1 - smooth(GONE[0] - 0.1, GONE[0] + 0.1, t);
    const back = 1 - smooth(0.42, 0.66, t);
    const lift = during(t, GONE[0], GONE[0] + 0.16, GONE[1] - 0.04, GONE[1] + 0.16);
    const away = 0.45 * smooth(GONE[1] - 0.1, GONE[1] + 0.35, t);
    return {
      at,
      turned: true,
      swing: 0.15 * Math.sin((t / 0.42) * TAU) * wait + away,
      follow: true,
      head: [-0.1 * back, 0.1 + 0.02 * back, 0.24],
      look: [-1.95 * back, 0.06 * back],
      lid: 0.2,
      // Before and after the jump everything stands on the floor; between, it flies along behind her.
      paws: [0, 0.5].map((p, i) => {
        const s = step(t, p, 0.4, 0.1);
        return {
          x: (i ? 1 : -1) * 0.18,
          y: s.y,
          z: -at + 0.72 + s.z * (t > GONE[1] ? 1 : 0.3),
        };
      }),
      feet: [0, 0.5].map((p, i) => {
        const s = step(t, p, 0.4, 0.1);
        const side = i ? 1 : -1;
        return {
          x: side * lerp(0.24, 0.08, lift),
          y: lerp(s.y * 0.8, HOLE.y - 0.14, lift),
          z: -at - 0.66 + s.z * (1 - lift) - 0.5 * lift,
        };
      }),
      tail: 0.5 * Math.sin((t / 0.8) * TAU) * (1 - lift),
      flat: 1.35 * lift,
    };
  }
  if (id === 'c') {
    // Only the back half is left on our side; it swings, the feet push, the tail has an opinion.
    const at = 0.36 - 0.13 * smooth(0, 2.2, t) - 0.018 * pull;
    const swing = 0.16 * Math.sin((t / 0.5) * TAU) * during(t, -0.2, 0.1, 1.05, 1.25);
    return {
      at,
      turned: true,
      swing: swing + 0.07 * Math.sin((t / 0.3) * TAU) * smooth(1.35, 1.5, t),
      head: [-0.1 * smooth(0.95, 1.3, t), 0.12 * smooth(0.8, 1.2, t), 0.24],
      // Her back is here, her face comes round to the open door.
      look: [-1.95 * smooth(0.95, 1.3, t), 0.06 * smooth(0.95, 1.3, t)],
      lid: 0.22,
      paws: [-1, 1].map((x) => ({ x: x * 0.09, y: HOLE.y - 0.1, z: 0.6, air: true })),
      feet: [0, 0.5].map((p, i) => {
        const s = step(t, p, beat, 0.09);
        return { x: (i ? 1 : -1) * 0.24, y: s.y * 0.8, z: at * -1 - 0.32 + s.z };
      }),
      tail: 0.55 * Math.sin((t / 1.1) * TAU),
    };
  }
  if (id === 'b') {
    // Nothing but a hole, then a face that is twice as wide.
    const at = lerp(-2.0, -1.1, smooth(0.42, 0.78, t)) + 0.4 * smooth(1.3, 1.75, t) + 0.01 * pull;
    const out = smooth(0.62, 0.8, t);
    // One paw feels its way first and goes back in before the face comes.
    const feel = 1 - smooth(0.3, 0.46, t);
    return {
      at,
      swing: 0,
      head: [0, -0.02 + 0.26 * smooth(1.2, 1.5, t), 0.3],
      look: [
        0.74 * during(t, 0.76, 0.94, 2.4, 2.6) - 0.1 * during(t, 1.0, 1.1, 1.2, 1.3),
        0.03 + 0.05 * out,
      ],
      tilt: 0.16 * during(t, 0.85, 1.0, 1.4, 1.6),
      lid: 0.18,
      blink,
      paws: [-1, 1].map((x, i) => {
        const go = 1.42 + 0.16 * i;
        const out = smooth(go, go + 0.16, t);
        const wave = i ? feel : 0;
        return {
          x: x * lerp(0.07, 0.17, smooth(go + 0.1, go + 0.3, t)) + wave * 0.06 * Math.sin(t * 22),
          y:
            lerp(HOLE.y - 0.14, 0, smooth(go + 0.12, go + 0.34, t)) +
            wave * (0.1 + 0.05 * Math.sin(t * 19)),
          z: lerp(lerp(-0.62, 0.42, wave), 0.55, out),
          air: true,
        };
      }),
      feet: [-1, 1].map((x) => ({ x: x * 0.24, y: 0, z: -0.62 })),
      tail: 0.3 * Math.sin((t / 1.1) * TAU),
    };
  }
  const door = during(t, 0.72, 0.92, 1.38, 1.56);
  return {
    at: -0.06 + 0.13 * smooth(0, 2.2, t) + 0.022 * pull,
    swing: 0.05 * Math.sin((t / (beat * 2)) * TAU),
    head: [0, 0.27 + 0.015 * pull, 0.2],
    // At us, at the open door, at us again: no.
    look: [lerp(0.74, 1.5, door), lerp(0.1, 0.12, door)],
    tilt: lerp(0.04, -0.04, door) + 0.1 * during(t, 1.56, 1.75, 2.4, 2.6),
    lid: lerp(0.3, 0.12, door) + 0.1 * smooth(1.6, 1.8, t),
    blink,
    paws: [0, 0.5].map((p, i) => {
      const s = step(t, p, beat * 2, 0.13);
      return { x: (i ? 1 : -1) * 0.19, y: s.y, z: 0.74 + s.z };
    }),
    feet: [0.25, 0.75].map((p, i) => {
      const s = step(t, p, beat * 2, 0.1);
      return { x: (i ? 1 : -1) * 0.22, y: s.y * 0.7, z: -0.72 + s.z };
    }),
    tail: 0.4 * Math.sin((t / 1.1) * TAU),
  };
}

export const WORDS = {
  a: ["WHY WON'T SHE", 'USE THE DOOR?'],
  b: ['THE DOOR', 'IS OPEN.'],
  c: ['THE DOOR', 'IS OPEN.'],
  d: ['THE DOOR', 'IS OPEN.'],
  e: ['THE DOOR', 'IS OPEN.'],
  f: ['HOLE: 4 CM', 'CAT: 9 CM'],
};

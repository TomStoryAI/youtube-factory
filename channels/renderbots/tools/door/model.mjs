/** The cat and the hole: what a hole does to her, and what she does in the three openings. One unit is her height at the shoulder. */
const _TAU = Math.PI * 2;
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

/** The moment her face comes free. */
export const FREE = 0.74;
/** The first two seconds: her face is half through and squashed all round, comes free, and looks at the open door. */
export function pose(t) {
  const free = smooth(FREE - 0.06, FREE + 0.1, t);
  const door = during(t, 1.36, 1.54, 1.88, 2.04);
  return {
    head: [0.02 * Math.sin(t * 17) * (1 - free), -0.02 + 0.17 * smooth(FREE, FREE + 0.35, t), 0.3],
    look: [lerp(0.42 + 0.1 * Math.sin(t * 9) * (1 - free), 0.72, door), 0.04 + 0.05 * free],
    tilt: 0.12 * Math.sin(t * 8.5) * (1 - free) + 0.12 * during(t, 1.0, 1.15, 1.3, 1.45),
    lid: lerp(0.3 * free, 0.1, door),
    paws: [-1, 1].map((x) => ({ x: x * 0.2, y: 0, z: -0.62 })),
    feet: [-1, 1].map((x) => ({ x: x * 0.24, y: 0, z: -1.5 })),
  };
}
export const WORDS = ['HOLE: 4 CM', 'CAT: 9 CM'];

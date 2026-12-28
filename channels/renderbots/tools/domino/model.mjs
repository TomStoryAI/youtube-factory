/** The chain: 29 dominoes, each 1.5 times as big as the one before. Metres and seconds, no drawing. */
export const COUNT = 29;
export const GROW = 1.5;
/** Thickness, width and gap to the next one, as parts of the height. */
export const THICK = 0.15;
export const WIDE = 0.5;
const GAP = 0.55;
export const height = (i) => 0.005 * GROW ** (i - 1);
/** The front lower edge, about which a domino falls. The chain looks the same at every size. */
export const FRONT = (GAP + THICK * GROW) / (GROW - 1);
export const foot = (i) => FRONT * height(i);

const TAP = 0.6;
const TOUCH = Math.asin(GAP);
/** The one that nearly stays up. */
export const STUBBORN = 27;
const gapAfter = (i) =>
  i < 8 ? 0.25 : i < 21 ? 0.5 : i < STUBBORN ? 0.75 : i === STUBBORN ? 2 : 1;
/** hits[i] is the moment domino i is pushed; hits[COUNT + 1] is when the last one lies flat. */
export const hits = [0, TAP];
for (let i = 1; i <= COUNT; i++) hits.push(hits[i] + (i === COUNT ? 2.6 : gapAfter(i)));
/** Everything is under the last one: black. */
export const DARK = hits[COUNT] + 2.4;
export const SECONDS = DARK + 2.15;

const smooth = (a, b, x) => {
  const k = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return k * k * (3 - 2 * k);
};

export { smooth };

/** Angle of a domino that has not reached the next one yet. */
function falling(i, t) {
  const u = (t - hits[i]) / (hits[i + 1] - hits[i]);
  if (i === COUNT) return Math.min(1, 0.16 * u + 0.84 * u ** 2.3) * (Math.PI / 2);
  if (i !== STUBBORN) return TOUCH * (0.3 * u + 0.7 * u * u);
  // It leans to its balance point (8.5 degrees), hangs there, sinks back a little, and goes after all.
  const s = u * 2;
  const lean =
    0.142 * smooth(0, 0.4, s) - 0.045 * smooth(0.4, 0.85, s) + 0.05 * smooth(0.85, 1.35, s);
  return lean + (TOUCH - 0.147) * Math.max(0, (s - 1.3) / 0.7) ** 2;
}

/** Room between the top edge of a leaning block and the back of the next one; all in the first one's height. */
const room = (angle, next, pitch, tall, thick) => {
  const x = Math.sin(angle) - pitch;
  const y = Math.cos(angle);
  return -x * Math.cos(next) + y * Math.sin(next) - thick * tall;
};
const bisect = (low, high, good) => {
  let [a, b] = [low, high];
  for (let n = 0; n < 40; n++) {
    const m = (a + b) / 2;
    if (good(m)) a = m;
    else b = m;
  }
  return a;
};
const PITCH = GAP + THICK * GROW;

/** Angles of all dominoes, index 1 to COUNT, in radians. */
export function angles(t) {
  const out = new Array(COUNT + 1).fill(0);
  let first = 0;
  while (first < COUNT && t >= hits[first + 1]) first++;
  if (!first) return out;
  out[first] = Math.min(Math.PI / 2, falling(first, t));
  for (let i = first - 1; i > 0; i--) {
    const next = i + 1 === first ? pushed(first, out[first], t) : out[i + 1];
    out[i] = bisect(0, Math.PI / 2, (a) => room(a, next, PITCH, GROW, THICK) >= 0);
  }
  return out;
}
/** Rocking back, the stubborn one comes to rest on its pusher, which therefore never moves back itself. */
function pushed(i, angle, t) {
  if (i !== STUBBORN) return angle;
  let least = angle;
  for (let s = t; s < hits[i + 1]; s += 1 / 60) least = Math.min(least, falling(i, s));
  return least;
}
export const clearance = (angle, next) => room(angle, next, PITCH, GROW, THICK);

/** The tower behind the last domino, in heights of that domino: its front edge, its thickness. */
export const TOWER = { front: 0.62, thick: 0.14, tall: 443 / height(COUNT) };
export function towerAngle(t) {
  const a = angles(t)[COUNT];
  const free = (b) => {
    const x = Math.sin(a) - TOWER.front;
    return -x * Math.cos(b) + Math.cos(a) * Math.sin(b) - TOWER.thick;
  };
  if (free(0) >= 0) return 0;
  return Math.PI / 2 - bisect(0, Math.PI / 2, (b) => free(Math.PI / 2 - b) >= 0);
}

/** Which domino the camera is with; runs smoothly, right with the hits. */
export function focus(t) {
  let sum = 0;
  for (let n = 0; n < 24; n++) {
    const s = t - 0.12 + ((n + 0.5) / 24 - 0.5) * 0.9;
    let i = 1;
    while (i < COUNT && s >= hits[i + 1]) i++;
    let u = i < COUNT ? (s - hits[i]) / (hits[i + 1] - hits[i]) : 0;
    // It stays with the stubborn one until that one goes.
    if (i === STUBBORN) u = Math.max(0, (u - 0.62) / 0.38);
    sum += s <= hits[1] ? 1 : i + u;
  }
  return sum / 24;
}

export function label(i) {
  const h = height(i);
  if (h < 0.01) return `${+(h * 1000).toFixed(1)} mm`;
  if (h < 1) return `${+(h * 100).toFixed(h < 0.1 ? 1 : 0)} cm`;
  return `${+h.toFixed(h < 10 ? 1 : 0)} m`;
}

/** How a chain of growing dominoes falls, whatever its length. Metres and seconds, no drawing. */
export const GROW = 1.5;
/** Thickness, width and gap to the next one, as parts of the height. */
export const THICK = 0.15;
export const WIDE = 0.5;
const GAP = 0.55;
const PITCH = GAP + THICK * GROW;
const TOUCH = Math.asin(GAP);
export const height = (i) => 0.005 * GROW ** (i - 1);
/** The front lower edge, about which a domino falls. The chain looks the same at every size. */
export const FRONT = PITCH / (GROW - 1);
export const foot = (i) => FRONT * height(i);

export const smooth = (a, b, x) => {
  const k = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return k * k * (3 - 2 * k);
};
export const bisect = (low, high, good) => {
  let [a, b] = [low, high];
  for (let n = 0; n < 40; n++) {
    const m = (a + b) / 2;
    if (good(m)) a = m;
    else b = m;
  }
  return a;
};
/** Room between the top edge of a leaning block and the back of the next one; all in the first one's height. */
const slab = (angle, next) => {
  const x = Math.sin(angle) - PITCH;
  const y = Math.cos(angle);
  return -x * Math.cos(next) + y * Math.sin(next) - THICK * GROW;
};

/**
 * hits[i] is the moment domino i is pushed; hits[count + 1] is when the last one lies flat. `stubborn` nearly stays up.
 * Other shapes bring their own `room`, the angle `touch` at which one reaches the next, and `end`, where the last one stops.
 */
export function chain({ count, hits, stubborn, room = slab, touch = TOUCH, end = Math.PI / 2 }) {
  /** Angle of a domino that has not reached the next one yet. */
  function falling(i, t) {
    const u = (t - hits[i]) / (hits[i + 1] - hits[i]);
    if (i === count) return Math.min(1, 0.16 * u + 0.84 * u ** 2.3) * end;
    if (i !== stubborn) return touch * (0.3 * u + 0.7 * u * u);
    // It leans to its balance point (8.5 degrees), hangs there, sinks back a little, and goes after all.
    const s = u * 2;
    const lean =
      0.142 * smooth(0, 0.4, s) - 0.045 * smooth(0.4, 0.85, s) + 0.05 * smooth(0.85, 1.35, s);
    return lean + (touch - 0.147) * Math.max(0, (s - 1.3) / 0.7) ** 2;
  }
  /** Rocking back, the stubborn one comes to rest on its pusher, which therefore never moves back itself. */
  function pushed(i, angle, t) {
    if (i !== stubborn) return angle;
    let least = angle;
    for (let s = t; s < hits[i + 1]; s += 1 / 60) least = Math.min(least, falling(i, s));
    return least;
  }
  /** Angles of all dominoes, index 1 to count, in radians. */
  function angles(t) {
    const out = new Array(count + 1).fill(0);
    let first = 0;
    while (first < count && t >= hits[first + 1]) first++;
    if (!first) return out;
    out[first] = Math.min(Math.PI / 2, falling(first, t));
    for (let i = first - 1; i > 0; i--) {
      const next = i + 1 === first ? pushed(first, out[first], t) : out[i + 1];
      out[i] = bisect(0, Math.PI / 2, (a) => room(a, next) >= 0);
    }
    return out;
  }
  /** Which domino the camera is with; runs smoothly, right with the hits. */
  function focus(t) {
    let sum = 0;
    for (let n = 0; n < 24; n++) {
      const s = t - 0.12 + ((n + 0.5) / 24 - 0.5) * 0.9;
      let i = 1;
      while (i < count && s >= hits[i + 1]) i++;
      let u = i < count ? (s - hits[i]) / (hits[i + 1] - hits[i]) : 0;
      // It stays with the stubborn one until that one goes.
      if (i === stubborn) u = Math.max(0, (u - 0.62) / 0.38);
      sum += s <= hits[1] ? 1 : i + u;
    }
    return sum / 24;
  }
  return { angles, clearance: room, focus };
}

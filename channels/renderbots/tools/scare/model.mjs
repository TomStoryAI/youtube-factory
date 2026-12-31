/** Nothing scares this cat: ever bigger things behind her, not a hair moves. Then a cucumber. Units: she is about two high. */
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const smooth = (a, b, x) => {
  const k = clamp((x - a) / (b - a));
  return k * k * (3 - 2 * k);
};
export const lerp = (a, b, k) => a + (b - a) * k;

export const SECONDS = 21.6;
/** at: it comes; roar: it is loud. The first one is there already when the film begins. */
export const GUESTS = [
  { id: 'rex', name: 'T-REX', at: -0.7, roar: 0.35 },
  { id: 'dog', name: 'BIG DOG', at: 2.7, roar: 3.35 },
  { id: 'shark', name: 'SHARK', at: 5.0, roar: 5.65 },
  { id: 'giant', name: 'MONSTER', at: 7.3, roar: 8.4 },
];
/** all: everybody at once; hush: silence; roll: the cucumber comes; rest: it lies; see: she looks; */
export const TIMES = {
  all: 9.7,
  hush: 11.2,
  roll: 11.5,
  rest: 12.7,
  see: 13.0,
  know: 13.75,
  go: 14.35,
  space: 15.6,
  back: 17.5,
  look: 17.75,
  flee: 18.35,
  land: 19.65,
};
/** How thick the cucumber is: big for a hamster. */
export const THICK = 0.142;
/** Where it stops: beside her, on the wall. */
export const LIES = [1.06, THICK, 0.52];
/** His size, and how far behind the cucumber he is while he pushes. */
export const SMALL = 0.5;
export const BEHIND = 0.55;
/** Her height above the wall. Up like a rocket, a slow turn in space, down again on the very same place. */
export function height(t) {
  const { go, space, back, land } = TIMES;
  if (t < go || t > land + 0.5) return 0;
  if (t < space) return 90 * ((t - go) / (space - go)) ** 1.7;
  if (t < back) return 90;
  if (t < land) return 26 * (1 - ((t - back) / (land - back)) ** 2.4) * (t > land - 0.75 ? 1 : 1);
  const k = (t - land) / 0.5;
  return 0.16 * Math.sin(Math.PI * k) * (1 - k);
}
/** The cucumber: is pushed in from the right, rocks twice, hops when she lands and rolls away again. */
export function roll(t) {
  const { roll: from, rest, land } = TIMES;
  const [x, y, z] = LIES;
  if (t < from) return { at: [x + 1.7, y, z], turn: 0, seen: false };
  if (t < rest) {
    const k = (t - from) / (rest - from);
    // In three heaves: it is heavy, and he is small.
    const far = 1.7 * (1 - k - 0.045 * Math.sin(k * 6 * Math.PI)) ** 1.35;
    return { at: [x + far, y, z], turn: far / THICK, seen: true };
  }
  if (t < land) {
    const u = t - rest;
    return { at: [x, y, z], turn: 0.22 * Math.sin(u * 9) * Math.exp(-u * 3.4), seen: true };
  }
  const u = t - land;
  const far = 0.4 * u + 4.2 * u * u;
  return {
    at: [x + far, y + Math.max(0, 1.7 * u - 6 * u * u), z],
    turn: far / THICK,
    seen: far < 5,
  };
}
/** The hamster: he brings it, looks what she makes of it, says hello to the monsters, and then it comes rolling after him. */
export function helper(t) {
  const { rest, land, go, look, flee, know } = TIMES;
  const c = roll(t);
  const push = 1 - smooth(rest + 0.04, rest + 0.2, t);
  const turned = smooth(rest + 0.12, rest + 0.42, t);
  const run = smooth(land + 0.02, land + 0.16, t);
  // One step back from his work; later he has to be quicker than it is.
  const x = c.at[0] + BEHIND + 0.09 * turned + 0.3 * run + 0.5 * Math.max(0, t - land - 0.1);
  const jump = (at, high, long) => high * Math.sin(Math.PI * clamp((t - at) / long));
  return {
    at: [x, jump(go, 0.2, 0.34) + jump(land, 0.2, 0.26), LIES[2]],
    yaw: lerp(lerp(-Math.PI / 2, -0.62, turned), Math.PI / 2, run),
    push,
    run: t < rest ? 0.75 : run,
    stride: x / 0.62,
    /** up: he looks after her; her: he looks at her; hello: his paw is up. */
    her: turned * (1 - smooth(go, go + 0.1, t)),
    up: smooth(go, go + 0.12, t) * (1 - smooth(look - 0.15, look + 0.05, t)),
    worry: smooth(know, know + 0.2, t),
    hello: smooth(look + 0.05, look + 0.2, t) * (1 - smooth(flee + 0.75, flee + 0.95, t)),
    seen: c.seen || (t > land && c.at[0] < 4),
  };
}
/** How much of a guest is up behind the wall: 0 hidden, 1 there. */
export function up(guest, t) {
  const { flee, land } = TIMES;
  const spring = (u) => (u <= 0 ? 0 : 1 - Math.exp(-u * 6.5) * Math.cos(u * 11));
  const i = GUESTS.indexOf(guest);
  const gone = smooth(flee + 0.1 * i, flee + 0.42 + 0.1 * i, t);
  let k = spring(t - guest.at) * (1 - gone);
  // At the end the first one comes back: the film begins again.
  if (i === 0 && t > land) k = spring(t - SECONDS - guest.at);
  return k;
}
export function roar(guest, t) {
  const one = (at, long) => smooth(at, at + 0.14, t) * (1 - smooth(at + long, at + long + 0.3, t));
  const again = guest.id === 'rex' ? one(SECONDS + guest.roar, 1.3) : 0;
  return Math.max(one(guest.roar, 1.25), one(TIMES.all, 1.15), again);
}
/** What the meter shows. */
export function fear(t) {
  if (t < TIMES.know) return 0;
  if (t < TIMES.back) return Math.round(9999 * clamp((t - TIMES.know) / 0.55) ** 2);
  return t < TIMES.land ? 9999 : 0;
}

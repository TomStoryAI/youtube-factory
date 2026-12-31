/** Which one is the cat? A shelf full of bread, four levels. The cat lies in one box as a loaf; in the last level nobody is bread. */
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const smooth = (a, b, x) => {
  const k = clamp((x - a) / (b - a));
  return k * k * (3 - 2 * k);
};
export const lerp = (a, b, k) => a + (b - a) * k;
export const hash = (a, b = 0) => {
  const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return x - Math.floor(x);
};

export const SECONDS = 22;
/** cols × rows of boxes; from: the shelf stands; show: the answer; cat: number of her box, counted from the top left. */
export const LEVELS = [
  { name: 'LEVEL 1', cols: 1, rows: 2, from: 0, show: 3.0, cat: 1 },
  { name: 'LEVEL 2', cols: 2, rows: 3, from: 5.0, show: 8.5, cat: 4 },
  { name: 'LEVEL 3', cols: 3, rows: 4, from: 10.5, show: 14.6, cat: 5 },
  { name: 'LEVEL 99', cols: 4, rows: 5, from: 16.6, show: 19.0, cat: -1 },
];
/** The shelf turns this long before the next level begins. */
export const TURN = 1.2;
/** Which level is in front, as a number that glides from one to the next; at the end it is the first one again. */
export function front(t) {
  let p = 0;
  for (const level of LEVELS.slice(1)) p += smooth(level.from - TURN, level.from, t);
  return p + smooth(SECONDS - TURN, SECONDS, t);
}
/** Inner size of the shelf and where its boxes are. */
export const SHELF = { wide: 3.3, high: 5.0, deep: 2.1, board: 0.075 };
export function box(level, i) {
  const [w, h] = [SHELF.wide / level.cols, SHELF.high / level.rows];
  const [col, row] = [i % level.cols, Math.floor(i / level.cols)];
  return {
    x: -SHELF.wide / 2 + (col + 0.5) * w,
    // Floor of the box.
    y: SHELF.high / 2 - (row + 1) * h + SHELF.board / 2,
    // So far behind the front edge that all of her lies on the board.
    z: -(Math.min((w - SHELF.board) * 0.82, (h - SHELF.board) * 0.85, 1.95) * 0.5 + 0.08),
    w: w - SHELF.board,
    h: h - SHELF.board,
    size: Math.min((w - SHELF.board) * 0.82, (h - SHELF.board) * 0.85, 1.95),
  };
}
/** When the bread of a box turns out to be a cat; undefined: it is bread. In the last level it runs through the shelf like a wave. */
export function turns(level, i) {
  if (level.cat >= 0) return i === level.cat ? level.show : undefined;
  const [col, row] = [i % level.cols, Math.floor(i / level.cols)];
  return level.show + 0.075 * (col + row * 1.6) + 0.03 * hash(i, 3);
}
/** Who turns the shelf: the hamster; he and the cow, because he cannot do it alone any more; the cow with him on her back; the hamster again. */
export const PUSHES = [...LEVELS.slice(1).map((x) => x.from), SECONDS].map((to, i) => ({
  start: to - TURN,
  ham: i !== 2,
  cow: i === 1 || i === 2,
}));
export const HAM = 0.95;
export const COW = 1.05;
/** So far they stand from what they push. */
const FAR = { ham: 0.86 * HAM, cow: 1.0 * COW };
/** Where they push: seen from the post, to the front of the side. */
const SPOT = { ham: 1.45, cow: 0.35 };
/**
 * One of the two at the time t: they come running from the right, push the side of the shelf in front of them round to the front,
 * let go, and run out to the left. push: how firmly; heave: he pushes and nothing moves.
 */
export function pusher(who, t) {
  for (const p of PUSHES) {
    if (!p[who]) continue;
    const early = who === 'ham' ? 0.76 : p.ham ? 0.5 : 0.78;
    const u = t - p.start;
    if (u < -early || u > 1.18) continue;
    const near = SHELF.wide / 2 + SHELF.board / 2 + FAR[who];
    // With him on her back she pushes further in front, where one sees them both.
    const side = who === 'cow' && !p.ham ? 1.05 : SPOT[who];
    const come = smooth(-early, -early + 0.42, u);
    const FREE = 0.63;
    const turn = Math.PI * smooth(0, TURN, Math.min(u, FREE));
    const [c, s] = [Math.cos(turn), Math.sin(turn)];
    const x = near + 2.6 * (1 - come);
    // Free again: out to the left, always further away from the corner that comes behind them.
    const off = Math.max(0, u - FREE);
    return {
      at: [
        x * c - side * s - 9.5 * off - 6 * off * off,
        0,
        x * s + side * c - SHELF.deep + 0.35 * off,
      ],
      yaw:
        -Math.PI / 2 -
        turn +
        (Math.PI / 2 + 0.04) * smooth(FREE, FREE + 0.16, u) * (turn / (Math.PI / 2)),
      push: smooth(-early + 0.36, -early + 0.46, u) * (1 - smooth(FREE - 0.02, FREE + 0.08, u)),
      heave: who === 'ham' ? smooth(-0.5, -0.4, u) * (1 - smooth(0, 0.1, u)) : 0,
      run: u < -early + 0.42 ? 1 : u < 0 ? 0.35 : 1,
      stride: u * (who === 'ham' ? 5.5 : 3.2),
      alone: !p.ham || !p.cow,
      rides: who === 'cow' && !p.ham,
      u,
    };
  }
}
/** Seconds left on the clock: 3, 2, 1, then nothing. */
export const left = (level, t) => clamp((level.show - t) / (level.show - level.from - 0.1));

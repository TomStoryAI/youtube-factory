/** Building blocks of a marble track. Each one starts at the height y and returns the height below it. */
import { random } from './physics.mjs';

/** Half the width between the outer walls. */
export const HALF = 8;

export function builder(seed) {
  const rand = random(seed * 7919 + 13);
  const parts = [];
  const zones = [];
  const add = (ax, ay, bx, by, o = {}) =>
    parts.push({ ax, ay, bx, by, r: 0.16, e: 0.35, mu: 0.12, kind: 'bar', sound: 'wood', ...o });
  const pin = (x, y, o = {}) =>
    add(x, y, x, y, { r: 0.22, e: 0.5, kind: 'pin', sound: 'glass', ...o });
  const spin = (cx, cy, arm, arms, speed, phase, o = {}) => {
    for (let i = 0; i < arms; i++) {
      const a = (i / arms) * Math.PI * 2;
      add(0, 0, Math.cos(a) * arm, Math.sin(a) * arm, {
        kind: 'spinner',
        sound: 'metal',
        r: 0.18,
        e: 0.2,
        ...o,
        motion: { type: 'spin', cx, cy, speed, phase },
      });
    }
  };

  const blocks = {
    pins(y, rows = 7) {
      for (let row = 0; row < rows; row++) {
        // The outer pins leave more than one marble of room to the wall, otherwise marbles rest there.
        const many = row % 2 ? 6 : 7;
        for (let i = 0; i < many; i++)
          pin((i - (many - 1) / 2) * 2.15, y - 1.5 - row * 2.1 + (rand() - 0.5) * 0.2);
      }
      return y - rows * 2.1 - 2;
    },
    zigzag(y, ramps = 5) {
      for (let i = 0; i < ramps; i++) {
        const side = i % 2 ? 1 : -1;
        const top = y - 1.4 - i * 4.6;
        add(side * HALF, top, -side * (HALF - 3), top - 3.1, { mu: 0.16, e: 0.2 });
      }
      return y - ramps * 4.6 - 2.2;
    },
    spinners(y, rows = 3) {
      for (let row = 0; row < rows; row++) {
        const cy = y - 4 - row * 6.2;
        const way = row % 2 ? 1 : -1;
        const xs = row % 2 ? [0] : [-4.1, 4.1];
        const arm = row % 2 ? 4.6 : 2.7;
        for (const [i, x] of xs.entries())
          spin(x, cy, arm, 4, way * (i ? -1 : 1) * (1.5 + rand() * 0.5), rand() * 6);
        if (row % 2) {
          add(-HALF, cy + 1.6, -5.4, cy + 0.2);
          add(HALF, cy + 1.6, 5.4, cy + 0.2);
        }
      }
      return y - rows * 6.2 - 2.6;
    },
    funnel(y, gap = 2.3) {
      const shake = (phase) => ({ type: 'slide', dx: 0.22, dy: 0, speed: 9, phase });
      add(-HALF - 0.4, y - 1.5, -gap / 2 - 0.2, y - 7.5, { motion: shake(0), mu: 0.08, e: 0.2 });
      add(HALF + 0.4, y - 1.5, gap / 2 + 0.2, y - 7.5, { motion: shake(1.7), mu: 0.08, e: 0.2 });
      add(-3, y - 11, 0, y - 9.6);
      add(3, y - 11, 0, y - 9.6);
      return y - 13;
    },
    bumpers(y, rows = 4) {
      for (let row = 0; row < rows; row++) {
        const xs = row % 2 ? [-5.6, -1.87, 1.87, 5.6] : [-3.73, 0, 3.73];
        for (const x of xs)
          pin(x, y - 2.4 - row * 3.5, { r: 0.95, e: 1.15, kind: 'bumper', sound: 'bumper' });
      }
      return y - rows * 3.5 - 2.6;
    },
    sliders(y, rows = 4) {
      for (let row = 0; row < rows; row++) {
        const cy = y - 3 - row * 4.4;
        const motion = {
          type: 'slide',
          dx: 3.1,
          dy: 0,
          speed: 1.3 + rand() * 0.6,
          phase: row * 1.9,
        };
        for (const x of [-9.4, 0, 9.4]) {
          add(x - 2.9, cy - 0.55, x, cy + 0.45, { kind: 'slider', sound: 'metal', motion });
          add(x, cy + 0.45, x + 2.9, cy - 0.55, { kind: 'slider', sound: 'metal', motion });
        }
      }
      return y - rows * 4.4 - 2.2;
    },
    pistons(y, rows = 5) {
      // Small roofs that jump up and down, every second one against its neighbour.
      for (let row = 0; row < rows; row++) {
        const cy = y - 3.2 - row * 4.6;
        const xs = row % 2 ? [-3.6, 0, 3.6] : [-5.4, -1.8, 1.8, 5.4];
        const speed = 3.4 + rand() * 1.2;
        for (const [i, x] of xs.entries()) {
          const motion = { type: 'slide', dx: 0, dy: 1.1, speed, phase: i * Math.PI + row };
          add(x - 0.95, cy - 0.45, x, cy + 0.3, { kind: 'slider', sound: 'metal', motion });
          add(x, cy + 0.3, x + 0.95, cy - 0.45, { kind: 'slider', sound: 'metal', motion });
        }
      }
      return y - rows * 4.6 - 2.6;
    },
    pendulums(y, rows = 4) {
      // Hammers on long arms. They hang from the wall and hit whatever rolls past.
      for (let row = 0; row < rows; row++) {
        const cy = y - 1.8 - row * 5.8;
        const xs = row % 2 ? [0] : [-4, 4];
        const speed = 1.9 + rand() * 0.5;
        const motion = (x) => ({ type: 'swing', cx: x, cy, wide: 1, speed, phase: x + row * 1.3 });
        for (const x of xs) {
          const o = { kind: 'spinner', sound: 'metal', e: 0.3 };
          add(0, 0, 0, -2.9, { ...o, r: 0.14, motion: motion(x) });
          add(0, -3.4, 0, -3.4, { ...o, r: 0.85, kind: 'hammer', motion: motion(x) });
        }
        if (row % 2)
          for (const side of [-1, 1])
            add(side * HALF, cy - 1.2, side * 5.2, cy - 2.8, { mu: 0.16 });
      }
      return y - rows * 5.8 - 2.4;
    },
    stairs(y, steps = 5) {
      const side = rand() < 0.5 ? 1 : -1;
      for (let i = 0; i < steps; i++) {
        const top = y - 1.6 - i * 3.1;
        const way = i % 2 ? -side : side;
        add(way * 8, top, way * 1.9, top - 1.9, { mu: 0.18 });
        add(way * -8, top - 0.2, way * -4.6, top - 1.4, { mu: 0.18 });
      }
      return y - steps * 3.1 - 2.4;
    },
    wheel(y) {
      // One huge slow wheel that carries marbles round, sometimes to the wrong side.
      const cy = y - 8.6;
      spin(0, cy, 6.1, 6, (rand() < 0.5 ? -1 : 1) * 0.75, rand() * 6);
      add(-HALF, y - 1.4, -3.4, y - 2.2);
      add(HALF, y - 1.4, 3.4, y - 2.2);
      return y - 17;
    },
    slats(y, rows = 6) {
      for (let row = 0; row < rows; row++) {
        const many = row % 2 ? 3 : 4;
        for (let i = 0; i < many; i++) {
          const x = (i - (many - 1) / 2) * 3.7;
          const tilt = rand() < 0.5 ? 1 : -1;
          const cy = y - 2 - row * 2.7;
          add(x - 0.75, cy + 0.5 * tilt, x + 0.75, cy - 0.5 * tilt);
        }
      }
      return y - rows * 2.7 - 2;
    },
    split(y, arm = 3) {
      // An arm of 2.2 leaves room beside the mill; with 3 a marble can be held against the wall.
      // A short lane with a mill in it, and a long lane without.
      add(-0.8, y - 2, -0.8, y - 15, { kind: 'wall' });
      add(HALF, y - 1.2, 3.2, y - 3.2);
      for (let i = 0; i < 3; i++) {
        const top = y - 4.4 - i * 3.4;
        const left = i % 2 === 0;
        add(left ? -0.8 : HALF, top, left ? 5.6 : 1.6, top - 1.7, { mu: 0.18 });
      }
      spin(-4.4, y - 8.4, arm, 3, 1.25, rand() * 6);
      return y - 17;
    },
  };

  return { rand, parts, zones, add, pin, spin, blocks };
}

/** A whole track: a start box, the named blocks and the finish with a tray. */
export function buildTrack({ seed, plan, opens = 3 }) {
  const b = builder(seed);
  const start = [];
  for (let row = 0; row < 3; row++)
    for (let i = 0; i < 8; i++)
      start.push([-6.3 + i * 1.8 + (row % 2 ? 0.35 : 0), 0.75 + row * 1.15]);
  b.add(-HALF, 0, HALF, 0, { kind: 'gate', motion: { type: 'gate', openAt: opens } });
  let y = -1;
  for (const [name, ...args] of plan) {
    const top = y;
    if (!b.blocks[name]) throw new Error(`unknown block ${name}`);
    y = b.blocks[name](y, ...args);
    b.zones.push({ name, top, bottom: y });
  }
  const finish = y - 1;
  const bottom = finish - 9;
  b.add(-HALF, bottom, HALF, bottom, { kind: 'wall', r: 0.3, e: 0.15, mu: 0.5 });
  for (const side of [-1, 1])
    b.add(side * (HALF + 0.3), 8, side * (HALF + 0.3), bottom, { kind: 'wall', r: 0.3, e: 0.3 });
  return { seed, opens, start, parts: b.parts, zones: b.zones, finish, bottom };
}

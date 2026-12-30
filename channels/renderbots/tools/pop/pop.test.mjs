import { beforeAll, describe, expect, it } from 'vitest';
import { pop } from './bake.mjs';
import {
  BLOW,
  burst,
  DOOR,
  flight,
  KERNEL,
  lastKernel,
  notes,
  PAN,
  ROOM,
  SECONDS,
  START,
  SWELL,
  TING,
} from './model.mjs';
import { compose } from './sound.mjs';

const RATE = 48000;
const level = (side, from, to) => {
  let sum = 0;
  const [a, b] = [from, to].map((s) => Math.round(s * RATE));
  for (let i = a; i < b; i++) sum += side[i] ** 2;
  return 10 * Math.log10(sum / (b - a) + 1e-9);
};

describe('the score', () => {
  it('runs away: every eighth is shorter than the one before', () => {
    const eighths = notes.map((n, i) => n.long / ((notes[i + 1]?.eighth ?? 128) - n.eighth));
    for (let i = 1; i < eighths.length; i++) expect(eighths[i]).toBeLessThan(eighths[i - 1]);
  });
  it('starts within a third of a second and is longer than 20 seconds', () => {
    expect(START).toBeLessThan(0.34);
    expect(SECONDS).toBeGreaterThan(20);
    expect(DOOR < SWELL && SWELL < BLOW && BLOW < TING).toBe(true);
  });
  it('pops one piece per note first and more and bigger ones later', () => {
    expect(burst(notes[0]).count).toBe(1);
    expect(burst(notes.at(-1)).count).toBeGreaterThan(25);
    expect(burst(notes.at(-1)).r).toBeGreaterThan(6 * burst(notes[0]).r);
  });
});

describe('the loop', () => {
  it('ends with the kernel and the camera where they began', () => {
    expect(lastKernel(SECONDS)).toBeCloseTo(PAN.y + KERNEL, 6);
    expect(flight(0)[1]).toBe(PAN.x);
  });
});

describe('the sound', () => {
  const [left] = compose();
  it('starts much quieter than it gets, but not silent', () => {
    const [first, loud] = [level(left, 0, 1), level(left, 16, 19)];
    expect(first).toBeLessThan(loud - 10);
    expect(first).toBeGreaterThan(-36);
  });
  it('never clips', () => {
    let peak = 0;
    for (const x of left) peak = Math.max(peak, Math.abs(x));
    expect(peak).toBeLessThan(0.97);
  });
});

describe('the physics', () => {
  let show;
  beforeAll(async () => {
    show = await pop({ seconds: DOOR });
  }, 60_000);
  it('keeps every piece inside the walls until the door opens, except through the window', () => {
    let out = 0;
    for (const b of show.bodies)
      for (let i = 0; i < b.track.length; i += 7) {
        const [x, y, z] = [b.track[i], b.track[i + 1], b.track[i + 2]];
        const side = Math.abs(x) > (z > ROOM.z ? 6 : ROOM.x + 0.01);
        if (side || y < -0.05 || z < -ROOM.z - 0.01) out++;
      }
    expect(out).toBe(0);
  });
  it('lets no two pieces sink into each other where anybody can see it', () => {
    for (const t of [6, 12, 16, 17.4, DOOR - 0.05]) {
      const frame = Math.round(t * 60);
      const now = show.bodies
        .filter((b) => b.kind === 'flake' && b.born + 30 < frame)
        .map((b) => {
          const i = (frame - b.born) * 7;
          return { r: b.r * 0.9, x: b.track[i], y: b.track[i + 1], z: b.track[i + 2] };
        });
      let deep = 0;
      for (let i = 0; i < now.length; i++)
        for (let j = i + 1; j < now.length; j++) {
          const [p, q] = [now[i], now[j]];
          // At the bottom of the full house they are squeezed, behind the wall under the window.
          if (t > 16.5 && Math.min(p.y, q.y) < 1) continue;
          const gap = Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z) - p.r - q.r;
          deep = Math.max(deep, -gap / Math.min(p.r, q.r));
        }
      expect(deep).toBeLessThan(0.55);
    }
  });
  it('shows the lens nothing that touches it', () => {
    let near = 9;
    for (const b of show.bodies)
      for (let i = 0; i < b.track.length; i += 7) {
        const t = (b.born + i / 7 + 1) / 60;
        if (t < 7.2 || t > 13.5) continue;
        const [, x, y, z] = flight(t);
        near = Math.min(
          near,
          Math.hypot(b.track[i] - x, b.track[i + 1] - y, b.track[i + 2] - z) - b.r,
        );
      }
    expect(near).toBeGreaterThan(0.05);
  });
});

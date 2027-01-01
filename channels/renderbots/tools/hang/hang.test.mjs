import { CatmullRomCurve3, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { clashes, EAR_TIPS, earOf, LONG, limb, pads, skinOf, skull } from './body.mjs';
import { BASE, LIES, LOST, lean, paws, ROPE, ran, SECONDS, STAND, state, T } from './model.mjs';

const every = (step, look) => {
  for (let t = 0; t < SECONDS; t += step) look(t);
};
const far = (a, b) => Math.hypot(...a.map((x, i) => x - b[i]));

/** Where the camera has a point of her: [across, down], both 0 to 1 in the picture; and where the camera is, in her measure. */
const lens = ({ shot, grip, swing }) => {
  const [from, to] = [shot.from, shot.look].map((p) => new Vector3(...p));
  const [up, own] = [new Vector3(0, 1, 0), new Vector3(0, 0, 1)];
  const ahead = to.sub(from).normalize();
  const right = ahead.clone().cross(up).normalize();
  const over = right.clone().cross(ahead);
  const high = Math.tan((shot.fov * Math.PI) / 360);
  const hold = new Vector3(...grip);
  const at = (p) => {
    const w = p.clone().applyAxisAngle(own, swing).add(hold).sub(from);
    const d = 2 * w.dot(ahead) * high;
    return [0.5 + (w.dot(right) / d) * (16 / 9), 0.5 - w.dot(over) / d];
  };
  return { at, eye: from.clone().sub(hold).applyAxisAngle(own, -swing) };
};
const seen = ([x, y]) => x > 0 && x < 1 && y > 0 && y < 1;
/** What her arms do wrong at a moment, for everything the camera sees. */
const look = (q) => {
  const { at, eye } = lens(q);
  return clashes(q.giant, eye, (p) => seen(at(p)));
};
/** How far her free arm is from the ear beside it in the picture, in widths of the picture. */
const gap = (q) => {
  const { at } = lens(q);
  const ear = earOf(q.giant.head, 1).map(at).filter(seen);
  const arm = skinOf(q.giant.arms[1], 1, q.giant.open[1])
    .map(({ p }) => at(p))
    .filter(seen);
  let least = Number.POSITIVE_INFINITY;
  for (const [x, y] of ear)
    for (const [u, w] of arm) least = Math.min(least, Math.hypot(x - u, ((y - w) * 16) / 9));
  return least;
};

describe('the giant who hangs by a tail', () => {
  it('is long enough, and every moment comes after the one before', () => {
    expect(SECONDS).toBeGreaterThanOrEqual(20);
    const all = Object.values(T);
    expect([...all].sort((a, b) => a - b)).toEqual(all);
    expect(all.at(-1)).toBeLessThan(SECONDS);
  });
  it('never jumps from one picture to the next, and the camera neither', () => {
    every(1 / 60, (t) => {
      const [a, b] = [state(t), state(t + 1 / 60)];
      expect(far(a.grip, b.grip), `paws at ${t}`).toBeLessThan(0.045);
      expect(Math.abs(a.moon.y - b.moon.y), `moon at ${t}`).toBeLessThan(0.025);
      expect(far(a.shot.from, b.shot.from) / b.shot.S, `camera at ${t}`).toBeLessThan(0.52);
    });
  });
  it('holds the tail all the time, except while the moon leaves', () => {
    every(0.05, (t) => {
      const { lip, grip } = state(t);
      expect(far(lip, grip)).toBeCloseTo(ROPE + ran(t), 5);
      if (t < T.rise || t >= T.catch) expect(ran(t)).toBeCloseTo(0, 5);
    });
    // Far out of reach, not just out of her paw.
    expect(ran(T.drops)).toBeGreaterThan(0.35);
  });
  it('stands on the street only when both feet are down, and leaves it again', () => {
    expect(paws(T.land)).toBe(STAND);
    expect(paws(T.drops)).toBe(STAND);
    // Only when she bends her knees.
    every(0.05, (t) => expect(paws(t)).toBeGreaterThan(STAND - 0.1));
  });
  it('loses the first thing within two seconds, and the lady before the end', () => {
    expect(LOST.falls).toBeLessThanOrEqual(0.4);
    expect(LOST.lands).toBeLessThan(1.9);
    expect(lean(T.land)).toBe(0);
    expect(lean(T.drops)).toBeLessThan(0.35);
    expect(lean(SECONDS)).toBeCloseTo(LIES, 3);
  });
  it('never has an arm in an ear or in the head, nor a hand behind one of them', () => {
    const hits = [];
    every(0.05, (t) => {
      for (const hit of look(state(t))) hits.push(`${t.toFixed(2)} ${hit}`);
    });
    expect(hits).toEqual([]);
  });
  it('would notice a paw that is in an ear or behind it', () => {
    const q = state(T.land + 0.5);
    // The tip of her right ear is where the head says so; the arm goes there on purpose.
    const inside = skull(q.giant.head);
    const ear = new Vector3();
    for (let x = 0; x < 0.4 && !ear.x; x += 0.01)
      for (let y = -0.5; y < 0; y += 0.01)
        for (let z = 0; z < 0.5; z += 0.01)
          if (!ear.x && inside(new Vector3(x, y, z)) === 'right ear') ear.set(x, y, z);
    expect(ear.x).toBeGreaterThan(0);
    const put = (p) => {
      const points = limb({ hold: 1 }, 1).points;
      points[0].copy(p);
      return points;
    };
    const wrong = (p) => look({ ...q, giant: { ...q.giant, arms: [{ hold: 1 }, put(p)] } });
    expect(wrong(ear).join()).toContain('right arm in right ear');
    expect(wrong(ear.clone().add(new Vector3(0.02, 0.02, -0.3))).join()).toContain(
      'right arm behind',
    );
  });
  it('never shows her free arm at an ear, from the moment it lets go until it holds on again', () => {
    for (let t = T.open; t < T.bird + 1; t += 1 / 60)
      if (t < T.held || t > T.drops) expect(gap(state(t)), `at ${t}`).toBeGreaterThan(0.06);
  });
  it('would notice the swing of the version before, past the ear and in the picture', () => {
    const { giant, ...q } = state(T.land + 0.5);
    const past = [0.2, 0.4, 0.6].map((k) =>
      gap({ ...q, giant: { ...giant, arms: [{ hold: 1 }, { hold: 1 - k, high: k }] } }),
    );
    expect(Math.min(...past)).toBeLessThan(0.02);
  });
  it('pulls her paw back before the lady falls past in front of it', () => {
    for (let t = T.drops + 0.2; t < T.catch; t += 1 / 60) {
      const { giant, grip } = state(t);
      for (const { p } of skinOf(giant.arms[1], 1, giant.open[1]))
        expect(p.z + grip[2], `at ${t}`).toBeLessThan(BASE.z - 0.05);
    }
  });
  it('keeps every paw well away from the tips of her ears, and her arms as long as they are', () => {
    every(0.05, (t) => {
      const { giant } = state(t);
      const tips = EAR_TIPS(giant.head);
      for (const [i, shares] of giant.arms.entries()) {
        const { points } = limb(shares, i ? 1 : -1);
        for (const tip of tips)
          expect(points[0].distanceTo(tip), `paw ${i} at ${t}`).toBeGreaterThan(0.16);
        const long = new CatmullRomCurve3(points).getLength();
        expect(long, `arm ${i} at ${t}`).toBeGreaterThan(LONG * 0.94);
        expect(long, `arm ${i} at ${t}`).toBeLessThan(LONG * 1.01);
      }
    });
  });
  it('has the tail inside her fists, behind the toes and before the palm', () => {
    for (const side of [-1, 1]) {
      const [hand] = limb({ hold: 1 }, side).points;
      const [palm, ...toes] = pads(side);
      expect(hand.z + palm.size[2]).toBeLessThan(0);
      for (const { at, size } of toes) {
        expect(hand.z + at[2] - size[2]).toBeGreaterThan(-0.002);
        expect(Math.abs(hand.x + at[0]) + 0.01).toBeLessThan(size[0]);
      }
    }
  });
  it('reaches for the end of the tail and is always a little too late', () => {
    for (let t = T.seen + 0.2; t < T.drops; t += 0.05) {
      const { giant, end, grip } = state(t);
      const hand = limb(giant.arms[0], -1).points[0];
      const gap = end - (hand.y + 0.1);
      expect(gap, `at ${t} of ${grip[1]}`).toBeGreaterThan(0);
    }
  });
  it('loses the tail for everybody to see: a gap that grows, as long as her paw', () => {
    const gap = (t) => {
      const q = state(t);
      const paw = limb(q.giant.arms[0], -1).points[0].y;
      return (
        q.end - paw - Math.max(...pads(-1, q.giant.open[0]).map(({ at, size }) => at[1] + size[1]))
      );
    };
    expect(gap(T.seen - 0.1)).toBeLessThan(0);
    for (let t = T.seen + 0.2; t < T.seen + 0.4; t += 1 / 60)
      expect(gap(t), `at ${t}`).toBeGreaterThan(0);
    for (let t = T.seen + 0.5; t < T.drops; t += 1 / 60) {
      expect(gap(t), `at ${t}`).toBeGreaterThan(0.12);
      expect(gap(t + 1 / 60), `at ${t}`).toBeGreaterThan(gap(t) - 0.001);
    }
  });
  it('ends as it begins', () => {
    const [a, b] = [state(0), state(SECONDS)];
    expect(far(a.grip, b.grip)).toBeLessThan(1e-6);
    expect(far(a.shot.from, b.shot.from)).toBeLessThan(1e-3);
    for (const k of ['x', 'y', 'tilt']) expect(a.moon[k]).toBeCloseTo(b.moon[k], 5);
    for (const i of [0, 1, 2]) expect(a.giant.head[i]).toBeCloseTo(b.giant.head[i], 3);
  });
});

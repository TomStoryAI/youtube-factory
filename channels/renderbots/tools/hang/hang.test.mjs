import { CatmullRomCurve3, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import {
  arm,
  clashes,
  EAR_TIPS,
  earOf,
  isFree,
  LONG,
  limb,
  pads,
  SHORT,
  skinOf,
  skull,
  sleeve,
} from './body.mjs';
import {
  BASE,
  LIES,
  LOST,
  lean,
  paws,
  ROPE,
  ran,
  SECONDS,
  STAND,
  side,
  state,
  T,
} from './model.mjs';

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
/** How far an arm is from the ear beside it in the picture, in widths of the picture. i: 0 the left one, 1 the right one. */
const gap = (q, i = 1) => {
  const { at } = lens(q);
  const ear = earOf(q.giant.head, i).map(at).filter(seen);
  const arm = skinOf(q.giant.arms[i], i ? 1 : -1, q.giant.open[i], q.giant.stance)
    // What is behind her head is not seen.
    .filter(({ u }) => i || u < 0.3)
    .map(({ p }) => at(p))
    .filter(seen);
  let least = Number.POSITIVE_INFINITY;
  for (const [x, y] of ear)
    for (const [u, w] of arm) least = Math.min(least, Math.hypot(x - u, ((y - w) * 16) / 9));
  return least;
};

/** How long an arm is, its sharpest bend (as a radius), and to how many sides it bends one after the other. */
const shape = (points) => {
  const curve = new CatmullRomCurve3(points);
  const way = curve.getSpacedPoints(24);
  const out = { long: curve.getLength(), bend: 9, ways: 1 };
  let before = null;
  for (let i = 2; i < way.length - 2; i++) {
    const [a, b] = [way[i].clone().sub(way[i - 2]), way[i + 2].clone().sub(way[i])];
    const turn = a.clone().cross(b);
    out.bend = Math.min(out.bend, (a.length() + b.length()) / 2 / a.angleTo(b));
    if (before && before.dot(turn) < 0 && a.angleTo(b) > 0.03) out.ways++;
    before = turn;
  }
  return out;
};

/** How far the middle of an arm hangs below the straight line from the paw to the shoulder; negative is below. */
const sag = (points) => {
  const p = new CatmullRomCurve3(points).getPoints(20);
  const way = p[20].clone().sub(p[0]).normalize();
  const middle = p[10].clone().sub(p[0]);
  return middle.addScaledVector(way, -middle.dot(way)).y;
};
/** The fastest point of an arm from one picture to the next, and the pictures in which its bend changes sides. */
const moves = (list) => {
  const lines = list.map((points) => new CatmullRomCurve3(points).getPoints(20));
  const fast = lines
    .slice(1)
    .map((l, i) => Math.max(...l.map((p, j) => p.distanceTo(lines[i][j]))));
  const sides = list.map((points) => Math.sign(sag(points)));
  return {
    fast: Math.max(...fast),
    flips: sides.flatMap((x, i) => (i && x !== sides[i - 1] ? [i] : [])),
  };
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
    expect(lean(T.drops)).toBeLessThan(0.4);
  });
  it('puts the lady back on her feet, exactly as she stood, and lets her be seen like that', () => {
    expect(lean(T.bird)).toBeCloseTo(LIES, 1);
    expect(lean(T.crown + 0.6)).toBeCloseTo(0, 3);
    for (const t of [0, SECONDS]) {
      const { lady } = state(t);
      for (const x of [lady.lean, lady.alarm, lady.up]) expect(x).toBeCloseTo(0, 9);
    }
    // All of her is in the picture for a second, torch and star: seen from her paws, like everything the lens shows.
    for (let t = T.stands - 0.1; t < T.stands + 0.5; t += 0.05) {
      const q = state(t);
      for (const p of [
        [BASE.x - 0.3, 0, BASE.z],
        [BASE.x + 0.3, 0, BASE.z],
        [BASE.x - 0.12, 1.15, BASE.z],
      ]) {
        const own = new Vector3(...p.map((x, i) => x - q.grip[i]));
        own.applyAxisAngle(new Vector3(0, 0, 1), -q.swing);
        expect(seen(lens(q).at(own)), `${p} at ${t}`).toBe(true);
      }
    }
  });
  it('has a free arm like the arm of a cat: short, thick at the shoulder, one soft bow', () => {
    let free = 0;
    every(1 / 60, (t) => {
      const { giant } = state(t);
      if (!isFree(giant.arms[1])) return;
      free++;
      const { long, bend, ways } = shape(limb(giant.arms[1], 1, giant.stance).points);
      expect(long, `length at ${t}`).toBeGreaterThan(SHORT * 0.93);
      // What one sees: from the fingertips to the shoulder.
      expect(long + 0.06, `length at ${t}`).toBeLessThan(0.6);
      // Twice as wide as the arm is thick, or it is a hose.
      expect(bend, `bend at ${t}`).toBeGreaterThan(0.14);
      expect(ways, `bends at ${t}`).toBe(1);
    });
    expect(free).toBeGreaterThan(300);
    expect(sleeve(1) / sleeve(0)).toBeGreaterThan(1.7);
    // As thick above the wrist as the arm that holds on.
    expect(Math.abs(sleeve(0.3) - arm(0.15))).toBeLessThan(0.01);
  });
  it('would notice a hose: the long arm of the version before, and one with two bends', () => {
    expect(shape(limb({ hold: 1 }, 1).points).long).toBeGreaterThan(0.9);
    const snake = [0, 1, 2, 3, 4, 5].map(
      (i) => new Vector3(i * 0.1, 0.08 * Math.sin((i * Math.PI) / 2), 0),
    );
    expect(shape(snake).ways).toBeGreaterThan(1);
  });
  it('never flips her elbow, and no part of her free arm darts', () => {
    const list = [];
    for (let f = Math.ceil(T.away * 60); f < T.home * 60; f++) {
      const { giant } = state(f / 60);
      list.push(limb(giant.arms[1], 1, giant.stance).points);
    }
    const { fast, flips } = moves(list);
    // A third of the way from her shoulder to her paw in a tenth of a second is much for a hundred metres of cat.
    expect(fast).toBeLessThan(0.045);
    // Before it reaches out it hangs straight down, then the elbow is below all the time.
    expect(flips.filter((i) => T.away + i / 60 > T.held - 0.4)).toEqual([]);
    for (let t = T.held; t < T.home; t += 1 / 60) {
      const { giant } = state(t);
      expect(sag(limb(giant.arms[1], 1, giant.stance).points), `at ${t}`).toBeLessThan(-0.02);
    }
  });
  it('would notice an elbow that flips from one picture to the next, as in the version before', () => {
    const { giant } = state(T.drops);
    const { points } = limb(giant.arms[1], 1, giant.stance);
    const [hand, root] = [points[0], points.at(-1)];
    // The same arm, arched up like a trunk.
    const trunk = points.map((p, i) =>
      hand
        .clone()
        .lerp(root, i / 5)
        .multiplyScalar(2)
        .sub(p),
    );
    const { fast, flips } = moves([points, points, trunk, trunk]);
    expect(fast).toBeGreaterThan(0.09);
    expect(flips).toEqual([2]);
  });
  it('puts the lady up because of the pigeon: first it sits, then her torch jumps, then she rises', () => {
    for (let t = T.bird - 0.15; t < T.bird; t += 1 / 60) expect(lean(t)).toBeCloseTo(LIES, 2);
    expect(lean(T.bird + 0.1)).toBeLessThan(LIES - 0.12);
    expect(T.up - T.bird).toBeLessThan(0.2);
    expect(lean(T.up + 0.3)).toBeLessThan(lean(T.up) - 0.2);
    // And the camera rests before it comes down.
    const speed = (t) => far(state(t).shot.from, state(t + 1 / 60).shot.from);
    for (let t = T.bird - 0.2; t < T.up + 0.2; t += 1 / 60) expect(speed(t)).toBeLessThan(0.006);
  });
  it('changes the long arm for the short one only where nobody sees it', () => {
    // The last picture with the one and the first picture with the other.
    for (const [t, before, after] of [
      [T.away, 'hold', 'rest'],
      [T.home, 'swings', 'hold'],
    ])
      for (const [when, name] of [
        [t - 1 / 60, before],
        [t, after],
      ]) {
        const q = state(when);
        expect(Object.keys(q.giant.arms[1])).toContain(name);
        const { at } = lens(q);
        for (const { p } of skinOf({ [name]: 1 }, 1, 1, q.giant.stance)) {
          const [x, y] = at(p);
          const out = x < -0.01 || x > 1.01 || y < -0.01 || y > 1.01;
          expect(out, `${name} at ${when}: ${x} ${y}`).toBe(true);
        }
      }
  });
  it('has her paw on the lady as long as it stops her, and gives a little when the weight comes', () => {
    for (let t = T.held; t <= T.drops; t += 0.05) {
      const { giant, lady, grip } = state(t);
      const hand = limb(giant.arms[1], 1, giant.stance).points[0];
      const there = side(lady.lean);
      const d = Math.hypot(...[hand.x, hand.y, hand.z].map((x, i) => x + grip[i] - there[i]));
      expect(d, `at ${t}`).toBeGreaterThan(0.045);
      expect(d, `at ${t}`).toBeLessThan(0.055);
    }
    expect(lean(T.held + 0.16)).toBeGreaterThan(lean(T.held) + 0.03);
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
    for (let t = T.away; t < T.home; t += 1 / 60)
      expect(gap(state(t)), `at ${t}`).toBeGreaterThan(0.06);
  });
  it('keeps the arm that holds on clear of her ear while she leans', () => {
    for (let t = T.held - 0.1; t < T.seen - 0.2; t += 1 / 30)
      expect(gap(state(t), 0), `at ${t}`).toBeGreaterThan(0.01);
  });
  it('would notice the swing of the version before, past the ear and in the picture', () => {
    const { giant, ...q } = state(T.land + 0.5);
    const past = [0.2, 0.4, 0.6].map((k) =>
      gap({ ...q, giant: { ...giant, arms: [{ hold: 1 }, { hold: 1 - k, swings: k }] } }),
    );
    expect(Math.min(...past)).toBeLessThan(0.02);
  });
  it('pulls her paw back before the lady falls past in front of it', () => {
    for (let t = T.drops + 0.22; t < T.catch - 0.1; t += 1 / 60) {
      const { giant, grip } = state(t);
      for (const { p } of skinOf(giant.arms[1], 1, giant.open[1], giant.stance))
        expect(p.z + grip[2], `at ${t}`).toBeLessThan(BASE.z - 0.05);
    }
  });
  it('keeps every paw well away from the tips of her ears, and her arms as long as they are', () => {
    every(0.05, (t) => {
      const { giant } = state(t);
      const tips = EAR_TIPS(giant.head);
      for (const [i, shares] of giant.arms.entries()) {
        const { points } = limb(shares, i ? 1 : -1, giant.stance);
        for (const tip of tips)
          expect(points[0].distanceTo(tip), `paw ${i} at ${t}`).toBeGreaterThan(0.16);
        if (isFree(shares)) continue;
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

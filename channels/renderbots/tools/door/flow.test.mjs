import assert from 'node:assert/strict';
import { it, vi } from 'vitest';
import { FROM, LIP, N, rest, TO } from './flow.mjs';
import { act, body, FILM, motion, PASSES } from './show.mjs';

const test = it;
vi.setConfig({ testTimeout: 60_000 });
const frames = Array.from({ length: Math.round(FILM * 60) + 1 }, (_, i) => i / 60);
const slices = Array.from({ length: 89 }, (_, i) => FROM + ((TO - FROM) * i) / 88);

test('inside the ring she is never wider than the ring, and she touches it', () => {
  for (const t of frames) {
    const { at, free } = motion(t);
    if (free) continue;
    const b = body(t);
    const c = b.slice(b.ring.push - at);
    const wide = rest(c) * b.width(c);
    assert.ok(
      wide <= b.ring.r + 0.012,
      `${t.toFixed(2)}: ${wide.toFixed(3)} in ${b.ring.r.toFixed(3)}`,
    );
    if (rest(c) > motion(t).hole + 0.03)
      assert.ok(wide > b.ring.r - 0.012, `${t.toFixed(2)}: air of ${(b.ring.r - wide).toFixed(3)}`);
  }
});
test('nothing of her is a plate: her outline never gets wide all at once', () => {
  for (const t of frames) {
    const { at, free } = motion(t);
    if (free) continue;
    const b = body(t);
    for (let i = 1; i < slices.length; i++) {
      const [p, q] = [slices[i - 1], slices[i]];
      // At rest she has a round behind and a round head; only what the ring adds is looked at.
      if (Math.abs(b.place(q) + at) > 0.8 || rest(p) < 0.2 || rest(q) < 0.2) continue;
      const steep =
        Math.abs(rest(q) * b.width(q) - rest(p) * b.width(p)) /
        Math.max(1e-6, b.place(q) - b.place(p));
      const own = Math.abs(rest(q) - rest(p)) / (q - p);
      assert.ok(steep < 3 + own, `${t.toFixed(2)} at ${q.toFixed(2)}: ${steep.toFixed(1)}`);
    }
  }
});
test('no slice of her slams: from picture to picture it goes at most a sixth of her length', () => {
  let before;
  for (const t of frames) {
    const { at, free } = motion(t);
    const now = free ? undefined : slices.map((c) => body(t).place(c) + at);
    if (now && before)
      now.forEach((w, i) => {
        assert.ok(Math.abs(w - before[i]) < 0.17, `${t.toFixed(2)}: ${(w - before[i]).toFixed(2)}`);
      });
    before = now;
  }
});
test('she keeps most of her weight in every ring', () => {
  const weight = (b, at) => {
    let sum = 0;
    for (let i = 1; i < N; i++) {
      const [p, q] = [FROM + ((TO - FROM) * (i - 1)) / (N - 1), FROM + ((TO - FROM) * i) / (N - 1)];
      sum += (rest(q) * b.width(q)) ** 2 * (b.place(q) - b.place(p));
    }
    return sum + 0 * at;
  };
  const full = weight(body(11.5), 0);
  for (const t of frames) {
    if (motion(t).free) continue;
    const k = weight(body(t), motion(t).at) / full;
    assert.ok(k > 0.88 && k < 1.3, `${t.toFixed(2)}: ${k.toFixed(2)}`);
  }
});
test('the rubber gives, swings back and is quiet again', () => {
  for (const p of PASSES) {
    const widest = Math.max(
      ...frames
        .filter((t) => t > p.stuck && t < p.pop + p.flow)
        .map((t) => body(t).ring.r - motion(t).hole),
    );
    assert.ok(widest > 0.03, `${widest}`);
  }
  assert.ok(Math.abs(body(12.4).ring.r - motion(12.4).hole) < 0.004);
});
test('paws on the floor stay where they are', () => {
  for (const key of ['paws', 'feet']) {
    let before;
    let slid = 0;
    for (const t of frames.filter((x) => x > 2.45 && x < 16.2)) {
      const p = act(t);
      const { at, free } = motion(t);
      // The treadmill of a stuck cat is on purpose.
      const stuck = PASSES.some((q) => t > q.stuck - 0.45 && t < q.pop + q.flow + 0.1);
      const now =
        free || stuck ? undefined : p[key].map((q) => ({ y: q.y, w: p.body.place(q.z) + at }));
      if (now && before)
        now.forEach((q, i) => {
          if (q.y < 0.002 && before[i].y < 0.002)
            slid = Math.max(slid, Math.abs(q.w - before[i].w));
        });
      before = now;
    }
    assert.ok(slid < 0.03, `${key} slide ${slid.toFixed(3)} in one picture`);
  }
});
test('her body runs round without a jump', () => {
  const [a, b] = [body(0), body(FILM)];
  const worst = Math.max(...a.line.map((x, i) => Math.abs(x - b.line[i])));
  assert.ok(worst < 0.03, `${worst}`);
  assert.ok(LIP < 0.15);
});
test('she wobbles like a pudding and does not pump like a balloon', () => {
  for (const p of PASSES)
    for (const side of [-1, 1]) {
      let [last, way, turns] = [undefined, 0, 0];
      for (const t of frames.filter((x) => x > p.stuck - 0.3 && x < p.pop + p.flow + 0.4)) {
        const b = body(t);
        const beside = slices.filter((c) => (b.place(c) + motion(t).at) * side > 0.15);
        const wide = Math.max(0, ...beside.map((c) => rest(c) * b.width(c)));
        last ??= wide;
        const now = Math.sign(wide - last);
        if (Math.abs(wide - last) > 0.03) {
          if (way && now !== way) turns++;
          way = now;
          last = wide;
        } else if (now === way) last = wide;
      }
      assert.ok(turns <= 5, `stuck at ${p.stuck}, side ${side}: ${turns} times`);
    }
});

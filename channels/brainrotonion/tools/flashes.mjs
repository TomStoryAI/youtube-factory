// Counts light flashes in a video: viewers with photosensitive epilepsy need at most three in any second (WCAG 2.3.1).
// A flash is a pair of opposite changes of at least 10 % brightness in more than a quarter of the picture.
//   node tools/flashes.mjs <video>
import { execFileSync } from 'node:child_process';

// Large regions: small things that fly past average out, real light changes stay. An estimate, not a certified test.
const W = 4;
const H = 7;
const FPS = 60;
const raw = execFileSync(
  'ffmpeg',
  [
    '-v',
    'error',
    '-i',
    process.argv[2],
    '-vf',
    `fps=${FPS},scale=${W}:${H}:flags=area,format=rgb24`,
    '-f',
    'rawvideo',
    '-',
  ],
  { maxBuffer: 1 << 28 },
);
const linear = Array.from({ length: 256 }, (_, v) =>
  v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4,
);
const cells = W * H;
const frames = raw.length / (cells * 3);

/** Counts for one kind of signal in every cell when it turns round after a big enough change. */
function turns(value, big) {
  // Brighter and darker are counted apart: only what changes together is a flash, the rest is movement.
  const when = [0, 1].map(() => Array.from({ length: frames }, () => 0));
  for (let c = 0; c < cells; c++) {
    let edge = value(0, c);
    let way = 0;
    for (let f = 1; f < frames; f++) {
      const v = value(f, c);
      if (way >= 0 ? v > edge : v < edge) edge = v;
      if (way === 0 && Math.abs(v - value(0, c)) >= big(v, edge)) way = v > value(0, c) ? 1 : -1;
      else if (way !== 0 && (edge - v) * way >= big(v, edge)) {
        when[way > 0 ? 0 : 1][f]++;
        way = -way;
        edge = v;
      }
    }
  }
  return when;
}
const rgb = (f, c) => {
  const i = (f * cells + c) * 3;
  return [linear[raw[i]], linear[raw[i + 1]], linear[raw[i + 2]]];
};
const light = (f, c) => {
  const [r, g, b] = rgb(f, c);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const redness = (f, c) => {
  const [r, g, b] = rgb(f, c);
  return r / (r + g + b + 1e-6) >= 0.8 ? Math.max(0, r - g - b) : 0;
};
const report = (name, when) => {
  // Changes within a tenth of a second belong to the same event.
  const events = [];
  for (let f = 0; f < frames; f++) {
    const sums = when.map((list) => list.slice(f, f + 6).reduce((a, n) => a + n, 0));
    const sum = Math.max(...sums);
    if (sum >= cells / 4) {
      events.push(f / FPS);
      f += 5;
    }
  }
  let worst = [0, 0];
  for (const from of events) {
    const n = events.filter((e) => e >= from && e < from + 1).length / 2;
    if (n > worst[0]) worst = [n, from];
  }
  const busy = events.filter((e) => events.filter((x) => x >= e && x < e + 1).length > 6);
  if (busy.length) console.log(`  too many from: ${busy.map((e) => e.toFixed(2)).join(' ')}`);
  console.log(`${name}: at most ${worst[0]} flashes in one second (from ${worst[1].toFixed(2)} s)`);
  return worst[0] <= 3;
};
const calm = report(
  'light',
  turns(light, (a, b) => (Math.min(a, b) < 0.8 ? 0.1 : 9)),
);
const red = report(
  'red',
  turns(redness, () => 0.0625 * 1),
);
if (!(calm && red)) process.exit(1);

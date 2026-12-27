// Computed soundtracks of the drawn films: no recordings, no samples, no third-party rights.
import { writeFileSync } from 'node:fs';
import { filmTime } from './voice-006.mjs';

const R = 48000;
const TAU = Math.PI * 2;

/** A track of `seconds` and the instruments that write into it. */
function studio(seconds) {
  const N = Math.round(R * seconds);
  const L = new Float64Array(N);
  let s = 7;
  const rnd = () => {
    s = (s * 16807) % 2147483647;
    return (s / 2147483647) * 2 - 1;
  };
  const bp = (f, q) => {
    let a = 0;
    let b = 0;
    const g = 2 * Math.sin((Math.PI * f) / R);
    return (x) => {
      a += g * b;
      b += g * (x - a - b / q);
      return b;
    };
  };
  const lp = (f) => {
    let y = 0;
    let z = 0;
    const k = 1 - Math.exp((-TAU * f) / R);
    return (x) => {
      y += k * (x - y);
      z += k * (y - z);
      return z;
    };
  };
  const add = (at, len, fn, g = 1) => {
    const o = Math.round(at * R);
    const n = Math.round(len * R);
    for (let i = 0; i < n && o + i < N; i++) L[o + i] += g * fn(i / R);
  };
  /** "Ha" bursts through three vowel resonances; a low cut sounds like behind a door. */
  const laugh = (at, len, f0, g, cut, rate = 5.2) => {
    const F = [bp(780, 7), bp(1250, 8), bp(2600, 8)];
    const low = [lp(cut), lp(cut)];
    let ph = 0;
    add(
      at,
      len,
      (t) => {
        const k = (t * rate) % 1;
        const e =
          Math.min(1, k * 14) * Math.exp(-k * 5) * Math.min(1, t * 8) * Math.min(1, (len - t) * 4);
        const fall = 1.25 - (0.4 * t) / len;
        ph += (f0 * fall * (1.12 - 0.25 * k) * (1 + 0.012 * Math.sin(t * 40))) / R;
        const src = (2 * (ph % 1) - 1) * 0.8 + rnd() * 0.35;
        return low[1](low[0](F[0](src) + 0.7 * F[1](src) + 0.35 * F[2](src))) * e;
      },
      g,
    );
  };
  const thump = (at, g, f = 62) =>
    add(
      at,
      0.35,
      (t) => Math.sin(TAU * (f * t + 1.6 * (1 - Math.exp(-t * 30)))) * Math.exp(-t * 14),
      g,
    );
  const click = (at, g) => {
    const q = bp(2400, 3);
    add(at, 0.05, (t) => q(rnd()) * Math.exp(-t * 110), g);
  };
  const door = (at, g) => {
    thump(at, g, 74);
    const q = lp(1400);
    add(at, 0.25, (t) => q(rnd()) * Math.exp(-t * 28), g * 1.3);
    add(at + 0.05, 0.06, (t) => Math.sin(TAU * 1900 * t) * Math.exp(-t * 90), g * 0.25);
  };
  const tone = (at, len, f, g, att = 0.01, dec = 2) =>
    add(
      at,
      len,
      (t) =>
        (Math.sin(TAU * f * t) +
          0.32 * Math.sin(TAU * f * 2 * t) * Math.exp(-t * 3) +
          0.1 * Math.sin(TAU * f * 3 * t) * Math.exp(-t * 6)) *
        Math.min(1, t / att) *
        Math.exp(-t * dec) *
        Math.min(1, (len - t) * 8),
      g,
    );
  const pad = (at, len, fs, g) => {
    fs.forEach((f, i) => {
      add(
        at,
        len,
        (t) =>
          (Math.sin(TAU * f * t + i) + Math.sin(TAU * f * 1.004 * t)) *
          0.5 *
          Math.min(1, t / 0.7, (len - t) / 0.5),
        g / fs.length,
      );
    });
  };
  const whoosh = (at, len, g, f = 500) => {
    const w = bp(f, 2);
    add(at, len, (t) => w(rnd()) * (t / len) ** 2, g);
  };
  const air = lp(260);
  add(0, seconds, () => air(rnd()), 0.05);
  return { L, rnd, bp, lp, add, laugh, thump, click, door, tone, pad, whoosh };
}

const heartbeat = (k, from, to, faster) => {
  for (let i = 0, x = from; x < to; i++, x += Math.max(0.5, 0.95 - faster * i)) {
    k.thump(x, 0.65);
    k.thump(x + 0.2, 0.42);
  }
};

/** The same instruments for a score written in seconds of the story, while a voice sets the clock of the film. */
const onClock = (k, clock) => {
  const at =
    (play) =>
    (from, ...rest) =>
      play(clock(from), ...rest);
  return {
    ...k,
    tone: at(k.tone),
    thump: at(k.thump),
    click: at(k.click),
    whoosh: at(k.whoosh),
    pad: (from, len, ...rest) => k.pad(clock(from), clock(from + len) - clock(from), ...rest),
  };
};

const SCORES = {
  /** What do they say when you leave the room? */
  '004': (k) => {
    k.door(0.02, 0.8);
    k.pad(0, 3.3, [55, 82.4], 0.16);
    k.laugh(1.45, 1.7, 170, 1.5, 620);
    k.laugh(1.6, 1.6, 245, 1.3, 620, 5.9);
    k.laugh(1.75, 1.5, 128, 1.4, 620, 4.6);
    k.whoosh(2.7, 0.5, 0.9);
    k.thump(3.2, 1.1, 48);
    k.pad(3.2, 7.3, [49, 51.9, 73.4, 103.8], 0.5);
    heartbeat(k, 3.4, 10.2, 0.045);
    for (let i = 0; i < 6; i++)
      k.laugh(
        3.4 + i * 1.12,
        1.35,
        [96, 150, 82, 200, 110, 230][i],
        0.5 + 0.05 * i,
        3000,
        4.4 + 0.3 * i,
      );
    for (const x of [4, 4.6, 5.2, 5.8, 6.3, 6.8]) k.thump(x, 0.5, 110);
    k.thump(12.3, 0.35, 160);
    let p = 0;
    const hinge = k.bp(900, 5);
    k.add(
      12.5,
      1.05,
      (t) => {
        p += (52 + 34 * Math.sin(t * 5) + 26 * t) / R;
        return hinge(p % 1 < 0.08 ? 1 : 0) * Math.min(1, t * 6, (1.05 - t) * 6);
      },
      0.65,
    );
    k.pad(13.55, 3.4, [130.8, 164.8, 196, 293.7], 0.3);
    [
      [13.75, 165],
      [13.9, 240],
      [14.1, 128],
      [14.35, 265],
    ].forEach(([x, f], i) => {
      k.laugh(x, 2.6 - i * 0.2, f, 0.55, 3800, 5 + 0.35 * i);
    });
    [17.4, 18.2, 19, 19.8].forEach((x, i) => {
      k.tone(x, 0.35, [392, 370, 330, 294][i], 0.22, 0.004, 9);
    });
    k.pad(16.9, 4.6, [110, 164.8, 220], 0.22);
    const song = [
      [21.5, 220],
      [22.1, 261.6],
      [22.7, 329.6],
      [23.3, 293.7],
      [24, 246.9],
      [24.6, 349.2],
      [25.2, 440],
      [25.8, 392],
      [26.4, 329.6],
      [27.1, 261.6],
      [27.8, 329.6],
      [28.4, 392],
      [29, 523.3],
      [29.7, 493.9],
      [30.3, 392],
    ];
    for (const [x, f] of song) k.tone(x, 2, f, 0.24, 0.006, 1.7);
    k.pad(21.4, 3.2, [110, 165, 220], 0.24);
    k.pad(24.5, 2.7, [87.3, 130.8, 220], 0.28);
    k.pad(27, 4.4, [65.4, 130.8, 196, 246.9], 0.32);
    k.door(31.4, 0.8);
  },

  /** Why does your brain show you THIS at 3 AM? */
  '005': (k) => {
    /** The rattle of a film projector. */
    const projector = (from, to, g) => {
      const hum = k.bp(1700, 2);
      k.add(
        from,
        to - from,
        (t) =>
          (hum(k.rnd()) * Math.exp(-((t * 18) % 1) * 7) + 0.12 * Math.sin(TAU * 98 * t)) *
          Math.min(1, t * 9, (to - from - t) * 9),
        g,
      );
    };
    const rewind = (at) => {
      let ph = 0;
      k.add(
        at,
        0.4,
        (t) => {
          ph += (500 + 2600 * t + 260 * Math.sin(t * 160)) / R;
          return Math.sin(TAU * ph) * Math.min(1, t * 30, (0.4 - t) * 20);
        },
        0.16,
      );
    };
    const kids = (at, len, g) => {
      [330, 390, 285].forEach((f, i) => {
        k.laugh(at + i * 0.09, len, f, g, 3400, 5.4 + i * 0.5);
      });
    };
    k.pad(0, 3.3, [55, 58.3], 0.22);
    k.thump(0.03, 0.7, 60);
    k.click(0.6, 2.4);
    k.thump(0.6, 0.6, 120);
    projector(0.65, 12.5, 0.34);
    kids(1.1, 1.7, 0.3);
    k.whoosh(2.7, 0.5, 0.9);
    k.thump(3.2, 1.1, 48);
    k.pad(3.2, 6.3, [49, 51.9, 77.8], 0.42);
    kids(3.9, 1.8, 0.5);
    rewind(5.7);
    kids(6.4, 1.1, 0.6);
    rewind(7.5);
    kids(7.95, 0.75, 0.7);
    k.thump(8.9, 1, 48);
    kids(9, 1.2, 0.5);
    heartbeat(k, 3.6, 9.4, 0.05);
    // the empty cinema: almost nothing
    projector(12.5, 17.2, 0.09);
    k.tone(13.7, 1.4, 196, 0.12, 0.01, 3);
    k.thump(14.5, 0.9, 52);
    k.tone(15.3, 1.8, 164.8, 0.14, 0.01, 2);
    const song = [
      [17.3, 261.6],
      [17.9, 329.6],
      [18.5, 392],
      [19.1, 329.6],
      [19.7, 440],
      [20.3, 392],
      [20.9, 329.6],
      [21.5, 349.2],
      [22, 440],
      [22.6, 523.3],
      [23.2, 440],
      [23.8, 392],
      [24.4, 493.9],
      [25, 587.3],
      [25.6, 493.9],
      [26.3, 392],
      [26.9, 329.6],
      [27.5, 261.6],
    ];
    for (const [x, f] of song) k.tone(x, 2, f, 0.24, 0.006, 1.8);
    k.pad(17.2, 4.4, [110, 164.8, 261.6], 0.26);
    k.pad(21.4, 2.6, [87.3, 130.8, 220], 0.3);
    k.pad(23.8, 2.5, [98, 146.8, 246.9], 0.3);
    k.pad(26, 2.5, [65.4, 130.8, 196], 0.3);
    k.click(28.6, 2.6);
    k.thump(28.6, 0.8, 120);
    projector(28.62, 29.75, 0.45);
    kids(28.75, 1, 0.5);
    k.pad(29, 1, [55, 58.3], 0.2);
  },

  /** They were typing. Then they stopped. */
  '006': (instruments) => {
    const k = onClock(instruments, filmTime);
    /** One of the three dots; the same little song every time, so that the ear waits for it. */
    const dots = (from, to, g) => {
      for (let i = 0, x = from; x < to; i++, x += 0.1745)
        if (i % 4 < 3) k.tone(x, 0.16, [523.3, 587.3, 659.3][i % 4], g, 0.004, 22);
    };
    const keys = (from, n, each, g) => {
      for (let i = 0; i < n; i++) {
        k.click(from + i * each, g * (1 + 0.25 * (i % 3)));
        k.tone(from + i * each, 0.05, 1500 + 130 * ((i * 7) % 5), g * 0.05, 0.002, 60);
      }
    };
    const erase = (from, n) => {
      for (let i = 0; i < n; i++) k.tone(from + i * 0.055, 0.07, 620 - i * 22, 0.13, 0.002, 34);
    };
    // The phone
    k.pad(0, 3.3, [55, 82.4], 0.26);
    dots(0.04, 1.2, 0.34);
    k.tone(1.25, 0.3, 311.1, 0.4, 0.002, 12);
    k.thump(1.27, 0.9, 58);
    k.thump(1.95, 0.7, 50);
    k.thump(2.2, 0.55, 50);
    k.whoosh(2.4, 0.78, 1.1);
    k.thump(3.2, 1.1, 46);
    // The knot: a tone for every loop of the line, higher and closer all the time
    dots(3.25, 3.75, 0.3);
    k.pad(3.3, 6.1, [49, 51.9, 73.4, 103.8], 0.42);
    heartbeat(k, 3.7, 9.2, 0.05);
    for (let i = 0, x = 3.8; x < 9.2; i++, x += Math.max(0.07, 0.24 - i * 0.0045))
      k.tone(
        x,
        0.3,
        220 * 2 ** ([0, 3, 6, 7, 10, 6, 13, 9][i % 8] / 12 + i / 60),
        0.1 + i * 0.0022,
        0.004,
        9,
      );
    for (const x of [4.5, 5.55, 6.58, 7.45, 8.45]) {
      k.thump(x, 0.75, 105);
      k.click(x + 0.04, 1.6);
      k.click(x + 0.13, 1.1);
    }
    k.whoosh(8.4, 0.95, 1);
    // The thread
    k.thump(9.35, 0.8, 52);
    k.pad(9.35, 3.6, [110, 164.8, 246.9], 0.32);
    for (let i = 0; i < 16; i++)
      k.tone(
        9.9 + i * 0.14,
        0.7,
        440 * 2 ** ([0, 3, 7, 10, 12, 15, 19, 22][i % 8] / 12),
        0.15,
        0.004,
        5,
      );
    k.whoosh(12, 0.75, 0.7, 700);
    // The other side
    k.thump(12.78, 0.6, 70);
    k.pad(12.8, 5.8, [98, 146.8, 233.1], 0.2);
    keys(13.05, 10, 0.085, 1.5);
    erase(14.05, 10);
    keys(14.75, 14, 0.05, 1.5);
    erase(15.5, 14);
    keys(16.35, 12, 0.05, 1.5);
    erase(16.95, 12);
    keys(17.5, 3, 0.1, 1.8);
    erase(17.95, 3);
    for (const [x, f] of [
      [14.15, 196],
      [15.6, 174.6],
      [17.05, 155.6],
      [18.05, 130.8],
    ]) {
      k.tone(x, 0.8, f, 0.34, 0.004, 5);
      k.thump(x, 0.5, 80);
    }
    // Everybody waits: many small dots, never an answer
    k.whoosh(18.5, 1.4, 0.7, 380);
    k.pad(18.7, 5, [87.3, 130.8, 207.7], 0.34);
    for (let i = 0; i < 26; i++)
      k.tone(
        19.6 + i * 0.15,
        0.2,
        [523.3, 587.3, 659.3, 392, 440, 493.9][(i * 5) % 6],
        0.13,
        0.004,
        15,
      );
    // One hello, then all of them
    k.tone(23.55, 2.4, 523.3, 0.42, 0.004, 1.6);
    k.thump(23.75, 0.8, 65);
    k.tone(23.85, 2.2, 784, 0.3, 0.004, 1.8);
    k.pad(23.6, 3.9, [65.4, 130.8, 196, 329.6], 0.5);
    for (let i = 0; i < 30; i++)
      k.tone(
        24.1 + i * 0.075,
        1,
        261.6 * 2 ** ([0, 4, 7, 11, 12, 16, 19, 23, 24][(i * 4) % 9] / 12),
        0.15,
        0.004,
        3.5,
      );
    k.whoosh(26.1, 1.1, 0.7, 600);
    // Your turn
    k.pad(27.1, 2, [55, 82.4, 130.8], 0.3);
    keys(27.35, 3, 0.2, 2.4);
    erase(28.45, 3);
    k.tone(28.6, 0.8, 155.6, 0.34, 0.004, 5);
    k.whoosh(28.75, 0.6, 1, 800);
    k.thump(29.38, 0.9, 74);
    k.pad(29.3, 0.7, [55, 82.4], 0.26);
    // Three dots again, in step with those at the start
    dots(30.04 - 4 * 0.1745, 29.99, 0.34);
  },
};

export function writeScore(id, seconds, file) {
  const k = studio(seconds);
  SCORES[id](k);
  const out = k.L.map((x) => Math.tanh(x * 2));
  const peak = out.reduce((m, x) => Math.max(m, Math.abs(x)), 0);
  if (!(peak > 0)) throw new Error(`score ${id} is silent or broken`);
  const pcm = Int16Array.from(out, (x) => (x / peak) * 0.88 * 32767);
  const head = Buffer.alloc(44);
  head.write('RIFF', 0);
  head.writeUInt32LE(36 + pcm.byteLength, 4);
  head.write('WAVEfmt ', 8);
  head.writeUInt32LE(16, 16);
  head.writeUInt16LE(1, 20);
  head.writeUInt16LE(1, 22);
  head.writeUInt32LE(R, 24);
  head.writeUInt32LE(R * 2, 28);
  head.writeUInt16LE(2, 32);
  head.writeUInt16LE(16, 34);
  head.write('data', 36);
  head.writeUInt32LE(pcm.byteLength, 40);
  writeFileSync(file, Buffer.concat([head, Buffer.from(pcm.buffer)]));
  return pcm;
}

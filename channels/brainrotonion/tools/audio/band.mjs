// The band: every instrument computed from numbers, no recordings, no samples. The films write their music for it.
import { execFileSync } from 'node:child_process';
import { rmSync, writeFileSync } from 'node:fs';

export const RATE = 48000;
export const TAU = Math.PI * 2;
export const hz = (note) => 440 * 2 ** ((note - 69) / 12);
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));

export function band(seconds) {
  const N = seconds * RATE;
  const L = new Float32Array(N);
  const R = new Float32Array(N);
  const HL = new Float32Array(N);
  const HR = new Float32Array(N);
  let seed = 11;
  const noise = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed / 2147483647) * 2 - 1;
  };
  /** Adds a sound; what rings over the end is heard at the start. */
  const add = (at, length, sound, gain, pan = 0, inHall = false) => {
    const [left, right] = inHall ? [HL, HR] : [L, R];
    const from = Math.round(at * RATE);
    const n = Math.round(length * RATE);
    const l = gain * Math.sqrt((1 - pan) / 2) * Math.SQRT2;
    const r = gain * Math.sqrt((1 + pan) / 2) * Math.SQRT2;
    for (let i = 0; i < n; i++) {
      const t = i / RATE;
      const v = sound(t) * Math.min(1, t * 400, (length - t) * 200);
      const k = (((from + i) % N) + N) % N;
      left[k] += v * l;
      right[k] += v * r;
    }
  };
  const lowpass = () => {
    let low = 0;
    let band = 0;
    return (x, cut, q) => {
      const f = 2 * Math.sin(Math.PI * Math.min(0.15, cut / RATE));
      low += f * band;
      band += f * (x - low - band / q);
      return low;
    };
  };
  const saw = (phase) => 2 * (phase - Math.floor(phase + 0.5));

  // --- instruments
  // --- the orchestra. It plays into its own hall, so it stays soft and wide while the techno is dry and hard.
  /** A plucked string: a short burst that runs round in a loop and gets duller with every round (Karplus and Strong). */
  const string = (at, note, gain, pan, ring) => {
    const f = hz(note);
    const loop = RATE / f - 0.5;
    const size = Math.ceil(loop) + 2;
    const line = new Float32Array(size);
    // Plucked with a soft finger: a dull burst, without the harmonics that have a node under the finger.
    let soft = 0;
    let softer = 0;
    const burst = Array.from({ length: Math.floor(loop) }, () => {
      soft += 0.22 * (noise() - soft);
      softer += 0.35 * (soft - softer);
      return softer;
    });
    const mean = burst.reduce((a, b) => a + b, 0) / burst.length;
    const finger = Math.round(burst.length * 0.21);
    const shape = burst.map(
      (v, i) => v - mean - 0.9 * (burst[(i - finger + burst.length) % burst.length] - mean),
    );
    const power = Math.sqrt(shape.reduce((a, b) => a + b * b, 0) / shape.length);
    const keep = 10 ** (-3 / (f * ring));
    const whole = Math.floor(loop);
    const part = loop - whole;
    let n = 0;
    let last = 0;
    const read = (back) => line[(n - back + size * 2) % size];
    add(
      at,
      Math.min(1.6, ring),
      () => {
        let x = 0;
        if (n < shape.length) x = shape[n] / power;
        else {
          const y = read(whole) * (1 - part) + read(whole + 1) * part;
          x = keep * 0.5 * (y + last);
          last = y;
        }
        line[n % size] = x;
        n++;
        return x;
      },
      gain,
      pan,
      true,
    );
  };
  /** A section never plucks at exactly the same time or pitch. */
  const pluck = (at, note, gain, pan = 0, ring = 1.3) => {
    for (const [late, off, side] of [
      [0, 0, 0],
      [0.007, 0.045, -0.18],
      [0.012, -0.05, 0.18],
    ])
      string(at + late, note + off, gain * 0.42, clamp(pan + side, -1, 1), ring);
  };
  /** Wind instrument from its overtones; the formants (loud regions) make the colour. */
  const wind = (at, length, note, gain, pan, formants, attack) => {
    const f = hz(note);
    const parts = [];
    for (let k = 1; k * f < 4200 && k <= 24; k++) {
      let level = 0;
      for (const [middle, wide, loud] of formants)
        level += loud * Math.exp(-(((k * f - middle) / wide) ** 2));
      parts.push([k, level + 0.12 / k, k * 2.4]);
    }
    const sum = Math.sqrt(parts.reduce((a, p) => a + p[1] ** 2, 0));
    add(
      at,
      length,
      (t) => {
        const swell = Math.min(1, t / attack) ** 1.5 * Math.min(1, (length - t) / 0.07);
        const sway = 0.004 * Math.min(1, t * 3) * Math.sin(TAU * 5.1 * t);
        let v = 0;
        for (const [k, level, start] of parts)
          v +=
            level * swell ** (1 + k * 0.08) * Math.sin(TAU * f * k * (t + sway / TAU / 5) + start);
        return v / sum;
      },
      gain,
      pan,
      true,
    );
  };
  const bassoon = (at, length, note, gain, pan) =>
    wind(
      at,
      length,
      note,
      gain,
      pan,
      [
        [480, 190, 1],
        [1150, 260, 0.28],
      ],
      0.035,
    );
  const flute = (at, length, note, gain, pan) =>
    wind(at, length, note, gain, pan, [[700, 420, 1]], 0.05);
  const horn = (at, length, note, gain, pan) =>
    wind(at, length, note, gain, pan, [[360, 260, 1]], 0.25);
  /** Bowed section: six players, each with an own vibrato, behind a warm filter. */
  const bowed = (at, length, note, gain, pan, bright) => {
    for (let k = 0; k < 6; k++) {
      const f = hz(note + (k - 2.5) * 0.028);
      const a = lowpass();
      const b = lowpass();
      const rate = 5 + k * 0.17;
      const depth = (0.0035 * f) / rate;
      add(
        at + k * 0.004,
        length,
        (t) => {
          const phase = f * t + k * 0.37 + (depth * Math.sin(TAU * rate * t + k)) / TAU;
          const cut = Math.min(5200, f * 2 + 500 + 1900 * bright);
          return (
            b(a(saw(phase), cut, 0.7), cut, 0.7) *
            Math.min(1, t / 0.045) *
            Math.min(1, (length - t) / 0.06)
          );
        },
        gain * 0.3,
        clamp(pan + (k - 2.5) * 0.14, -1, 1),
        true,
      );
    }
  };
  const timpani = (at, note, gain) => {
    const f = hz(note);
    const skin = lowpass();
    add(
      at,
      1.4,
      (t) =>
        (Math.sin(TAU * f * t) * Math.exp(-t * 3.2) +
          0.5 * Math.sin(TAU * f * 1.5 * t) * Math.exp(-t * 4.5) +
          0.28 * Math.sin(TAU * f * 1.98 * t) * Math.exp(-t * 6)) *
          Math.min(1, t * 250) +
        skin(noise(), 380, 0.7) * Math.exp(-t * 45),
      gain,
      0.1,
      true,
    );
  };
  /** Concert hall: eight delays that feed each other. It runs twice, so the end rings into the start. */
  const hall = (loudness) => {
    const long = [1433, 1601, 1867, 2053, 2251, 2399, 2647, 2939].map((n) => Math.round(n * 1.25));
    const lines = long.map((n) => new Float32Array(n));
    const dull = new Float32Array(8);
    const keep = long.map((n) => 10 ** ((-3 * n) / (RATE * 1.7)));
    const wet = 0.3;
    const early = Math.round(0.019 * RATE);
    for (let i = 0; i < N * 2; i++) {
      const k = i % N;
      const j = (k - early + N) % N;
      const out = lines.map((line, n) => {
        dull[n] += 0.42 * (line[i % long[n]] - dull[n]);
        return dull[n] * keep[n];
      });
      const sum = out.reduce((a, b) => a + b, 0) / 4;
      for (let n = 0; n < 8; n++)
        lines[n][i % long[n]] = (n % 2 ? HR[j] : HL[j]) * 0.5 + out[n] - sum;
      if (i < N) continue;
      // Soft at the start: the distortion of the techno must not touch the orchestra.
      const loud = loudness(k / RATE);
      L[k] += loud * (HL[k] + wet * (out[0] + out[2] - out[4] + out[6]));
      R[k] += loud * (HR[k] + wet * (out[1] + out[3] - out[5] + out[7]));
    }
  };
  const strings = (at, length, note, gain, sour, pan) => {
    const filter = lowpass();
    const f = hz(note);
    add(
      at,
      length,
      (t) => {
        const wave =
          saw(f * t * (1 + sour * 0.01) + 0.004 * Math.sin(TAU * 5.5 * t)) +
          saw(f * 1.005 * t) +
          saw(f * t * (0.995 - sour * 0.012));
        return (
          filter(wave / 3, 900 + 2600 * sour, 1) *
          Math.min(1, t * 14) *
          Math.min(1, (length - t) * 14)
        );
      },
      gain,
      pan,
    );
  };
  const kick = (at, gain, dirt) => {
    add(
      at,
      0.34,
      (t) => {
        const phase = 47 * t + (180 / 32) * (1 - Math.exp(-t * 32));
        return (
          Math.tanh((1 + dirt * 7) * Math.sin(TAU * phase) * Math.exp(-t * 6.5)) *
          Math.min(1, (0.34 - t) * 14)
        );
      },
      gain,
    );
  };
  /** Hardcore kick: a long, broken tail that is a bass line by itself. */
  const gabber = (at, length, gain, dirt, note = 31) => {
    const filter = lowpass();
    const f = hz(note);
    add(
      at,
      length,
      (t) => {
        const phase = f * t + (330 / 38) * (1 - Math.exp(-t * 38));
        const x = Math.tanh((3 + dirt * 14) * Math.sin(TAU * phase) * Math.exp(-t * 2.6));
        const grit = Math.tanh(4 * (x + 0.35 * dirt * Math.sin(TAU * phase * 3.01)));
        return (
          filter(grit, 1500 + 5200 * dirt * Math.exp(-t * 9), 0.9) * Math.min(1, (length - t) * 30)
        );
      },
      gain,
    );
  };
  /** Rave stab of seven detuned saws that dives into the note. */
  const hoover = (at, length, note, gain, pan) => {
    const phases = [0, 0, 0, 0, 0, 0, 0];
    add(
      at,
      length,
      (t) => {
        const f = hz(note) * 2 ** ((-7 * Math.exp(-t * 22) + 0.3 * Math.sin(TAU * 7 * t)) / 12);
        let v = 0;
        for (let k = 0; k < 7; k++) {
          phases[k] += (f * (1 + (k - 3) * 0.009) * (k % 3 === 2 ? 0.5 : 1)) / RATE;
          v += saw(phases[k] + k * 0.37);
        }
        return Math.tanh(v * 0.9) * Math.min(1, (length - t) * 30);
      },
      gain,
      pan,
    );
  };
  /** Screech: square wave through a filter that whistles. */
  const screech = (at, length, note, slide, gain, pan) => {
    const filter = lowpass();
    let phase = 0;
    add(
      at,
      length,
      (t) => {
        const k = t / length;
        phase += (hz(note + slide * k) * (1 + 0.04 * Math.sin(TAU * 11 * t))) / RATE;
        const x = phase % 1 < 0.5 ? 1 : -1;
        return Math.tanh(filter(x, 700 + 4200 * Math.abs(Math.sin(TAU * 2.8 * t)), 9) * 1.6);
      },
      gain,
      pan,
    );
  };
  const hat = (at, gain, length, pan) => {
    let last = 0;
    add(
      at,
      length,
      (t) => {
        const x = noise();
        const v = x - last;
        last = x;
        return v * Math.exp((-t * 5) / length);
      },
      gain,
      pan,
    );
  };
  const clap = (at, gain) => {
    const filter = lowpass();
    add(
      at,
      0.22,
      (t) => {
        const x = noise();
        const burst = t < 0.03 ? Math.exp(-((t * 100) % 1) * 4) : Math.exp(-(t - 0.03) * 18);
        return (x - filter(x, 1100, 0.8)) * burst;
      },
      gain,
    );
  };
  const acid = (at, length, note, gain, open, dirt, pan) => {
    const filter = lowpass();
    const f = hz(note);
    add(
      at,
      length,
      (t) => {
        const x = saw(f * t) + 0.6 * saw(f * 1.008 * t) + 0.4 * saw(f * 0.5 * t);
        return (
          Math.tanh(
            filter(x * 0.5, 250 + open * (900 + 4200 * Math.exp(-t * 11)), 5) * (1 + dirt * 3),
          ) * Math.min(1, (length - t) * 40)
        );
      },
      gain,
      pan,
    );
  };
  /** Hoarse voice that slides; the choir of the onions. */
  const howl = (at, length, note, slide, gain, pan) => {
    const filter = lowpass();
    let phase = 0;
    add(
      at,
      length,
      (t) => {
        phase +=
          (hz(note) * 2 ** ((slide * t) / length / 12) * (1 + 0.02 * Math.sin(TAU * 6 * t))) / RATE;
        return (
          filter(saw(phase) + 0.2 * noise(), 700 + 500 * Math.sin(TAU * 1.7 * t), 4) *
          Math.sin((Math.PI * t) / length) ** 0.6
        );
      },
      gain,
      pan,
    );
  };
  return {
    N,
    L,
    R,
    noise,
    add,
    lowpass,
    saw,
    string,
    pluck,
    wind,
    bassoon,
    flute,
    horn,
    bowed,
    timpani,
    hall,
    strings,
    kick,
    gabber,
    hoover,
    screech,
    hat,
    clap,
    acid,
    howl,
  };
}

/** drive rounds off the peaks. With high peaks the mix would turn the quiet start up and the techno down, and the joke is gone. */
export function record(file, { L, R }, drive = 2.5) {
  let top = 0;
  for (let i = 0; i < L.length; i++) top = Math.max(top, Math.abs(L[i]), Math.abs(R[i]));
  if (!(top > 0.05 && top < 50)) throw new Error(`score is silent or broken: ${top}`);
  const pcm = new Int16Array(L.length * 2);
  for (let i = 0; i < L.length; i++) {
    pcm[i * 2] = Math.tanh((L[i] / top) * drive) * 0.9 * 32767;
    pcm[i * 2 + 1] = Math.tanh((R[i] / top) * drive) * 0.9 * 32767;
  }
  const raw = `${file}.pcm`;
  writeFileSync(raw, Buffer.from(pcm.buffer));
  execFileSync('ffmpeg', [
    '-loglevel',
    'error',
    '-y',
    '-f',
    's16le',
    '-ar',
    String(RATE),
    '-ac',
    '2',
    '-i',
    raw,
    '-b:a',
    '256k',
    file,
  ]);
  rmSync(raw);
}

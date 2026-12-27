// The rave rig: a small mixing desk for hard techno. Every group of sounds has its own track, everything but the kick
// ducks under the kick, and only single sounds are distorted, never the whole mix. That keeps it loud and still clear.
import { clamp, hz, RATE, TAU } from './band.mjs';

/** Filter that stays clean up to the highest tones: returns [low, band, high]. */
export function filter() {
  let a = 0;
  let b = 0;
  return (x, cut, q = 0.8) => {
    const g = Math.tan(Math.PI * clamp(cut / RATE, 0.0002, 0.45));
    const k = 1 / q;
    const h = (x - a * (g + k) - b) / (1 + g * (g + k));
    const mid = g * h + a;
    const low = g * mid + b;
    a = g * h + mid;
    b = g * mid + low;
    return [low, mid, h];
  };
}

/** Sawtooth without the harsh false tones a computer adds to it. */
export function saw(start = 0) {
  let phase = start % 1;
  return (f) => {
    const d = f / RATE;
    phase += d;
    if (phase >= 1) phase -= 1;
    let v = 2 * phase - 1;
    if (phase < d) {
      const x = phase / d;
      v -= x + x - x * x - 1;
    } else if (phase > 1 - d) {
      const x = (phase - 1) / d;
      v -= x * x + x + x + 1;
    }
    return v;
  };
}

export function rave(seconds) {
  const N = seconds * RATE;
  const track = () => ({ L: new Float32Array(N), R: new Float32Array(N) });
  const desk = {
    kick: track(),
    bass: track(),
    synth: track(),
    drums: track(),
    effects: track(),
    room: track(),
  };
  const kicks = [];
  let seed = 77;
  const noise = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed / 2147483647) * 2 - 1;
  };
  /** Puts a sound on a track; sound(t) gives one number or [left, right]. `room` is the share that goes to the reverb. */
  const put = (name, at, length, sound, gain, { pan = 0, room = 0 } = {}) => {
    const { L, R } = desk[name];
    const from = Math.round(at * RATE);
    const n = Math.round(length * RATE);
    const l = gain * Math.cos(((pan + 1) * Math.PI) / 4) * Math.SQRT2;
    const r = gain * Math.sin(((pan + 1) * Math.PI) / 4) * Math.SQRT2;
    for (let i = 0; i < n && from + i < N; i++) {
      const t = i / RATE;
      const edge = Math.min(1, t * 1500, (length - t) * 300);
      const v = sound(t);
      const x = (v.length ? v[0] : v) * l * edge;
      const y = (v.length ? v[1] : v) * r * edge;
      const k = from + i;
      if (k < 0) continue;
      L[k] += x;
      R[k] += y;
      if (room) {
        desk.room.L[k] += x * room;
        desk.room.R[k] += y * room;
      }
    }
  };

  // --- kick: worked out eight times finer than it is played, so the distortion stays warm
  const made = new Map();
  const kickOf = (note, length, dirt) => {
    const key = [note, length.toFixed(3), dirt].join();
    if (made.has(key)) return made.get(key);
    const FINE = 8;
    const n = Math.round(length * RATE);
    const out = new Float32Array(n);
    const f = hz(note);
    let phase = 0;
    let slow = 0;
    let slower = 0;
    let base = 0;
    for (let i = 0; i < n * FINE; i++) {
      const t = i / RATE / FINE;
      phase += (f + 95 * Math.exp(-t * 26) + 520 * Math.exp(-t * 95)) / RATE / FINE;
      const body = Math.sin(TAU * phase) * Math.min(1, Math.exp(-(t - 0.1) * 9));
      const torn = Math.tanh((1.6 + dirt * 7) * body + 0.18 * dirt);
      const top = Math.tanh(torn * 1.8 + 0.5 * dirt * Math.sin(TAU * phase * 2 + 0.6) * body);
      const x = 0.42 * body + 0.58 * top;
      // Two gentle low-passes take the fizz away before the samples are thinned out.
      const cut = 1 - Math.exp((-TAU * (2600 + 7500 * Math.exp(-t * 60))) / RATE / FINE);
      slow += cut * (x - slow);
      slower += cut * (slow - slower);
      base += ((TAU * 24) / RATE / FINE) * (slower - base);
      if (i % FINE === FINE - 1)
        out[(i / FINE) | 0] =
          (slower - base) * Math.min(1, (length - t) * 55) + 0.35 * noise() * Math.exp(-t * 520);
    }
    made.set(key, out);
    return out;
  };
  const kick = (at, length, note, gain = 1, dirt = 0.6) => {
    const sample = kickOf(note, length, dirt);
    kicks.push([at, length, gain]);
    put('kick', at, length, (t) => sample[Math.min(sample.length - 1, Math.round(t * RATE))], gain);
  };
  /** Kick heard through a wall. */
  const thump = (at, length, note, gain, cut) => {
    const sample = kickOf(note, length, 0.2);
    const wall = filter();
    put(
      'kick',
      at,
      length,
      (t) => wall(sample[Math.min(sample.length - 1, Math.round(t * RATE))], cut, 0.7)[0],
      gain,
      { room: 0.12 },
    );
  };

  /** Short round bass note that answers the kick. */
  const bass = (at, length, note, gain, open = 0.5) => {
    const one = saw(0.1);
    const two = saw(0.6);
    const low = filter();
    const f = hz(note);
    put(
      'bass',
      at,
      length,
      (t) => {
        const x = 0.6 * one(f) + 0.4 * two(f * 2.005);
        const y = low(x, 140 + open * 1900 * Math.exp(-t * 16), 1.6)[0];
        return (
          Math.tanh(1.7 * y + 0.9 * Math.sin(TAU * f * t)) * 0.8 * Math.min(1, (length - t) * 60)
        );
      },
      gain,
    );
  };

  /** Seven saws side by side, wide as a hall. */
  const wall = (at, length, notes, gain, { cut = 5000, to = cut, decay = 0, room = 0.25 } = {}) => {
    const voices = notes.flatMap((note, n) =>
      [-3, -2, -1, 0, 1, 2, 3].map((k) => ({
        f: hz(note + k * 0.055),
        osc: saw(0.137 * (k + 3) + 0.31 * n),
        l: Math.cos(((k / 3.4 + 1) * Math.PI) / 4),
        r: Math.sin(((k / 3.4 + 1) * Math.PI) / 4),
      })),
    );
    const [a, b, c, d] = [filter(), filter(), filter(), filter()];
    const size = 0.42 / Math.sqrt(notes.length);
    put(
      'synth',
      at,
      length,
      (t) => {
        let l = 0;
        let r = 0;
        for (const v of voices) {
          const x = v.osc(v.f);
          l += x * v.l;
          r += x * v.r;
        }
        const bright = cut * (to / cut) ** (t / length) * (0.45 + 0.55 * Math.exp(-t * 9));
        const loud = size * Math.exp(-t * decay) * Math.min(1, t * 250, (length - t) * 70);
        return [
          c(a(l, bright, 0.9)[0], 190, 0.7)[2] * loud,
          d(b(r, bright, 0.9)[0], 190, 0.7)[2] * loud,
        ];
      },
      gain,
      { room },
    );
  };

  /** The voice that sings the tune: saws and a hollow square, a little slide into each note. */
  const lead = (at, length, note, gain, { bright = 1, slide = 0, room = 0.3 } = {}) => {
    const voices = [-0.09, -0.035, 0.035, 0.09].map((d, i) => [d, saw(i * 0.27)]);
    const [up, down] = [saw(0), saw(0.5)];
    const [a, b, c] = [filter(), filter(), filter()];
    put(
      'synth',
      at,
      length,
      (t) => {
        const n =
          note + slide * Math.exp(-t * 45) + 0.12 * Math.min(1, t * 6) * Math.sin(TAU * 6.2 * t);
        let l = 0;
        let r = 0;
        for (const [i, [d, osc]] of voices.entries()) {
          const x = osc(hz(n + d));
          if (i % 2) l += x;
          else r += x;
        }
        const square = 0.55 * (up(hz(n)) - down(hz(n)));
        const cut = 1500 + 6500 * bright * (0.4 + 0.6 * Math.exp(-t * 7));
        const warm = (x, f, hi) => Math.tanh(1.5 * hi(f(x + square, cut, 1.1)[0] * 0.4, 260)[2]);
        const loud = Math.min(1, t * 300, (length - t) * 90) * (0.7 + 0.3 * Math.exp(-t * 12));
        const left = warm(l, a, c);
        const right = b(r + square, cut, 1.1)[0] * 0.5;
        return [left * loud, Math.tanh(right) * loud];
      },
      gain,
      { room },
    );
  };

  /** Old rave stab: a minor chord hit once on a dusty sampler. */
  const stab = (at, note, gain, { length = 0.17, cut = 3600, pan = 0 } = {}) => {
    const tones = [0, 7, 12, 15, 19].flatMap((s, i) => [
      [hz(note + s - 0.05), saw(i * 0.19)],
      [hz(note + s + 0.05), saw(i * 0.19 + 0.4)],
    ]);
    const [a, b] = [filter(), filter()];
    put(
      'synth',
      at,
      length,
      (t) => {
        let v = 0;
        for (const [f, osc] of tones) v += osc(f);
        const x = a(v * 0.16, cut * (0.35 + 0.65 * Math.exp(-t * 14)), 1.8)[0];
        return b(Math.tanh(x * 2), 240)[2] * Math.exp(-t * 7);
      },
      gain,
      { room: 0.45, pan },
    );
  };

  /** Acid line: one voice that runs through all its notes; [beat time, length, note, accent, slide]. */
  const acid = (steps, gain, open) => {
    const osc = saw(0);
    const [a, b] = [filter(), filter()];
    let pitch = steps[0][2];
    for (const [at, length, note, accent, slide] of steps)
      put(
        'synth',
        at,
        length,
        (t) => {
          pitch += (note - pitch) * (slide ? 0.0009 : 0.02);
          const o = typeof open === 'function' ? open(at) : open;
          const cut = 220 + o * (500 + (2600 + 2600 * accent) * Math.exp(-t * (accent ? 13 : 20)));
          const x = a(osc(hz(pitch)), cut, 5.5 + 2.5 * accent)[0];
          return (
            b(Math.tanh(x * 1.5), 150)[2] * (0.65 + 0.35 * accent) * Math.min(1, (length - t) * 90)
          );
        },
        gain,
        { room: 0.16, pan: 0.12 },
      );
  };

  // --- drums
  const clap = (at, gain) => {
    const [a, b] = [filter(), filter()];
    put(
      'drums',
      at,
      0.2,
      (t) => {
        const burst =
          t < 0.027 ? Math.exp(-((t * 111) % 1) * 3.5) : 1.1 * Math.exp(-(t - 0.027) * 24);
        return [a(noise(), 1500, 1.1)[1] * burst * 1.4, b(noise(), 1700, 1.1)[1] * burst * 1.4];
      },
      gain,
      { room: 0.35 },
    );
  };
  const snare = (at, gain, pitch = 0) => {
    const a = filter();
    put(
      'drums',
      at,
      0.13,
      (t) =>
        0.55 *
          Math.sin(TAU * (190 * 2 ** (pitch / 12) * t + 1.6 * (1 - Math.exp(-t * 60)))) *
          Math.exp(-t * 32) +
        a(noise(), 1900 * 2 ** (pitch / 24), 0.7)[2] * 0.5 * Math.exp(-t * 26),
      gain,
      { room: 0.2 },
    );
  };
  const METAL = [205.3, 304.4, 369.6, 522.7, 800, 1131];
  const hat = (at, length, gain, pan = 0.15) => {
    const [a, b] = [filter(), filter()];
    put(
      'drums',
      at,
      length,
      (t) => {
        let m = 0;
        for (const f of METAL) m += (f * 2.1 * t) % 1 < 0.5 ? 1 : -1;
        const x = b(a(0.55 * noise() + 0.09 * m, 7200, 0.8)[2], 14000, 0.7)[0];
        return x * Math.exp((-t * 4.2) / length);
      },
      gain,
      { pan },
    );
  };
  const crash = (at, gain, length = 1.8) => {
    const [a, b] = [filter(), filter()];
    put(
      'effects',
      at,
      length,
      (t) => {
        const e = Math.exp((-t * 4) / length);
        return [a(noise(), 4200, 0.6)[2] * e, b(noise(), 4400, 0.6)[2] * e];
      },
      gain,
      { room: 0.3 },
    );
  };
  /** Deep hit that shakes the floor. */
  const boom = (at, gain, length = 1.1) => {
    let phase = 0;
    put(
      'effects',
      at,
      length,
      (t) => {
        phase += (34 + 90 * Math.exp(-t * 9)) / RATE;
        return Math.tanh(1.8 * Math.sin(TAU * phase)) * Math.exp((-t * 3.6) / length);
      },
      gain,
      { room: 0.1 },
    );
  };
  /** Wind that climbs. */
  const riser = (at, length, gain) => {
    const [a, b] = [filter(), filter()];
    const tone = saw(0);
    const c = filter();
    put(
      'effects',
      at,
      length,
      (t) => {
        const k = t / length;
        const f = 300 * 26 ** k;
        const s = c(tone(hz(53 + 24 * k)), 400 + 5000 * k * k, 1.5)[0] * 0.4;
        return [
          (a(noise(), f, 1.7)[1] + s) * k ** 1.7,
          (b(noise(), f * 1.06, 1.7)[1] + s) * k ** 1.7,
        ];
      },
      gain,
      { room: 0.25 },
    );
  };
  /** Everything falls down, like a record player that loses its power. */
  const fall = (at, length, note, gain) => {
    const [one, two] = [saw(0), saw(0.3)];
    const a = filter();
    put(
      'effects',
      at,
      length,
      (t) => {
        const f = hz(note - 40 * (t / length) ** 1.5);
        return Math.tanh(
          1.6 * a(one(f) + two(f * 1.012), 3800 * (1 - (0.85 * t) / length), 1.4)[0],
        );
      },
      gain,
      { room: 0.2 },
    );
  };

  /** Mixes the desk: ducks, adds echo and room, and gives left and right. */
  const mix = ({ beat = 0.316 } = {}) => {
    const { synth, room } = desk;
    // How far the kick pushes the others down.
    const duck = new Float32Array(N);
    for (const [at, length, gain] of kicks) {
      const from = Math.round(at * RATE);
      const n = Math.round(Math.min(length * 1.25, 0.3) * RATE);
      for (let i = 0; i < n && from + i < N; i++) {
        const k = i / n;
        const v =
          Math.min(1, gain) * (k < 0.35 ? 1 : 0.5 + 0.5 * Math.cos(((k - 0.35) / 0.65) * Math.PI));
        if (from + i >= 0) duck[from + i] = Math.max(duck[from + i], v);
      }
    }
    // Echo of the synthesizers, three quarters of a beat, from side to side.
    const back = Math.round(beat * 0.75 * RATE);
    const echo = track();
    for (let i = back; i < N; i++) {
      echo.L[i] = 0.34 * (synth.R[i - back] + echo.R[i - back]);
      echo.R[i] = 0.34 * (synth.L[i - back] + echo.L[i - back]);
    }
    // Room: eight delays that feed each other.
    const long = [1187, 1361, 1523, 1777, 1949, 2179, 2371, 2609];
    const lines = long.map((n) => new Float32Array(n));
    const dull = new Float32Array(8);
    const [hl, hr] = [filter(), filter()];
    const L = new Float32Array(N);
    const R = new Float32Array(N);
    const sway = 1 / RATE / 0.004;
    let d = 0;
    for (let i = 0; i < N; i++) {
      d += (duck[i] - d) * Math.min(1, sway);
      const out = lines.map((line, n) => {
        dull[n] += 0.5 * (line[i % long[n]] - dull[n]);
        return dull[n] * 10 ** ((-3 * long[n]) / (RATE * 1.25));
      });
      const sum = out.reduce((a, b) => a + b, 0) / 4;
      const [x, y] = [hl(room.L[i], 320, 0.7)[2], hr(room.R[i], 320, 0.7)[2]];
      for (let n = 0; n < 8; n++) lines[n][i % long[n]] = (n % 2 ? y : x) + out[n] - sum;
      const soft = 1 - 0.78 * d;
      const deep = 1 - 0.92 * d;
      const one = (side, r) =>
        0.82 * desk.kick[side][i] +
        desk.bass[side][i] * deep +
        2.1 * (synth[side][i] + echo[side][i] * 0.55) * soft +
        2.3 * desk.drums[side][i] * (1 - 0.25 * d) +
        desk.effects[side][i] * (1 - 0.5 * d) +
        r * 0.8 * soft;
      L[i] = one('L', out[0] + out[2] - out[4] + out[6]);
      R[i] = one('R', out[1] + out[3] - out[5] + out[7]);
    }
    return { L, R };
  };
  return {
    kick,
    thump,
    bass,
    wall,
    lead,
    stab,
    acid,
    clap,
    snare,
    hat,
    crash,
    boom,
    riser,
    fall,
    mix,
    desk,
  };
}

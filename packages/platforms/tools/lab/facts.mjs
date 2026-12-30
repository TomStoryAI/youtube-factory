/**
 * What a finished film is like, measured and not guessed: how soon it sounds, how loud, how high, how much moves.
 * Every number comes from ffmpeg and plain arithmetic, so the same film always gets the same numbers.
 */
import { spawn } from 'node:child_process';

const RATE = 22050;
const HOP = 441; // 20 ms
const SIZE = 1024;
const W = 90;
const H = 160;
const FPS = 10;

function bytes(args) {
  return new Promise((done, fail) => {
    const child = spawn('ffmpeg', ['-v', 'error', '-nostdin', ...args, '-'], { windowsHide: true });
    const chunks = [];
    let err = '';
    child.stdout.on('data', (chunk) => chunks.push(chunk));
    child.stderr.on('data', (chunk) => {
      err += chunk;
    });
    child.on('error', fail);
    child.on('close', (code) =>
      code === 0 ? done(Buffer.concat(chunks)) : fail(new Error(err.slice(0, 200))),
    );
  });
}

/** Power spectrum of SIZE samples (Hann window). */
export function spectrum(x, from) {
  const re = new Float64Array(SIZE);
  const im = new Float64Array(SIZE);
  for (let i = 0, j = 0; i < SIZE; i++) {
    re[j] = (x[from + i] ?? 0) * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (SIZE - 1)));
    let bit = SIZE >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
  }
  for (let len = 2; len <= SIZE; len <<= 1) {
    const step = (-2 * Math.PI) / len;
    for (let i = 0; i < SIZE; i += len)
      for (let k = 0; k < len / 2; k++) {
        const c = Math.cos(step * k);
        const s = Math.sin(step * k);
        const a = i + k;
        const b = a + len / 2;
        const r = re[b] * c - im[b] * s;
        const m = re[b] * s + im[b] * c;
        re[b] = re[a] - r;
        im[b] = im[a] - m;
        re[a] += r;
        im[a] += m;
      }
  }
  return Float64Array.from({ length: SIZE / 2 }, (_, i) => re[i] ** 2 + im[i] ** 2);
}

const mean = (a) => (a.length ? a.reduce((s, v) => s + v, 0) / a.length : 0);
const db = (power) => 10 * Math.log10(power + 1e-10);
const at = (sorted, p) => sorted[Math.min(sorted.length - 1, Math.floor(p * sorted.length))];
const round = (v, digits = 2) => Number(v.toFixed(digits));

export function soundFacts(x) {
  const seconds = x.length / RATE;
  const loud = [];
  const flux = [];
  const height = [];
  const noise = [];
  let low = 0;
  let high = 0;
  let all = 0;
  let before = null;
  for (let from = 0; from + SIZE <= x.length; from += HOP) {
    let power = 0;
    for (let i = 0; i < HOP; i++) power += x[from + i] ** 2;
    loud.push(db(power / HOP));
    const s = spectrum(x, from);
    let sum = 0;
    let weighted = 0;
    let logs = 0;
    let rise = 0;
    for (let k = 1; k < s.length; k++) {
      const hz = (k * RATE) / SIZE;
      sum += s[k];
      weighted += s[k] * hz;
      logs += Math.log(s[k] + 1e-12);
      if (hz < 150) low += s[k];
      if (hz > 4000) high += s[k];
      if (before) rise += Math.max(0, Math.sqrt(s[k]) - Math.sqrt(before[k]));
    }
    all += sum;
    if (loud.at(-1) > -50 && sum > 0) {
      height.push(weighted / sum);
      noise.push(Math.exp(logs / (s.length - 1)) / (sum / (s.length - 1)));
    }
    flux.push(rise);
    before = s;
  }
  // A beat is a jump of the spectrum clearly above its surroundings (0.5 s), at least 80 ms after the last one.
  const beats = [];
  const floor = mean(flux) * 0.5;
  for (let i = 1; i < flux.length - 1; i++) {
    const around = mean(flux.slice(Math.max(0, i - 12), i + 13));
    const peak = flux[i] >= flux[i - 1] && flux[i] > flux[i + 1];
    if (peak && flux[i] > around * 1.5 + floor && i - (beats.at(-1) ?? -9) >= 4) beats.push(i);
  }
  const gaps = beats.slice(1).map((b, i) => b - beats[i]);
  const spread = Math.sqrt(mean(gaps.map((g) => (g - mean(gaps)) ** 2)));
  const sorted = [...loud].sort((a, b) => a - b);
  const part = (from, to) =>
    db(mean(loud.slice(Math.round(from * 50), Math.round(to * 50)).map((v) => 10 ** (v / 10))));
  const start = loud.findIndex((v) => v > -35);
  return {
    'sound starts (s)': round(start < 0 ? seconds : start / 50),
    'loud first second (dB)': round(part(0, 1), 1),
    'loud whole film (dB)': round(part(0, seconds), 1),
    'first second vs film (dB)': round(part(0, 1) - part(0, seconds), 1),
    'last third vs first (dB)': round(part((seconds * 2) / 3, seconds) - part(0, seconds / 3), 1),
    'loud minus quiet (dB)': round(at(sorted, 0.95) - at(sorted, 0.1), 1),
    'quiet share (%)': round((100 * loud.filter((v) => v < -40).length) / loud.length, 1),
    'pitch centre (Hz)': round(mean(height), 0),
    'bass share (%)': round((100 * low) / (all || 1), 1),
    'treble share (%)': round((100 * high) / (all || 1), 2),
    'noisy, not tonal (%)': round(100 * mean(noise), 2),
    'hits per second': round(beats.length / seconds),
    'hits first two seconds': beats.filter((b) => b < 100).length,
    'uneven rhythm': round(spread / (mean(gaps) || 1)),
  };
}

export function pictureFacts(raw) {
  const frame = W * H * 3;
  const count = Math.floor(raw.length / frame);
  const moves = [];
  let light = 0;
  let color = 0;
  let edges = 0;
  for (let n = 0; n < count; n++) {
    let move = 0;
    for (let i = n * frame; i < (n + 1) * frame; i += 3) {
      const g = raw[i] + raw[i + 1] + raw[i + 2];
      if (n) move += Math.abs(g - raw[i - frame] - raw[i - frame + 1] - raw[i - frame + 2]);
      if (n < FPS) {
        light += g / 3;
        color +=
          Math.max(raw[i], raw[i + 1], raw[i + 2]) - Math.min(raw[i], raw[i + 1], raw[i + 2]);
      }
      if (n === 0 && i % (W * 3) >= 3) edges += Math.abs(g - raw[i - 3] - raw[i - 2] - raw[i - 1]);
    }
    if (n) moves.push(move / (W * H * 3));
  }
  const first = Math.min(count, FPS) * W * H;
  // A cut: nearly every pixel changes, and much more than in the pictures around it.
  const cuts = moves.filter(
    (m, i) => m > 25 && m > 3 * mean([moves[i - 1] ?? 0, moves[i + 1] ?? 0]),
  );
  return {
    'seconds long': round(count / FPS, 1),
    'moves first half second': round(mean(moves.slice(0, FPS / 2))),
    'moves first two seconds': round(mean(moves.slice(0, FPS * 2))),
    'moves whole film': round(mean(moves)),
    'cuts per 10 s': round((cuts.length * 10 * FPS) / count),
    'light first second': round(light / first, 0),
    'colour first second': round(color / first, 0),
    'detail first picture': round(edges / (W * H * 3), 1),
  };
}

export async function facts(film) {
  const [sound, picture] = await Promise.all([
    bytes(['-i', film, '-vn', '-ac', '1', '-ar', String(RATE), '-f', 'f32le']),
    bytes([
      '-i',
      film,
      '-an',
      '-vf',
      `fps=${FPS},scale=${W}:${H}`,
      '-pix_fmt',
      'rgb24',
      '-f',
      'rawvideo',
    ]),
  ]);
  const samples = new Float32Array(sound.buffer, sound.byteOffset, Math.floor(sound.length / 4));
  return { ...soundFacts(samples), ...pictureFacts(picture) };
}

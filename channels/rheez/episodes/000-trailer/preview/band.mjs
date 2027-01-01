// The instruments and the mixing desk of the previews. All of it is calculated, nothing is sampled or bought.
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { RATE, voice } from "./voices.mjs";
export function band(seconds) {
const N = Math.ceil(seconds * RATE), dry = [new Float32Array(N), new Float32Array(N)], wet = [new Float32Array(N), new Float32Array(N)], room = [new Float32Array(N), new Float32Array(N)];
let s0 = 7; const rnd = () => ((s0 = (s0 * 16807) % 2147483647) / 2147483647) * 2 - 1;
const hz = (n) => 440 * 2 ** ((n - 69) / 12), T = 2 * Math.PI;
const put = (bus, i, v, pan) => { if (i >= 0 && i < N) { bus[0][i] += v * (0.5 - pan / 2); bus[1][i] += v * (0.5 + pan / 2); } };
const env = (t, len, a, r) => Math.min(1, t / a) * Math.min(1, Math.max(0, (len - t) / r));
// vowel: how strongly the throat lets a frequency through
const OH = [[430, 90, 1], [820, 110, 0.45], [2500, 200, 0.05]], AH = [[640, 110, 1], [1080, 130, 0.6], [2600, 220, 0.12]];
const throat = (f, v) => v.reduce((s, [c, w, g]) => s + g * Math.exp(-(((f - c) / w) ** 2) / 2), 0.03);
/** many singers on one note */
function choir(start, len, note, gain, vowel = OH, a = 0.7, r = 1.2) {
  for (let v = 0; v < 6; v++) {
    const f = hz(note) * (1 + rnd() * 0.0045), pan = (v / 5) * 1.5 - 0.75, vib = 4.6 + rnd() * 0.7, off = rnd() * 0.06 + 0.06, phase = rnd() * 3, parts = [];
    for (let h = 1; h * f < 4200; h++) parts.push([h, throat(h * f, vowel) / h ** 0.35, rnd() * 3]);
    // one wave is worked out once and then read again and again
    const wave = new Float32Array(4097); for (let k = 0; k <= 4096; k++) for (const [h, g, q] of parts) wave[k] += g * Math.sin((T * h * k) / 4096 + q);
    const from = Math.floor((start + off) * RATE), n = Math.floor(len * RATE);
    let p = 0;
    for (let i = 0; i < n; i++) {
      const t = i / RATE; p = (p + (f * (1 + 0.0045 * Math.min(1, t) * Math.sin(T * vib * t + phase))) / RATE) % 1;
      const x = wave[Math.floor(p * 4096)];
      put(wet, from + i, x * env(t, len, a, r) * gain * 0.06, pan);
    }
  }
}
/** low strings or brass: a saw through a filter that opens */
function saw(start, len, note, gain, bright, a = 0.3, r = 0.8, bus = wet) {
  for (let v = 0; v < 4; v++) {
    const f = hz(note) * (1 + rnd() * 0.004), pan = (v / 3 - 0.5) * 0.9; let p = rnd(), y = 0, z = 0;
    for (let i = 0, from = Math.floor(start * RATE), n = Math.floor(len * RATE); i < n; i++) {
      const t = i / RATE, e = env(t, len, a, r); p = (p + f / RATE) % 1;
      const c = 1 - Math.exp((-T * (120 + bright * e * e)) / RATE); y += c * (p * 2 - 1 - y); z += c * (y - z);
      put(bus, from + i, z * e * gain * 0.12, pan);
    }
  }
}
function drum(start, gain, f = 48, len = 1.6) {
  let p = 0, n = 0;
  for (let i = 0, from = Math.floor(start * RATE); i < len * RATE; i++) {
    const t = i / RATE; p += (T * f * (1 + 1.6 * Math.exp(-t * 28))) / RATE; n += 0.12 * (rnd() - n);
    const v = (Math.sin(p) * Math.exp(-t * 3.6) + n * 1.6 * Math.exp(-t * 26)) * gain; put(dry, from + i, v * 0.8, 0); put(wet, from + i, v * 0.45, 0);
  }
}
function bell(start, note, gain, len = 3, pan = 0) { for (let i = 0, from = Math.floor(start * RATE), f = hz(note); i < len * RATE; i++) { const t = i / RATE; put(wet, from + i, (Math.sin(T * f * t) + 0.35 * Math.sin(T * f * 2.76 * t) * Math.exp(-t * 4)) * Math.exp(-t * 1.8) * Math.min(1, t / 0.01) * gain, pan); } }
/** air: noise around one frequency */
function air(start, len, from, to, gain, a, r, bus = room) {
  for (const side of [-0.6, 0.6]) { let l = 0, b = 0; for (let i = 0, k = Math.floor(start * RATE), n = Math.floor(len * RATE); i < n; i++) { const t = i / RATE, f = from + (to - from) * (t / len), g = 2 * Math.sin((Math.PI * f) / RATE); l += g * b; b += g * (rnd() - l - 0.9 * b); put(bus, k + i, b * gain * env(t, len, a, r), side); } }
}
// a big hall
const hall = (x, shift) => {
  const y = new Float32Array(x.length), combs = [1687, 1931, 2153, 2347, 2767, 3109].map((d) => ({ b: new Float32Array(Math.round((d + shift) * 1.6)), i: 0, l: 0 })), alls = [347, 113, 53].map((d) => ({ b: new Float32Array(Math.round((d + shift / 4) * 1.6)), i: 0 }));
  for (let i = 0; i < x.length; i++) { let o = 0; for (const q of combs) { const v = q.b[q.i]; q.l += 0.45 * (v - q.l); q.b[q.i] = x[i] + q.l * 0.86; q.i = (q.i + 1) % q.b.length; o += v; } o /= 6; for (const q of alls) { const v = q.b[q.i], w = o + v * 0.6; q.b[q.i] = w; q.i = (q.i + 1) % q.b.length; o = v - 0.6 * w; } y[i] = o; }
  return y;
};
/** music(t): how loud the music is. limit: loud places are held down softly and early instead of being cut off */
function finish({ name, cuts, talk, quiet = () => false, voicesOnly, music = () => 1, limit = false }) {
const halls = [hall(wet[0], 0), hall(wet[1], 41)];
const speech = new Float32Array(N), duck = new Float32Array(N).fill(1);
// a line may say how far the music steps back for it and how loud it is
for (const [id, t, back = 0.5, loud = 1] of talk) { const { data } = voice(id), a = Math.floor(t * RATE); for (let i = 0; i < data.length && a + i < N; i++) speech[a + i] += data[i] * loud; for (let i = Math.max(0, a - RATE / 4); i < Math.min(N, a + data.length + RATE / 3); i++) duck[i] = back; }
let d = 1; const out = [new Float32Array(N), new Float32Array(N)];
let gate = 1; const dull = [0, 0], open = limit ? 0.75 : 0; // open: brings the bow hair, the brass and the metal forward
for (let i = 0; i < N; i++) { const t = i / RATE; d += (duck[i] - d) * 0.0002; gate += ((quiet(t) ? 0 : 1) - gate) * 0.004; if (quiet(t) && gate < 1e-4) gate = 0; for (const k of [0, 1]) { const m = dry[k][i] * 0.9 + wet[k][i] * 0.55 + halls[k][i] * 0.75; dull[k] += 0.28 * (m - dull[k]); out[k][i] = (m + open * (m - dull[k])) * 1.3 * d * gate * music(t) + room[k][i] * gate + speech[i] * 0.95; } }
const squeeze = new Float32Array(N).fill(1);
if (limit) {
  // looks 6 thousandths of a second ahead, comes back slowly: no crackle, no pumping
  const AHEAD = 288, TOP = 0.8, need = new Float32Array(N); for (let i = 0; i < N; i++) need[i] = Math.min(1, TOP / Math.max(1e-6, Math.abs(out[0][i]), Math.abs(out[1][i])));
  const low = new Float32Array(N), q = []; for (let i = N - 1, h = 0; i >= 0; i--) { while (q.length > h && need[q.at(-1)] >= need[i]) q.pop(); q.push(i); while (q[h] > i + AHEAD) h++; low[i] = need[q[h]]; if (h > 9999) { q.splice(0, h); h = 0; } }
  let g = 1; const back = 1 - Math.exp(-1 / (0.16 * RATE)), gain = new Float32Array(N); for (let i = 0; i < N; i++) { g = low[i] < g ? low[i] : g + (low[i] - g) * back; gain[i] = g; }
  let sum = 0; for (let i = 0; i < N; i++) { sum += gain[i] - (i >= AHEAD ? gain[i - AHEAD] : 1 * (i < AHEAD ? 0 : 0)); const v = sum / Math.min(i + 1, AHEAD); squeeze[i] = Math.min(v, need[i] * 1.12); for (const k of [0, 1]) out[k][i] *= Math.min(v, need[i] * 1.12); }
}
const wav = Buffer.alloc(44 + N * 4); wav.write("RIFF", 0); wav.writeUInt32LE(36 + N * 4, 4); wav.write("WAVEfmt ", 8); wav.writeUInt32LE(16, 16); wav.writeUInt16LE(1, 20); wav.writeUInt16LE(2, 22); wav.writeUInt32LE(RATE, 24); wav.writeUInt32LE(RATE * 4, 28); wav.writeUInt16LE(4, 32); wav.writeUInt16LE(16, 34); wav.write("data", 36); wav.writeUInt32LE(N * 4, 40);
for (let i = 0; i < N; i++) for (const k of [0, 1]) wav.writeInt16LE(Math.round((limit ? Math.max(-0.97, Math.min(0.97, out[k][i] * 1.03)) : Math.tanh(out[k][i] * 1.15) * 0.93) * 32767 * Math.min(1, (N - i) / 9600)), 44 + i * 4 + k * 2);
mkdirSync(path.join(import.meta.dirname, "out"), { recursive: true }); writeFileSync(path.join(import.meta.dirname, `out/${name}`), wav);
const db = (a, z, x = out[0]) => { let e = 0; for (let i = Math.floor(a * RATE); i < Math.floor(z * RATE); i++) e += x[i] ** 2; return (10 * Math.log10(e / ((z - a) * RATE) + 1e-12)).toFixed(0); };
const held = (a, z) => { let s = 0, k = 0; for (let i = Math.floor(a * RATE); i < Math.floor(z * RATE); i += 16) { s += squeeze[i]; k++; } return (20 * Math.log10(s / k)).toFixed(1); };
for (const q of cuts) console.log(q.name.padEnd(8), "held down", held(q.start, q.end).padStart(5), "dB |", "all", db(q.start, q.end).padStart(5), "dB | voice", db(q.start, q.end, speech).padStart(5)); let peak = 0; for (const v of out[0]) peak = Math.max(peak, Math.abs(v)); console.log("peak", peak.toFixed(2));
if (voicesOnly) { const w = Buffer.from(wav); for (let i = 0; i < N; i++) for (const k of [0, 1]) w.writeInt16LE(Math.round(Math.tanh(speech[i]) * 30000), 44 + i * 4 + k * 2); writeFileSync(voicesOnly, w); }
}
return { N, T, rnd, hall, put, env, choir, saw, drum, bell, air, dry, wet, room, finish, OH, AH };
}

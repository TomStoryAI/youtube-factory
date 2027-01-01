// A real orchestra: plays the free recordings of VSCO 2 Community Edition (public domain, CC0, versilian-studios.com). They stay outside the repo.
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { RATE } from "./voices.mjs";
const ROOT = process.env.ORCHESTRA ?? "C:/Programmierung/wan/download-orchestra", NOTE = { C: 0, "C#": 1, D: 2, "D#": 3, E: 4, F: 5, "F#": 6, G: 7, "G#": 8, A: 9, "A#": 10, B: 11 };
/** [folder, what the file name starts with, octave the names are off by] */
const PLAYERS = {
  cello: ["Strings/Cello Section/susvib"], celloShort: ["Strings/Cello Section/spic"], celloShake: ["Strings/Cello Section/trem"], viola: ["Strings/Viola Section/susvib"], violaShort: ["Strings/Viola Section/spic"],
  violin: ["Strings/Violin Section/susVib"], violinShort: ["Strings/Violin Section/Spic"], violinShake: ["Strings/Violin Section/Trem"], bass: ["Strings/Solo Contrabass/SusVib"], bassShort: ["Strings/Solo Contrabass/Spic"],
  horn: ["Brass/F Horn/sus"], hornShort: ["Brass/F Horn/stac"], trombone: ["Brass/Tenor Trombone/sus"], tromboneShort: ["Brass/Tenor Trombone/stac"], tuba: ["Brass/Tuba/sus"], tubaShort: ["Brass/Tuba/stac"], trumpet: ["Brass/Trumpet/sus"],
};
function wav(file) {
  const b = readFileSync(file); let p = 12, rate = 44100, ch = 1, bits = 16, kind = 1;
  while (p < b.length - 8) {
    const id = b.toString("ascii", p, p + 4), n = b.readUInt32LE(p + 4), q = p + 8;
    if (id === "fmt ") { kind = b.readUInt16LE(q); ch = b.readUInt16LE(q + 2); rate = b.readUInt32LE(q + 4); bits = b.readUInt16LE(q + 14); if (kind === 0xfffe) kind = b.readUInt16LE(q + 24); }
    if (id === "data") {
      const s = bits / 8, len = Math.floor(Math.min(n, b.length - q) / s / ch), out = [new Float32Array(len), new Float32Array(len)], read = (o) => (kind === 3 ? b.readFloatLE(o) : bits === 16 ? b.readInt16LE(o) / 32768 : bits === 24 ? b.readIntLE(o, 3) / 8388608 : b.readInt32LE(o) / 2147483648);
      for (let i = 0; i < len; i++) for (const k of [0, 1]) out[k][i] = read(q + (i * ch + Math.min(k, ch - 1)) * s);
      return { out, rate };
    }
    p = q + n + (n & 1);
  }
  throw new Error(`no sound in ${file}`);
}
const kept = new Map();
/** a recording, all equally loud, with the place where the tone really begins */
function record(file) {
  if (kept.has(file)) return kept.get(file);
  let { out, rate } = wav(path.resolve(ROOT, file)); let top = 0;
  // recorded finer than we need: every two values become one
  while (rate >= 88200) { out = out.map((c) => { const h = new Float32Array(c.length >> 1); for (let i = 0; i < h.length; i++) h[i] = (c[2 * i] + c[2 * i + 1]) / 2; return h; }); rate /= 2; }
  for (const c of out) for (const v of c) top = Math.max(top, Math.abs(v));
  let from = 0; while (from < out[0].length && Math.max(Math.abs(out[0][from]), Math.abs(out[1][from])) < top * 0.06) from++;
  const r = { out, rate, top, from: Math.max(0, from - Math.floor(rate * 0.004)) }; kept.set(file, r); return r;
}
const lists = {};
const notes = (who) => (lists[who] ??= readdirSync(path.join(ROOT, PLAYERS[who][0])).filter((f) => f.endsWith(".wav")).flatMap((f) => { const m = f.match(/_([A-G]#?)(\d)_v(\d)/); return m ? [{ file: `${PLAYERS[who][0]}/${f}`, note: 12 * (Number(m[2]) + 2) + NOTE[m[1]], loud: Number(m[3]) }] : []; }));
export function orchestra({ put, dry, wet }) {
  let turn = 0;
  /** one recording: t is where the tone begins. cue: start at this second of the recording instead. speed below 1 is deeper and longer */
  function sample(file, t, { gain = 1, speed = 1, len = 99, a = 0.002, r = 0.08, pan = 0, far = 0.5, skip = 0, dark = 0, cue } = {}) {
    const { out, rate, top, from: begins } = record(file), from = cue === undefined ? begins : Math.floor(cue * rate), step = (rate / RATE) * speed, n = Math.min(Math.floor(len * RATE), Math.floor((out[0].length - from - skip * rate - 2) / step)), start = Math.round(t * RATE), c = dark ? 1 - Math.exp((-2 * Math.PI * dark) / RATE) : 1, low = [0, 0];
    for (let i = 0; i < n; i++) {
      const p = from + skip * rate + i * step, k = Math.floor(p), f = p - k, x = i / RATE, e = Math.min(1, x / a) * Math.min(1, (n - i) / RATE / r) * (gain / top);
      for (const s of [0, 1]) { low[s] += c * ((out[s][k] * (1 - f) + out[s][k + 1] * f) * e - low[s]); const side = Math.max(-1, Math.min(1, pan + (s ? 0.7 : -0.7))); put(dry, start + i, low[s] * (1 - far), side); put(wet, start + i, low[s] * far * 1.6, side); }
    }
  }
  /** a section plays one note. force 0 to 1 chooses how hard they played on the day of the recording */
  function play(who, t, len, note, gain = 1, { force = 0.7, a = 0.03, r = 0.25, pan = 0, far = 0.55, dark = 0 } = {}) {
    const all = notes(who), near = Math.min(...all.map((s) => Math.abs(s.note - note))), same = all.filter((s) => Math.abs(s.note - note) === near), louds = [...new Set(same.map((s) => s.loud))].sort(), loud = louds[Math.min(louds.length - 1, Math.floor(force * louds.length))], pick = same.filter((s) => s.loud === loud && s.note === same.find((q) => q.loud === loud).note), one = pick[turn++ % pick.length];
    sample(one.file, t, { gain, speed: 2 ** ((note - one.note) / 12), len, a, r, pan, far, dark });
  }
  return { sample, play };
}
// node orchestra.mjs: measures whether the names of the recordings really are the notes they play
if (process.argv[1] === import.meta.filename) for (const who of Object.keys(PLAYERS)) {
  const l = notes(who), out = [];
  for (const s of [l[0], l[Math.floor(l.length / 2)], l.at(-1)]) {
    const { out: [x], rate, from } = record(s.file), at = from + Math.floor(rate * 0.12), W = Math.floor(rate * 0.12), want = rate / (440 * 2 ** ((s.note - 69) / 12)); let best = [-1, 0];
    for (const o of [24, 12, 0, -12, -24]) for (let d = -0.7; d <= 0.7; d += 0.1) { const lag = Math.round(want / 2 ** ((o + d) / 12)); let c = 0, e = 1e-9, g = 1e-9; for (let i = 0; i < W; i += 2) { const u = x[at + i] ?? 0, v = x[at + i + lag] ?? 0; c += u * v; e += u * u; g += v * v; } c /= Math.sqrt(e * g); if (c > best[0] + (best[0] > 0.85 ? 0.08 : 0.02)) best = [c, (o + d).toFixed(1)]; }
    out.push(`${s.note}: off by ${best[1]} (${best[0].toFixed(2)})`);
  }
  console.log(who.padEnd(14), l.length, out.join(" | "));
}

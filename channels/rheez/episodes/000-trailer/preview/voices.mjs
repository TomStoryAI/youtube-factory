// Turns the plain Windows voice into the voices of the film. voice(id) gives { data, seconds } at 48000 Hz.
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
export const RATE = 48000;
const here = import.meta.dirname;
export const lines = JSON.parse(readFileSync(path.join(here, "lines.json"), "utf8"));
const load = (id) => {
  const b = readFileSync(path.join(here, "assets", `voice-${id}.wav`));
  const at = b.indexOf("data") + 8, x = new Float32Array((b.length - at) >> 1);
  for (let i = 0; i < x.length; i++) x[i] = b.readInt16LE(at + i * 2) / 32768;
  let a = 0, z = x.length - 1;
  while (Math.abs(x[a]) < 0.01) a++;
  while (Math.abs(x[z]) < 0.01) z--;
  return x.subarray(a, z + 1);
};
/** pitch below 1 is deeper and slower, like a bigger body */
const play = (x, pitch) => {
  const step = (22050 / RATE) * pitch, y = new Float32Array(Math.floor((x.length - 2) / step));
  for (let i = 0; i < y.length; i++) { const p = i * step, k = Math.floor(p), f = p - k; y[i] = x[k] * (1 - f) + x[k + 1] * f; }
  return y;
};
const low = (x, hz) => { const a = 1 - Math.exp((-2 * Math.PI * hz) / RATE); let s = 0; return x.map((v) => (s += a * (v - s))); };
const level = (x, to) => { let e = 0; for (const v of x) e += v * v; const g = to / Math.sqrt(e / x.length); return x.map((v) => Math.tanh(v * g)); };
const mix = (...parts) => { const n = Math.max(...parts.map((p) => p[0].length + (p[2] ?? 0))), y = new Float32Array(n); for (const [x, g, d = 0] of parts) for (let i = 0; i < x.length; i++) y[i + d] += x[i] * g; return y; };
/** the takes for the trailer: [file, first second, last second, how deep, how long it may get] */
const TAKES = { r1: ["beast-r1", 0.18, 3.5, 0.74, 1.05], r8: ["beast-r8", 0.18, 4.9, 0.74, 1.0], r9: ["beast-r9", 0.22, 5.0, 0.74, 1.02], r10: ["beast-r10", 1.12, 2.75, 0.68, 1.0], c5: ["ship-c5", 0.12, 1.05, 1, 1], c7: ["ship-c7", 0.2, 2.6, 1, 1] };
/** other length, same pitch: lays short overlapping pieces where they fit each other best */
const stretch = (x, factor) => {
  const W = 2400, H = W / 2, y = new Float32Array(Math.floor(x.length * factor) + W), n = new Float32Array(y.length);
  for (let o = 0, last = 0; o + W < y.length; o += H) {
    let at = Math.min(x.length - W - 1, Math.floor(o / factor)); if (at < 0) break;
    if (o) { let best = -1e9, pick = at; const want = last + H; for (let s = Math.max(0, at - 900); s < Math.min(x.length - W - 1, at + 900); s += 6) { let c = 0; for (let i = 0; i < H; i += 8) c += x[s + i] * (x[want + i] ?? 0); if (c > best) { best = c; pick = s; } } at = pick; }
    for (let i = 0; i < W; i++) { const w = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / W); y[o + i] += x[at + i] * w; n[o + i] += w; } last = at;
  }
  return y.map((v, i) => v / Math.max(0.2, n[i])).subarray(0, Math.floor(x.length * factor));
};
const take = (id) => {
  const [file, from, to, deep, long] = TAKES[id], b = readFileSync(path.join(here, "assets", `real-${file}.wav`)), at = b.indexOf("data") + 8, x = new Float32Array(Math.floor((to - from) * RATE));
  for (let i = 0; i < x.length; i++) { const p = at + 2 * (Math.floor(from * RATE) + i); x[i] = p + 1 < b.length ? b.readInt16LE(p) / 32768 : 0; }
  for (let i = 0; i < 480; i++) { x[i] *= i / 480; x[x.length - 1 - i] *= i / 480; }
  if (deep === 1) { const thin = low(x, 180).map((s, i) => x[i] - s); return level(mix([thin, 1], [low(thin, 5200), 0.22, 700]), 0.13); }
  // bigger body: played slower, then brought back to nearly its old length
  const body = new Float32Array(Math.floor((x.length - 2) / deep)); for (let i = 0; i < body.length; i++) { const p = i * deep, k = Math.floor(p), f = p - k; body[i] = x[k] * (1 - f) + x[k + 1] * f; }
  const y = stretch(body, long * deep), chest = low(low(y, 190), 190), air = y.map((v, i) => v - chest[i]);
  const whole = mix([low(y, 7000), 1], [chest, 1.1], [low(air, 2600), 0.25, 1300]);
  if (id !== "r10") return level(whole, 0.21);
  // he shouts this one: the same recording with a harder throat and more edge
  const loud = level(whole, 0.3), body2 = low(loud, 420), hard = loud.map((v, i) => { const t = i / RATE, edge = v - body2[i]; return Math.tanh(v * 3.2 + edge * 3.5) * (0.84 + 0.16 * Math.sin(2 * Math.PI * 29 * t + 2 * Math.sin(t * 9))); });
  return level(mix([low(hard, 6200), 1], [chest, 0.7], [low(hard, 3000), 0.3, 900], [low(hard, 2200), 0.2, 2600]), 0.24);
};
/** the chosen voice of Rheez (voice.md): the first second of every line. The recording runs to its very end, so no last breath is cut, and it dies away in the small room around him.
 * The sound stays as it was chosen, only the quiet words come a little closer */
const CHOSEN = { r1: 0.18, r8: 0.3, r9: 0.3, r11: 0.24, r10: 0.34 }, TAIL = 1.1;
const around = (x) => { // a few soft echoes that melt into each other
  const y = new Float32Array(x.length), rooms = [1423, 1777, 2011, 2389].map((d) => ({ b: new Float32Array(d), i: 0, l: 0 }));
  for (let i = 0; i < x.length; i++) { let o = 0; for (const r of rooms) { const v = r.b[r.i]; r.l += 0.3 * (v - r.l); r.b[r.i] = x[i] + r.l * 0.8; r.i = (r.i + 1) % r.b.length; o += v; } y[i] = o / 4; }
  return y;
};
const chosen = (id) => {
  const file = path.join(here, "assets/rheez-voice", `${id}.wav`); if (!CHOSEN[id] || !existsSync(file)) return;
  const b = readFileSync(file), at = b.indexOf("data") + 8, from = Math.floor(CHOSEN[id] * RATE), n = Math.floor((b.length - at) / 2) - from, x = new Float32Array(n + TAIL * RATE);
  for (let i = 0; i < n; i++) x[i] = b.readInt16LE(at + 2 * (from + i)) / 32768;
  for (let i = 0; i < 960; i++) x[i] *= i / 960;
  for (let i = 0; i < 9600; i++) x[n - 1 - i] *= 0.5 - 0.5 * Math.cos((Math.PI * i) / 9600);
  const top = Math.sqrt(x.reduce((e, v) => e + v * v, 0) / n); let e = top;
  const near = level(x.map((v) => { e += (Math.abs(v) * 1.25 - e) * 0.00035; return v * (top / Math.max(top * 0.3, e)) ** 0.4; }), 0.2 * Math.sqrt(n / x.length)), far = around(near);
  let last = n; while (last > 0 && Math.abs(near[last]) < 0.02) last--;
  return { data: near.map((v, i) => (v + far[i] * 0.16) * Math.min(1, (x.length - i) / 24000)), seconds: last / RATE };
};
export function voice(id) {
  const real = chosen(id); if (real) return real;
  if (TAKES[id]) { const y = take(id); return { data: y, seconds: y.length / RATE }; }
  const line = lines.find((l) => l.id === id), x = load(id);
  let y;
  if (line.who === "RHEEZ") {
    const body = level(play(x, 0.56), 0.35);
    // a rough growl: the throat closes about 27 times a second, never quite evenly
    let phase = 0, wob = 0;
    const growl = body.map((v, i) => { wob += (Math.sin(i * 0.00041) * 0.5 + Math.sin(i * 0.00097) - wob) * 0.001; phase += (2 * Math.PI * (27 + 5 * wob)) / RATE; return v * (0.62 + 0.38 * Math.sin(phase)); });
    const deep = low(growl.map((v) => Math.tanh(v * 5)), 170);
    y = level(mix([low(growl, 3600), 1], [deep, 0.9]), 0.2);
  } else if (line.who === "COMPUTER") {
    const v = play(x, 1.04), thin = low(v, 260).map((s, i) => v[i] - s);
    y = level(mix([low(thin, 5200), 1], [low(thin, 5200), 0.25, 420]), 0.15);
  } else if (line.who === "BLUE SIDE") y = level(mix([play(x, 1.32), 1], [play(x, 1.26), 0.7, 900], [play(x, 1.41), 0.6, 1900], [play(x, 1.2), 0.5, 2900]), 0.1);
  else { const v = level(play(x, 0.44), 0.4); y = level(mix([v.map((s, i) => Math.tanh(s * 3) * (0.55 + 0.45 * Math.sin(i * 0.0052))), 1], [low(v, 200), 1.2]), 0.22); }
  return { data: y, seconds: y.length / RATE };
}
/** how far the mouth is open, 0 to 1, for every picture */
export function mouth(id, fps) {
  const { data } = voice(id), n = RATE / fps, e = [];
  for (let i = 0; i < data.length; i += n) { let s = 0; for (let k = Math.floor(i); k < Math.min(data.length, i + n); k++) s += Math.abs(data[k]); e.push(s / n); }
  const top = Math.max(...e);
  return e.map((_, i) => Math.min(1, ((e[i - 1] ?? 0) * 0.3 + e[i] * 0.5 + (e[i + 1] ?? 0) * 0.2) / top / 0.75));
}
if (process.argv[1] === import.meta.filename) for (const l of lines) console.log(l.id, l.who, voice(l.id).seconds.toFixed(2), l.text);

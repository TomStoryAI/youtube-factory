// Desolate space techno: a hard kick with a long rumble behind it, a rolling bass, cold metal hats, one lonely stab that echoes into nothing.
import { RATE } from "./voices.mjs";
const T = 2 * Math.PI, hz = (n) => 440 * 2 ** ((n - 69) / 12);
/** a filter that can sing. mode: 0 low, 1 band, 2 high */
const filter = () => { let a = 0, b = 0; return (x, f, q, mode = 0) => { const g = Math.tan((Math.PI * Math.min(f, 21000)) / RATE), k = 1 / q, d = 1 / (1 + g * (g + k)), v1 = d * (a + g * (x - b)), v2 = b + g * v1; a = 2 * v1 - a; b = 2 * v2 - b; return mode === 0 ? v2 : mode === 1 ? v1 * k : x - k * v1 - v2; }; };
/** from, to: seconds. beat: seconds. root(b), up(b): the deepest note and how wild it is, at beat b. rest(b): the kick is silent there */
export function techno({ N, rnd, hall }, out, { from, to, beat, root, up, rest = () => false, gain = 1, stabs = [] }) {
  const a = Math.floor(from * RATE), z = Math.min(N, Math.floor(to * RATE)), n = z - a, six = beat / 4, bus = () => [new Float32Array(n), new Float32Array(n)];
  const kick = new Float32Array(n), body = bus(), space = bus(), duck = new Float32Array(n).fill(1), steps = Math.floor((to - from) / six + 1e-6), add = (b, i, v, pan) => { if (i >= 0 && i < n) { b[0][i] += v * (0.5 - pan / 2); b[1][i] += v * (0.5 + pan / 2); } };
  for (let s = 0; s < steps; s++) {
    const at = Math.floor(s * six * RATE), b = s / 4, e = s % 4, u = up(b), still = rest(b);
    if (e === 0 && !still) { // the kick: a click, a fall, a body
      let p = 0; for (let i = 0; i < 0.4 * RATE && at + i < n; i++) { const x = i / RATE, f = 47 + 210 * Math.exp(-x * 62) + 45 * Math.exp(-x * 15); p += (T * f) / RATE; kick[at + i] += Math.tanh(2.3 * Math.sin(p) * Math.exp(-x * 6.8) + rnd() * 0.7 * Math.exp(-x * 900)) * Math.min(1, (0.4 - x) / 0.05); duck[at + i] = Math.min(duck[at + i], 1 - 0.9 * Math.exp(-x * 11) * Math.min(1, i / 60 + 0.2)); }
    }
    if (e !== 0) { // the rumble that answers the kick, and the bass that rolls on it
      const r = root(b), f = hz(r), F = filter(), G = filter(), H = filter(), acc = [0, 0.75, 1, 0.85][e], len = six * 0.92; let p = 0, q = 0.3, sub = 0;
      for (let i = 0; i < len * RATE; i++) {
        const x = i / RATE, c = Math.min(1, x / 0.003) * Math.min(1, (len - x) / 0.012); p = (p + f / RATE) % 1; q = (q + (f * 1.007) / RATE) % 1; sub += (T * f) / RATE;
        const saw = p * 2 - 1 + (q * 2 - 1), cutf = 90 + (260 + 1500 * u * u) * Math.exp(-x * 26) * acc, y = Math.tanh(G(F(saw * 0.8, cutf, 1.6), cutf * 1.4, 0.9) * 1.8);
        add(body, at + i, (Math.sin(sub) * 0.50 + y * 0.42 + H(rnd(), 85, 2.5) * 0.7) * acc * c * 0.62, 0);
      }
    }
    if (u > 0.55) { // sixteen cold hats in a bar, the open one between the beats
      const open = e === 2, h1 = filter(), h2 = filter(), len = open ? 0.17 : 0.045, g = (open ? 0.58 : [0.20, 0.13, 0, 0.24][e]) * Math.min(1, u), pan = open ? 0.12 : e === 1 ? -0.4 : 0.4;
      for (let i = 0; i < len * RATE; i++) { const x = i / RATE, ring = Math.sign(Math.sin(T * 5410 * x)) + Math.sign(Math.sin(T * 7983 * x)) + Math.sign(Math.sin(T * 9127 * x)), v = h2(h1(rnd() * 0.75 + ring * 0.16, 7600, 0.8, 2), 6800, 0.8, 2) * Math.exp(-x * (open ? 17 : 75)) * g * Math.min(1, x / 0.0006); add(body, at + i, v, pan); add(space, at + i, v * 0.10, -pan); }
    }
    if (u > 0.55 && s % 8 === 4 && !still) { // a clap in a huge empty hangar
      const c1 = filter(), c2 = filter(); for (let i = 0; i < 0.26 * RATE; i++) { const x = i / RATE, burst = Math.exp(-(x % 0.011) * 260) * (x < 0.033 ? 1 : 0) + Math.exp(-x * 21) * (x >= 0.033 ? 1 : 0), v = c2(c1(rnd(), 1500, 0.9, 1), 700, 0.7, 2) * burst * 0.75; add(body, at + i, v * 0.7, 0); add(space, at + i, v * 0.8, 0); }
    }
    if (u > 0.4) { // a cold voice of a machine, always the same eight notes, it opens more and more
      const note = [0, 12, 0, 13, 0, 7, 12, 0, 0, 15, 0, 13, 7, 0, 12, 10][s % 16] + 38 + ((root(b) - 26 + 24) % 12), f = hz(note), A = filter(), B = filter(), g = [0.8, 1, 0.55, 1, 0.7, 0.9, 1, 0.5][s % 8] * 0.17 * u, len = six * 0.85, pan = Math.sin(s * 0.9) * 0.55; let p = 0;
      for (let i = 0; i < len * RATE; i++) { const x = i / RATE; p = (p + f / RATE) % 1; const c = 260 + 3600 * u * u * Math.exp(-x * 17), v = Math.tanh(B(A(p * 2 - 1, c, 5.5), c * 1.6, 0.8) * 1.5) * g * Math.min(1, x / 0.002) * Math.min(1, (len - x) / 0.01); add(body, at + i, v, pan); add(space, at + i, v * 0.30, -pan); }
    }
  }
  // the stab: three detuned voices, gone at once, but the echo wanders from ear to ear and gets darker
  for (const [b, notes, g] of stabs) { const at = Math.floor(b * beat * RATE); notes.forEach((m, k) => [-0.09, 0.0, 0.08].forEach((off, v) => { for (let r = 0, w = g * 0.20; r < 7; r++, w *= 0.58) { const F = filter(), G = filter(), f = hz(m + off), at2 = at + Math.floor(r * 3 * six * RATE); let p = ((v * 7 + k * 3) % 10) / 10; for (let i = 0; i < 0.34 * RATE; i++) { const x = i / RATE; p = (p + f / RATE) % 1; const c = (2600 / (1 + r * 0.55)) * Math.exp(-x * 9) + 240, y = G(F(p * 2 - 1, c, 1.3), 170, 0.7, 2) * Math.exp(-x * 8) * Math.min(1, x / 0.002) * Math.min(1, (0.34 - x) / 0.02) * w; add(body, at2 + i, y * (r ? 0.6 : 1), r % 2 ? 0.8 : r ? -0.8 : 0); add(space, at2 + i, y * 0.9, r % 2 ? -0.6 : 0.6); } } })); }
  const far = [hall(space[0], 0), hall(space[1], 41)], lift = [filter(), filter()], end = Math.min(N, z);
  for (let i = a; i < end; i++) { const j = i - a, d = duck[j], fade = Math.min(1, (end - i) / 240); for (const k of [0, 1]) { const low = Math.tanh((kick[j] * 0.80 + body[k][j] * d) * 1.15), hallv = lift[k](far[k][j], 180, 0.7, 2); out[k][i] += (low + hallv * (0.35 + 0.65 * d) * 0.9) * gain * fade; } }
}

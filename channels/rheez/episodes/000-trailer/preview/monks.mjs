// A small choir of monks: five deep men, each with his own throat, his own pitch and his own moment to begin. Calculated, nobody was recorded.
import { RATE } from "./voices.mjs";
const T = 2 * Math.PI, hz = (n) => 440 * 2 ** ((n - 69) / 12), mix = (a, b, x) => a + (b - a) * x, soft = (x) => { const q = Math.min(1, Math.max(0, x)); return q * q * (3 - 2 * q); };
// throats: [frequency, width, strength]
const OO = [[310, 70, 1], [760, 90, 0.32], [2350, 180, 0.03], [3000, 220, 0.02]], OH = [[440, 80, 1], [830, 100, 0.55], [2450, 190, 0.07], [3050, 230, 0.05]], AH = [[600, 95, 1], [1020, 120, 0.7], [2500, 200, 0.12], [3100, 240, 0.08]];
const throat = (f, v, size) => v.reduce((s, [c, w, g]) => s + g * Math.exp(-(((f - c * size) / (w * 1.25)) ** 2) / 2), 0.012);
/** parts: [{ from, stop, lines: [[drone note, seconds] …] }]. At "stop" all of it is gone at once, the echo too */
export function monks({ N, rnd, hall }, out, parts, gain) {
  for (const { from, stop, melody, drone } of parts) {
    const a = Math.floor(from * RATE), z = Math.floor(stop * RATE), len = z - a, L = new Float32Array(len), R = new Float32Array(len);
    for (let m = 0; m < 5; m++) {
      const low = m < 2, size = 0.93 + 0.035 * m, pan = [-0.25, 0.3, -0.6, 0.05, 0.65][m], late = 0.03 + 0.05 * ((m * 3) % 5) / 4, wander = [rnd() * 3, rnd() * 3, rnd() * 3], notes = low ? [[drone[m], 99]] : melody, loud = low ? 0.85 : 0.8;
      const H = 46, amp = new Float32Array(H), want = new Float32Array(H), phase = Float32Array.from({ length: H }, () => rnd() * 3); let p = 0, breath = 0, b1 = 0, b2 = 0, pitch = notes[0][0], k = 0, begins = 0;
      for (let i = 0; i < len; i++) {
        const t = i / RATE - late; if (t < 0) continue;
        while (k < notes.length - 1 && t > begins + notes[k][1]) { begins += notes[k][1]; k++; }
        pitch += (notes[k][0] - pitch) * (1 - Math.exp(-1 / (0.055 * RATE)));
        const inside = t - begins, f = hz(pitch + 0.10 * Math.sin(T * 0.23 * t + wander[0]) + 0.05 * Math.sin(T * 0.71 * t + wander[1]) + 0.13 * soft((inside - 0.7) / 0.8) * Math.sin(T * (4.7 + m * 0.13) * t + wander[2]));
        if (i % 480 === 0) { // every hundredth of a second the mouth moves a little
          const o = 0.5 + 0.5 * Math.sin(T * 0.17 * t - 1.2 + m * 0.2), v = (q) => (o < 0.5 ? mix(throat(q, OO, size), throat(q, OH, size), o * 2) : mix(throat(q, OH, size), throat(q, AH, size), (o - 0.5) * 2));
          for (let h = 0; h < H; h++) { const q = f * (h + 1); want[h] = q < 4300 ? (v(q) / (h + 1) ** 0.42) * (1 + 0.10 * rnd()) : 0; }
        }
        p += f / RATE; let x = 0; for (let h = 0; h < H; h++) { amp[h] += (want[h] - amp[h]) * 0.0022; if (amp[h] > 1e-4) x += amp[h] * Math.sin(T * (h + 1) * p + phase[h]); }
        breath += 0.18 * (rnd() - breath); const g = 2 * Math.sin((Math.PI * 700) / RATE); b1 += g * b2; b2 += g * (breath - b1 - 0.6 * b2);
        const e = soft(t / 0.9) * (low ? 1 : 0.72 + 0.28 * soft(inside / 0.35)) * (1 + 0.05 * Math.sin(T * 0.4 * t + m)), y = (x * 0.5 + b2 * 0.10) * e * loud;
        L[i] += y * (0.5 - pan / 2); R[i] += y * (0.5 + pan / 2);
      }
    }
    const far = [hall(L, 0), hall(R, 41)]; // they stand far back in a stone room
    for (let i = 0; i < len && a + i < N; i++) { const cut = Math.min(1, (len - i) / (0.02 * RATE)), k = gain * cut; out[0][a + i] += (L[i] * 0.22 + far[0][i] * 1.25) * k; out[1][a + i] += (R[i] * 0.22 + far[1][i] * 1.25) * k; }
  }
}

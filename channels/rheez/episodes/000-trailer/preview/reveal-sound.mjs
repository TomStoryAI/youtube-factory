// Writes out/reveal.wav: we hear Rheez before we see him. Claws, leather, breath, a thread that locks in, and very little music.
import { band } from "./band.mjs";
import { LIGHTS, OPEN, SNAP, at, cuts, seconds, talk, taps } from "./reveal-film.mjs";
import { RATE } from "./voices.mjs";
const { N, T, rnd, put, env, choir, saw, drum, bell, air, dry, room, wet, finish, OH, AH } = band(seconds);
const end = at("end");
// the ship: a deep hum that fades up out of the black
for (let i = 0; i < end * RATE; i++) { const t = i / RATE; put(room, i, (Math.sin(T * 46 * t) * 0.6 + Math.sin(T * 55.3 * t) * 0.4 + Math.sin(T * 92.5 * t) * 0.18 * (1 + 0.4 * Math.sin(t * 0.9))) * 0.034 * env(t, end, 2.5, 0.05), 0); }
air(0.3, end - 0.3, 190, 260, 0.022, 2, 0.05);
/** a claw on bronze: a hard tick, a short ring, a little weight */
function claw(t, gain, pan) {
  const modes = [[1870, 1, 38], [2930, 0.6, 52], [4610, 0.35, 80], [710, 0.5, 30]].map(([f, g, d]) => [f * (1 + rnd() * 0.03), g, d]); let low = 0;
  for (let i = 0, from = Math.floor(t * RATE); i < 0.35 * RATE; i++) { const x = i / RATE, n = rnd(); low += 0.2 * (n - low); let y = n * Math.exp(-x * 900) * 0.8 + low * Math.exp(-x * 60) * 0.5 + Math.sin(T * 118 * x) * Math.exp(-x * 26) * 0.7; for (const [f, g, d] of modes) y += Math.sin(T * f * x) * g * 0.22 * Math.exp(-x * d); put(dry, from + i, y * gain, pan); put(wet, from + i, y * gain * 0.3, pan); }
}
for (const [f, hit] of taps) claw(at("claws") + hit, f === 1 ? 0.34 : 0.24, (2 - f) * 0.25);
/** something slides or bends: many tiny cracks */
function creak(t, len, gain, f0, f1, rate) { let next = 0, a = 0, f = f0; for (let i = 0, from = Math.floor(t * RATE); i < len * RATE; i++) { const x = i / RATE; if (i >= next) { a = 0.5 + Math.abs(rnd()) * 0.5; f = f0 + (f1 - f0) * (x / len) + rnd() * 90; next = i + (RATE / rate) * (0.6 + Math.abs(rnd()) * 0.9); } a *= 0.9965; put(dry, from + i, Math.sin(T * f * x) * a * gain * env(x, len, 0.1, 0.2), 0); } }
air(at("claws") + 6.1, 1.2, 2600, 3400, 0.085, 0.1, 0.4, dry); creak(at("claws") + 6.1, 1.1, 0.05, 1500, 1900, 160); // claws dig into the metal
creak(at("scales") + 0.5, 1, 0.07, 240, 330, 55); creak(at("armour") + 0.5, 1.6, 0.08, 190, 260, 34); // leather
// his breath, slow and heavy
const breath = (t, inn, out, g) => { air(t, inn, 420, 760, 0.075 * g, inn * 0.6, 0.15); air(t + inn + 0.12, out, 620, 230, 0.15 * g, 0.18, out * 0.75); };
breath(at("scales") - 1.2, 1.1, 1.6, 0.45); breath(at("armour") + 0.2, 1.4, 1.9, 0.75);
breath(at("breath") + 0.3, 1.25, 2.4, 1.5);
for (let i = 0, from = Math.floor((at("breath") + 1.75) * RATE); i < 2 * RATE; i++) { const x = i / RATE; put(room, from + i, Math.sin(T * 52 * x + 3 * Math.sin(T * 21 * x)) * 0.12 * env(x, 2, 0.15, 1.6), 0); } // the growl inside it
// the thread
const th = at("thread");
for (let i = 0, p = 0; i < SNAP * RATE; i++) { const x = i / RATE, near = (x / SNAP) ** 3; p += (T * (620 + 500 * near + 40 * Math.sin(x * 9))) / RATE; put(wet, Math.floor(th * RATE) + i, Math.sin(p) * (0.6 + 0.4 * Math.sin(T * 27 * x)) * (0.012 + 0.03 * near) * env(x, SNAP, 0.8, 0.01), 0.6 - 0.6 * (x / SNAP)); }
claw(th + SNAP, 0.6, 0); drum(th + SNAP, 0.95, 41, 2.2); bell(th + SNAP, 62, 0.13, 3.5); bell(th + SNAP + 0.01, 69, 0.07, 3);
for (let k = 0; k < 16; k++) bell(th + SNAP + 0.05 + k * 0.035, 88 + Math.round(rnd() * 8), 0.018, 0.3, rnd());
saw(th + SNAP, 2.6, 38, 0.35, 400, 0.02, 2, wet);
// a slow heart from the armour on
for (const t of [at("armour") + 1, at("armour") + 3, th + 1, at("breath") + 0.2, at("breath") + 2.6, at("breath") + 4.6]) { drum(t, 0.34, 40, 0.7); drum(t + 0.27, 0.2, 38, 0.6); }
// music: one low note grows under the breath, the eye tears it open, the face gets the voices
saw(at("armour"), 9.7, 26, 0.45, 130, 4, 1.5); saw(at("breath"), 5.5 + OPEN, 26, 0.75, 210, 4, 0.03); saw(at("breath") + 2, 3.5 + OPEN, 33, 0.5, 260, 4, 0.03);
air(at("eye") + OPEN - 1.1, 1.1, 300, 1900, 0.06, 1.05, 0.02, wet);
const eye = at("eye") + OPEN; drum(eye, 1.35, 35, 3); drum(eye + 0.02, 0.7, 62, 1); for (const [n, g] of [[26, 1.1], [38, 0.8], [39, 0.3]]) saw(eye, 3.6, n, g, 1100, 0.04, 2.8);
choir(eye + 0.3, 3.6, 50, 0.32, OH, 1.2, 1);
const face = at("face");
LIGHTS.forEach((l, i) => { claw(face + l, 0.2, -0.6 + i * 0.4); bell(face + l, [50, 57, 62, 65][i], 0.1, 3, -0.6 + i * 0.4); });
[[2.5, 38, 3.4], [2.5, 50, 3.4], [3.2, 57, 2.7], [4, 62, 1.9]].forEach(([t, n, l]) => choir(face + t, l, n, 0.62, AH, 1.1, 0.5)); saw(face + 2.4, 3.5, 26, 1.1, 480, 1.4, 0.5); saw(face + 2.4, 3.5, 33, 0.7, 520, 1.6, 0.5); drum(face + 2.5, 0.8, 38, 2.5); drum(face + 4.2, 0.95, 38, 2.5);
// one question, no answer: he only breathes out
air(face + 7.75, 1.9, 640, 220, 0.24, 0.2, 1.4); creak(face + 7.6, 0.9, 0.05, 200, 240, 30);
drum(end, 1.1, 34, 2.4);
finish({ name: "reveal.wav", cuts, talk, voicesOnly: process.argv[2] });

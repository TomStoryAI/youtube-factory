// Writes out/trailer.wav. Outside in space there is only his voice. The war and his shot have the music, the cockpit is quiet.
import { band } from "./band.mjs";
import { BEAT, BLAST, CLAMPS, DROP, HUSH, FALL, FAST, FIST, LOCK, SPLIT, WAKE, at, cuts, power, seconds, talk, taps } from "./trailer-film.mjs";
import { RATE } from "./voices.mjs";
const { T, rnd, put, env, saw, drum, bell, air, choir, dry, room, wet, finish, OH, AH } = band(seconds);
const cut = (name) => cuts.find((c) => c.name === name);
// the ship from inside: a deep hum
for (const name of ["claws1", "claws2", "claws3", "calm", "out", "dial", "side", "ask", "mood"]) {
  const { start, end } = cut(name), len = end - start;
  for (let i = 0; i < len * RATE; i++) { const t = start + i / RATE; put(room, Math.floor(start * RATE) + i, (Math.sin(T * 46 * t) * 0.6 + Math.sin(T * 55.3 * t) * 0.4 + Math.sin(T * 92.5 * t) * 0.18 * (1 + 0.4 * Math.sin(t * 0.9))) * 0.036 * env(i / RATE, len, name === "calm" ? 1.6 : 0.02, 0.02), 0); }
  air(start, len, 190, 250, 0.022, name === "calm" ? 1.6 : 0.03, 0.03);
}
/** a claw on bronze: a hard tick, a short ring, a little weight */
function claw(t, gain, pan) {
  const modes = [[1870, 1, 38], [2930, 0.6, 52], [4610, 0.35, 80], [710, 0.5, 30]].map(([f, g, d]) => [f * (1 + rnd() * 0.03), g, d]); let low = 0;
  for (let i = 0, from = Math.floor(t * RATE); i < 0.35 * RATE; i++) { const x = i / RATE, n = rnd(); low += 0.2 * (n - low); let y = n * Math.exp(-x * 900) * 0.8 + low * Math.exp(-x * 60) * 0.5 + Math.sin(T * 118 * x) * Math.exp(-x * 26) * 0.7; for (const [f, g, d] of modes) y += Math.sin(T * f * x) * g * 0.22 * Math.exp(-x * d); put(dry, from + i, y * gain, pan); put(wet, from + i, y * gain * 0.3, pan); }
}
claw(at("claws1") + taps[0][1], 1.5, 0.3); claw(at("claws2") + taps[1][1] - cut("claws2").from, 1.7, 0); claw(at("claws3") + taps[2][1] - cut("claws3").from, 2, -0.1);
const heart = (t, g) => { drum(t, g, 40, 0.7); drum(t + 0.27, g * 0.6, 38, 0.6); };
/** a big throat: roars from low to lower */
function roar(t, len, gain) { let p = 0, a = 0, b = 0, c = 0, d = 0; for (let i = 0, from = Math.floor(t * RATE); i < len * RATE; i++) { const x = i / RATE, f = 86 - 34 * (x / len) + 9 * Math.sin(x * 31); p = (p + f / RATE) % 1; const n = rnd(), src = (p * 2 - 1) * 0.7 + n * 0.5, g1 = 2 * Math.sin((Math.PI * (520 - 160 * (x / len))) / RATE), g2 = 2 * Math.sin((Math.PI * 1250) / RATE); a += g1 * b; b += g1 * (src - a - 0.35 * b); c += g2 * d; d += g2 * (src - c - 0.4 * d); const v = Math.tanh((b * 0.8 + d * 0.35) * (0.7 + 0.5 * Math.sin(T * 24 * x)) * 1.6) * gain * env(x, len, 0.05, len * 0.5); put(dry, from + i, v, 0); put(wet, from + i, v * 0.4, 0); } }
/** the music of the war: one hard beat, three, three, two, faster and faster. hot is where in its build-up it starts */
const STEP = 0.25;
function battle(from, to, hot = 0, level = () => 1) {
  for (let t = from, k = 0; t < to - 0.01; t += STEP, k++) {
    const e = k % 8, up = hot + (1 - hot) * ((t - from) / (to - from)), note = [26, 26, 26, 29, 26, 26, 31, 24][e], hard = e === 0 || e === 3 || e === 6, g = level(t);
    saw(t, 0.22, note, (hard ? 1.5 : 0.8) * g, 900 + 1900 * up, 0.006, 0.08, dry); saw(t, 0.2, note + 12, (hard ? 0.7 : 0.4) * (0.5 + up) * g, 1800, 0.006, 0.08, dry);
    if (hard) drum(t, (0.95 + 0.3 * up) * g, e === 0 ? 40 : 46, 0.9); else drum(t, 0.4 * g, 92, 0.25); if (up > 0.55) drum(t + STEP / 2, 0.4 * g, 110, 0.2);
  }
}
/** techno: kick on every beat, hat between, a dry pulse of low notes, a clap on two and four. level(t): 0 to 1, open(t): how bright */
function techno(from, to, level, open = level) {
  for (let t = from, k = Math.round((from - at("war2")) / (BEAT / 4)); t < to - 0.01; t += BEAT / 4, k++) {
    const e = ((k % 16) + 16) % 16, g = level(t), o = open(t);
    if (e % 4 === 0) { drum(t, 0.85 * g, 49, 0.32); if (o > 0.5) air(t, 0.015, 5200, 2600, 0.35 * g * o, 0.001, 0.012, dry); }
    if (e % 4 === 2 && o > 0.2) air(t, 0.055, 8200, 9400, 0.17 * g * o, 0.002, 0.045, dry);
    if (o > 0.6 && e % 2 === 1) air(t, 0.03, 9000, 9800, 0.07 * g * o, 0.002, 0.025, dry);
    if (o > 0.7 && e % 8 === 4) air(t, 0.16, 1900, 1500, 0.40 * g * o, 0.002, 0.14, dry);
    if (e % 4 !== 0) saw(t, 0.11, [38, 38, 50, 38, 38, 41, 38, 50, 38, 38, 50, 45, 38, 41, 48, 50][e], 0.75 * g, 160 + 2300 * o * o + 500 * o * Math.sin(k * 0.4), 0.003, 0.05, dry);
  }
}
/** a small choir: mixed voices in harmony, a new chord every bar */
const BARS = [[62, 65, 69, 74], [58, 65, 70, 74], [60, 64, 67, 72], [57, 64, 69, 73]];
function singers(from, to, level, vowel = AH) { for (let t = from, k = 0; t < to - 0.05; t += 4 * BEAT, k++) { const len = Math.min(4 * BEAT + 0.25, to - t + 0.1); BARS[k % 4].forEach((n, i) => choir(t - 0.06, len, n, level(t) * (i === 3 ? 0.75 : 1), vowel, 0.18, 0.28)); } }
const ramp = (a, b, x, y) => (t) => x + (y - x) * Math.min(1, Math.max(0, (t - a) / (b - a)));
const chord = (t, len, notes, gain = 0.7) => notes.forEach((n) => saw(t, len, n, t > DROP ? gain * 0.5 : gain, 1700, 0.03, 0.08));
/** a railgun that fills up: a whine that climbs, a dull beat for every clamp */
function whine(from, len, level) { let p1 = 0, p2 = 0; for (let i = 0, k = Math.floor(from * RATE); i < len * RATE; i++) { const x = i / RATE, p = level(x); p1 += (T * (95 + 230 * p * p)) / RATE; p2 += (T * (380 + 1500 * p * p + 14 * Math.sin(x * 11))) / RATE; const v = ((Math.sin(p1) + 0.5 * Math.sin(p1 * 2.01) + 0.3 * Math.sin(p1 * 3)) * 0.06 + Math.sin(p2) * (0.7 + 0.3 * Math.sin(p1 / 9)) * 0.018) * (0.3 + 1.3 * p * p) * env(x, len, 0.02, 0.05); put(room, k + i, v, 0); put(wet, k + i, v * 0.4, 0); } }

// his eye opens in silence, there is only his voice. The music starts when we fall into his eye
const fall = at("close") + FALL, war = at("war2");
drum(fall, 1.3, 32, 2); drum(fall + 0.01, 0.6, 58, 0.9); saw(fall, war - fall, 26, 1.1, 500, 0.02, 0.02); techno(war - 2 * BEAT, war, ramp(fall, war, 0.2, 0.4), ramp(fall, war, 0, 0.2)); [62, 69].forEach((n) => choir(fall, war - fall, n, 0.35, AH, 0.9, 0.05));
air(fall - 0.2, war - fall + 0.2, 180, 5200, 0.4, 1.35, 0.01, dry); saw(fall, war - fall, 38, 0.8, 2400, 1.2, 0.01);
// out of the pupil: war
drum(war, 1.2, 30, 2.6); drum(war + 0.01, 0.6, 60, 1.2); air(war, 1.6, 5200, 500, 0.3, 0.004, 1.5, dry); const storm = at("war8"), last = at("war9"), out0 = at("calm"), wake0 = at("out");
// one long build-up from the first war scene to his word. It never stops
const rise = ramp(war, out0, 0.42, 0.72); battle(war, out0, 0, rise); techno(war, out0, ramp(war, out0, 0.30, 0.75), ramp(war, out0, 0.15, 0.7)); singers(war + 8 * BEAT, out0, ramp(war + 8 * BEAT, out0, 0.16, 0.46));
// out of his eye it is calm: the beat is only a pulse far behind the wall. When his ship wakes up it opens again until he speaks
techno(out0, wake0, () => 0.30, () => 0.02); singers(out0, wake0, () => 0.09, OH);
const mood = at("mood"), sad = mood + 2;
techno(wake0, mood, ramp(wake0, mood, 0.45, 0.68), ramp(wake0, mood, 0.05, 0.32)); singers(wake0, mood, ramp(wake0, mood, 0.14, 0.26), OH);
// very close, he is sad: the beat steps far back, two single voices, his heart. Then his anger climbs and the beat climbs with it
techno(mood, HUSH - 0.9, ramp(sad, HUSH - 0.9, 0.24, 0.84), ramp(sad, HUSH - 0.9, 0.0, 0.50)); singers(mood, HUSH - 0.2, ramp(sad, HUSH, 0.10, 0.44), OH);
for (const [t, len, n] of [[0.2, 1.3, 69], [1.4, 1.2, 65], [2.5, 1.9, 62]]) choir(mood + t, len, n, 0.30, OH, 0.25, 0.5);
for (const [t, g] of [[0.7, 0.45], [2, 0.45], [3.2, 0.55], [4.1, 0.65]]) heart(mood + t, g);
for (let t = HUSH - 0.9, k = 0; t < HUSH - 0.1; k++) { const u = (t - HUSH + 0.9) / 0.9; drum(t, 0.34 + 0.4 * u, 60 + 50 * u, 0.16); air(t, 0.05, 1800, 2600, 0.10 + 0.22 * u, 0.002, 0.04, dry); t += u < 0.5 ? BEAT / 4 : BEAT / 8; }
air(HUSH - 4, 3.95, 220, 6400, 0.34, 3.8, 0.03, dry); saw(HUSH - 4, 3.95, 38, 0.5, 2200, 3.8, 0.03);
// total calm: one far, deep hum of the ship, his word, and nothing else
for (let i = 0, k = Math.floor(HUSH * RATE), len = FIST; i < len * RATE; i++) { const x = i / RATE; put(room, k + i, Math.sin(T * 46 * x) * 0.012 * env(x, len, 0.5, 0.15), 0); }
for (const [name, notes] of [["war2", [38, 45]], ["war4", [38, 45, 53]], ["war5", [46, 53]], ["war6", [48, 55]], ["war7", [50, 56]], ["war8", [50, 57]], ["war9", [53, 60]]]) { const c = cut(name); drum(c.start, 0.8 * rise(c.start) + 0.1, 33, 1.4); chord(c.start, c.end - c.start, notes, 0.7 * rise(c.start)); air(c.start, 0.5, 6000, 1500, 0.14, 0.004, 0.45, dry); }
for (const [name, t] of [["war4", 0.8], ["war6", 0.25], ["war6", 0.85], ["war7", 0.3], ["war8", 0.25], ["war8", 1]]) { drum(at(name) + t, 0.9, 44, 1); air(at(name) + t, 0.9, 1800, 200, 0.35, 0.01, 0.8, dry); }
for (let i = 0; i < 9; i++) bell(at("war5") + 0.05 + i * 0.095, 91 + ((i * 7) % 11), 0.05, 0.5, 0.3 - i * 0.05); // coins
for (const t of [0.1, 0.45]) air(at("war6") + t, 0.5, 2600, 300, 0.3, 0.01, 0.4, dry); air(at("war7"), 1, 500, 3800, 0.3, 0.7, 0.1, dry);
// the big cruisers roll in: a deep rumble you feel more than hear
saw(at("war2"), 1.5, 26, 1.5, 420, 0.12, 0.3, dry); saw(at("war2"), 1.5, 33, 1.0, 520, 0.12, 0.3, dry); air(at("war2"), 1.5, 160, 420, 0.8, 0.2, 0.3, dry); drum(at("war2"), 0.8, 36, 1.4);
// his guns over the city and over the hull of the cruiser, then two fleets fire at each other
for (const t of [at("war6") + 0.2, at("war6") + 0.8, at("war7") + 0.05, at("war7") + 0.55]) { air(t, 0.3, 6800, 900, 0.45, 0.003, 0.27, dry); drum(t, 0.7, 70, 0.4); }
for (let i = 0; i < 12; i++) air(storm + 0.05 + i * 0.14, 0.11, i % 2 ? 4200 : 2800, 600, 0.28, 0.003, 0.09, dry);
air(storm, 1.75, 400, 5200, 0.22, 1.65, 0.03, dry);
// the soldier and the child: the guns of Rheez fill up
drum(last, 0.9, 30, 1.6); whine(last, 1, (x) => 0.25 + 0.6 * x); heart(last + 0.3, 0.6);
// back out of his eye: all of it is sucked away, his cockpit is quiet
const quiet = at("calm"), out = at("out"); air(quiet, 1.7, 2600, 90, 0.32, 0.01, 1.5, dry);
for (let i = 0, from = Math.floor(quiet * RATE); i < 3.2 * RATE; i++) { const x = i / RATE; put(room, from + i, Math.sin(T * 3150 * x) * 0.010 * Math.exp(-x * 1.3), 0.1); } // the ears still ring
air(quiet + 1.0, 1.1, 380, 560, 0.05, 0.8, 0.25); air(quiet + 2.2, 1.7, 480, 200, 0.11, 0.35, 1.2); heart(quiet + 0.9, 0.32); heart(quiet + 2.3, 0.26);
/** the computer comes alive: glass, and a fine spark that runs along the traces */
const alive = (t, g) => { bell(t, 81, 0.045 * g, 1.6, 0.3); bell(t + 0.11, 86, 0.035 * g, 1.6, 0.35); for (let i = 0; i < 14; i++) bell(t + 0.15 + i * 0.045, 93 + ((i * 5) % 12), 0.008 * g, 0.25, 0.5 - i * 0.07); };
// his ship wakes up: a switch for every light, a hum that rises, the rings under his claws, the target is locked
for (let i = 0; i < 9; i++) { const t = out + WAKE + i * 0.1875; claw(t, 0.16 + 0.02 * i, (i % 2 ? 1 : -1) * 0.5); bell(t, 74 + ((i * 5) % 12), 0.018, 0.5, i % 2 ? 0.4 : -0.4); }
for (let i = 0, k = Math.floor((out + WAKE) * RATE), p = 0; i < 6 * RATE; i++) { const x = i / RATE; p += (T * (58 + 52 * Math.min(1, x / 1.6))) / RATE; put(room, k + i, (Math.sin(p) + 0.4 * Math.sin(p * 2) + 0.2 * Math.sin(p * 3.01)) * 0.028 * env(x, 6, 1.2, 0.6), 0); }
for (const t of [0, 0.12]) bell(at("side") + LOCK + t, 88, 0.06, 0.5, -0.4); drum(at("side") + LOCK, 0.4, 55, 0.4); alive(at("ask") + 0.05, 0.7);
// after his word the railguns flare up at once, and the music of the war is back
const hit = at("strike") + FIST, bang = at("break") + SPLIT, name = at("title");
drum(hit, 0.4, 33, 1.6); air(hit, 0.6, 6400, 3000, 0.2, 0.005, 0.5, dry);
drum(DROP, 1.9, 31, 2.2); drum(DROP + 0.01, 1, 58, 0.9); air(DROP, 1.1, 7200, 1200, 0.4, 0.002, 1, dry); battle(DROP, name, 0.9, () => 1.05); techno(DROP, name, () => 1.15, () => 1); singers(DROP, name, () => 0.62); chord(at("gun"), at("fire") - at("gun"), [40, 47, 52], 0.5); chord(at("fire"), at("break") - at("fire"), [41, 46, 53], 0.8); chord(at("break"), SPLIT, [43, 50, 55], 0.9); chord(bang, 1.8, [38, 45, 50, 57], 0.95); chord(bang + 1.8, name - bang - 1.8, [41, 48, 53, 58], 0.9);
// the railgun fills up, and it fires
const load = at("gun"), shot = at("gun") + BLAST; whine(load, shot - load, (x) => power(x * FAST) * 0.72); CLAMPS.forEach((c, i) => drum(load + c / FAST, 0.5 + i * 0.06, 44 + i * 4, 0.25)); air(load, shot - load, 260, 6800, 0.45, shot - load - 0.06, 0.02, dry);
drum(shot, 1, 46, 1.2); drum(shot + 0.02, 0.6, 78, 0.5); air(shot, 1.3, 5200, 800, 0.34, 0.002, 1.4, dry); claw(shot, 0.9, 0);
drum(bang, 1.8, 27, 3.4); drum(bang + 0.03, 0.9, 48, 2); drum(bang + 0.12, 0.8, 36, 2.4); air(bang, 0.35, 7800, 2400, 0.6, 0.002, 0.33, dry); air(bang, 3.2, 1500, 90, 1.1, 0.004, 3, dry); air(bang + 0.05, 5, 420, 60, 0.9, 0.03, 4.6, wet); saw(bang, 2.6, 20, 1.4, 900, 0.004, 2.5, dry);
for (let i = 0; i < 26; i++) claw(bang + 0.25 + (i / 26) ** 1.6 * 2.1, 0.28 * (1 - i / 34), rnd() * 0.9);
// his name: the last hit. Then only the small voice
drum(name, 1.8, 31, 3); drum(name + 0.01, 1, 58, 1.2); for (const [n, g] of [[26, 1.5], [38, 1.1], [45, 0.8], [50, 0.7], [57, 0.4]]) saw(name, 2.2, n, g, 1500, 0.01, 2); alive(name + 1.7, 0.7); drum(name + 4.4, 0.9, 30, 1);
const silent = cuts.filter((c) => ["space", "world", "ship"].includes(c.name));
finish({ name: "trailer.wav", cuts, talk, quiet: (t) => silent.some((c) => t >= c.start - 0.004 && t < c.end - 0.004), voicesOnly: process.argv[2] });

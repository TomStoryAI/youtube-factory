// Writes out/opening.wav, the sound of the opening. Inside we hear everything, outside in space there is nothing but his voice.
import { band } from "./band.mjs";
import { CLAMPS, IN, OPEN, OUT, at, cuts, power, seconds, talk, taps } from "./opening-film.mjs";
import { RATE } from "./voices.mjs";
const { T, rnd, put, env, choir, saw, drum, bell, air, dry, room, wet, finish, OH, AH } = band(seconds);
/** when second x of a movement is heard, or nothing if we are outside then */
const heard = (move, x) => { const c = cuts.find((q) => (q.move === move || (move === "claws" && q.name.startsWith("claws"))) && x >= q.from && x < q.from + q.end - q.start); return c && c.start + x - c.from; };
// the ship from inside: a deep hum, cut off hard whenever we are outside
for (const c of cuts.filter((c) => !c.outside && !["mirror", "title"].includes(c.name))) {
  const from = c.start, len = c.end - from;
  for (let i = 0; i < len * RATE; i++) { const t = from + i / RATE; put(room, Math.floor(from * RATE) + i, (Math.sin(T * 46 * t) * 0.6 + Math.sin(T * 55.3 * t) * 0.4 + Math.sin(T * 92.5 * t) * 0.18 * (1 + 0.4 * Math.sin(t * 0.9))) * 0.036 * env(i / RATE, len, 0.02, 0.02), 0); }
  air(from, len, 190, 250, 0.022, 0.03, 0.03);
}
/** a claw on bronze: a hard tick, a short ring, a little weight */
function claw(t, gain, pan) {
  const modes = [[1870, 1, 38], [2930, 0.6, 52], [4610, 0.35, 80], [710, 0.5, 30]].map(([f, g, d]) => [f * (1 + rnd() * 0.03), g, d]); let low = 0;
  for (let i = 0, from = Math.floor(t * RATE); i < 0.35 * RATE; i++) { const x = i / RATE, n = rnd(); low += 0.2 * (n - low); let y = n * Math.exp(-x * 900) * 0.8 + low * Math.exp(-x * 60) * 0.5 + Math.sin(T * 118 * x) * Math.exp(-x * 26) * 0.7; for (const [f, g, d] of modes) y += Math.sin(T * f * x) * g * 0.22 * Math.exp(-x * d); put(dry, from + i, y * gain, pan); put(wet, from + i, y * gain * 0.3, pan); }
}
for (const [f, hit] of taps) claw(heard("claws", hit), f === 1 ? 1.7 : 1.15, (2 - f) * 0.25);
const heart = (t, g) => { drum(t, g, 40, 0.7); drum(t + 0.27, g * 0.6, 38, 0.6); };
const cut = (name) => cuts.find((c) => c.name === name);
// inside we hear the guns filling up through the hull: a whine that climbs with every clamp and never comes down
let turn1 = 0, turn2 = 0, loud = 0;
for (let i = Math.floor(at("eye") * RATE); i < Math.floor(cut("breath").end * RATE); i++) {
  const t = i / RATE, p = power(t) + 0.05 * Math.min(1, Math.max(0, (t - at("breath")) / 3)), c = cuts.find((x) => t >= x.start && t < x.end);
  turn1 += (T * (95 + 210 * p * p)) / RATE; turn2 += (T * (380 + 1250 * p * p + 14 * Math.sin(t * 11))) / RATE; loud += ((c.outside ? 0 : 1) - loud) * 0.004;
  const v = ((Math.sin(turn1) + 0.5 * Math.sin(turn1 * 2.01) + 0.3 * Math.sin(turn1 * 3)) * 0.05 + Math.sin(turn2) * (0.7 + 0.3 * Math.sin(turn1 / 9)) * 0.013) * (0.3 + 1.1 * p * p) * loud;
  put(room, i, v, 0.25 * Math.sin(t * 3)); put(wet, i, v * 0.35, 0);
}
// one low note is born with the third tap and grows with the guns; a dull beat for every clamp
const born = at("charge1"), shut = at("breath") + OUT;
saw(born, shut - born, 26, 0.95, 200, shut - born - 1, 0.6); saw(at("sight1"), shut - at("sight1"), 33, 0.6, 230, 10, 0.6); saw(at("face1"), at("face2") + 1.1 - at("face1"), 38, 0.5, 300, 4, 0.05);
CLAMPS.forEach((c, i) => { drum(c, 0.55 + i * 0.07, 36 + i, 1.3); if (!cuts.find((x) => c >= x.start && c < x.end).outside) { claw(c, 0.5, 0); drum(c, 0.4, 60, 0.6); } });
// his eye
const eye = at("eye") + OPEN - 0.4; drum(eye, 1.25, 35, 2.2); drum(eye + 0.02, 0.6, 62, 1);
// his face: low voices, they break off before "Destination?"
const face = at("face1"), back = at("face2"); [[face + 0.6, 38, OH], [face + 0.6, 50, OH], [face + 1.8, 57, OH], [back, 62, AH]].forEach(([t, n, vowel]) => choir(t, back + 1.05 - t, n, 0.5, vowel, 1, 0.12));
heart(back + 2.75, 0.45);
// he breathes in, holds it, and lets go
const br = at("breath"); heart(br + 0.05, 0.4); air(br + IN, OUT - IN - 0.25, 420, 780, 0.16, 0.7, 0.12); air(br + OUT, 2.35, 640, 220, 0.34, 0.14, 1.7);
for (let i = 0, from = Math.floor((br + OUT) * RATE); i < 2.2 * RATE; i++) { const x = i / RATE; put(room, from + i, Math.sin(T * 52 * x + 3 * Math.sin(T * 21 * x)) * 0.17 * env(x, 2.2, 0.15, 1.7), 0); }
// the guns fire: nothing. The computer talks into the silence. Then everything at once, on his name
const name = at("title"); drum(name, 1.6, 33, 2.8); drum(name + 0.02, 0.9, 58, 1.2); for (const [n, g] of [[26, 1.5], [38, 1.2], [45, 0.8], [50, 0.7]]) saw(name, 3, n, g, 1500, 0.02, 1.9);
for (const n of [50, 57, 62, 65]) choir(name - 0.1, 3.1, n, 0.75, AH, 0.05, 1.8);
// in space there is no sound; only the music may grow while the guns fill up
const silent = cuts.filter((c) => ["ship1", "ship2", "fire", "mirror", "hit", "after"].includes(c.name));
finish({ name: "opening.wav", cuts, talk, quiet: (t) => silent.some((c) => t >= c.start - 0.004 && t < c.end - 0.004), voicesOnly: process.argv[2] });

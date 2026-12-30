// Writes out/trailer.wav. Outside in space there is only his voice. The war and his shot have the music, the cockpit is quiet.
// The orchestra is real (orchestra.mjs), choir, engines and electricity are calculated (band.mjs). The melody is our own.
import { band } from "./band.mjs";
import { orchestra } from "./orchestra.mjs";
import { BEAT, BLAST, CLAMPS, DROP, FALL, FAST, SPLIT, SUN, WAKE, at, cuts, power, seconds, talk, taps } from "./trailer-film.mjs";
import { RATE } from "./voices.mjs";
const desk = band(seconds), { T, rnd, put, env, saw, drum, bell, air, choir, dry, room, wet, finish, OH, AH } = desk, { play, sample } = orchestra(desk);
const cut = (name) => cuts.find((c) => c.name === name), P = "VSCO 1 Percussion/", M = P + "varMetal/", D = P + "drums/bass/", K = "Percussion/Timpani/";
const ramp = (a, b, x, y) => (t) => x + (y - x) * Math.min(1, Math.max(0, (t - a) / (b - a)));

// ---------- his ship and his hand ----------
/** the ship from inside: a deep hum with slow beats in it */
for (const name of ["claws1", "claws2", "claws3"]) hum(cut(name).start, cut(name).end, 1, 0.02, 0.02);
hum(at("calm"), DROP, 0.9, 2.4, 0.12);
function hum(start, end, g, a, r) { const len = end - start; for (let i = 0, k = Math.floor(start * RATE); i < len * RATE; i++) { const t = start + i / RATE; put(room, k + i, (Math.sin(T * 46 * t) * 0.6 + Math.sin(T * 55.3 * t) * 0.4 + Math.sin(T * 92.5 * t) * 0.18 * (1 + 0.4 * Math.sin(t * 0.9))) * 0.034 * g * env(i / RATE, len, a, r), 0); } air(start, len, 190, 250, 0.02 * g, a, r); }
/** a heavy claw on a bronze table: the tick of the horn, the ring of the metal, the weight of the hand */
function claw(t, g, pan = 0, far = 0.25) {
  sample(M + "various/brake_mp.wav", t, { gain: 0.30 * g, speed: 0.72, len: 0.5, r: 0.45, pan, far, dark: 5200 });
  sample(M + "various/cowbell_mf_1.wav", t, { gain: 0.10 * g, speed: 1.9, len: 0.05, r: 0.045, pan, far: 0.15 });
  sample(D + "bdrum_muted_mp_1.wav", t, { gain: 0.34 * g, speed: 1.5, len: 0.35, r: 0.3, pan: pan * 0.4, far, dark: 700 });
  for (let i = 0, from = Math.floor(t * RATE); i < 0.03 * RATE; i++) { const x = i / RATE; put(dry, from + i, rnd() * Math.exp(-x * 700) * 0.42 * g, pan); }
}
claw(at("claws1") + taps[0][1], 1.0 * taps[0][2], -0.35); claw(at("claws2") + taps[1][1], taps[1][2], -0.2); claw(at("claws3") + taps[2][1], 1.1 * taps[2][2], 0);
const heart = (t, g) => { sample(D + "bdrum_muted_mp_1.wav", t, { gain: 0.5 * g, speed: 0.8, len: 0.6, r: 0.4, far: 0.2, dark: 260 }); sample(D + "bdrum_muted_mp_2.wav", t + 0.27, { gain: 0.32 * g, speed: 0.76, len: 0.6, r: 0.4, far: 0.2, dark: 240 }); };

// ---------- the orchestra ----------
const big = (t, g) => { sample(D + "bdrum_fff_1.wav", t, { gain: 0.85 * g, speed: 0.84, far: 0.45 }); sample(K + "Timpani1_Hit_v3_rr1_Sum.wav", t, { gain: 0.5 * g, far: 0.5 }); };
const kettle = (t, g, k = 0) => sample(K + `Timpani${1 + (k % 2)}_Hit_v3_rr${1 + (k % 2)}_Sum.wav`, t, { gain: 0.55 * g, far: 0.5, len: 1.2, r: 0.4 });
const crash = (t, g, speed = 1) => sample(M + "Cymbals/clash/crash_hit_fff_loose.wav", t, { gain: 0.30 * g, speed, far: 0.5 });
/** the engine of the war: low strings gallop, three strokes to every beat. up: how hard they play */
const RIDE = [0, 0, 12, 0, 0, 7, 0, 0, 12, 3, 7, 5];
function ride(from, to, root, up) {
  const step = BEAT / 3; for (let t = from, k = Math.round((from - at("fleet")) / step); t < to - 0.02; t += step, k++) {
    const e = ((k % 12) + 12) % 12, n = root(t) + RIDE[e], strong = e % 3 === 0, g = up(t) * (strong ? 1 : 0.62), soft = (Math.sin(k * 7.3) * 0.5 + 0.5) * 0.006;
    play("celloShort", t + soft, 0.4, n + 12, 0.34 * g, { force: strong ? 0.9 : 0.4, a: 0.002, r: 0.12, pan: 0.25, far: 0.4 }); play("bassShort", t + soft, 0.4, n, 0.30 * g, { force: strong ? 0.9 : 0.4, a: 0.002, r: 0.12, pan: 0.4, far: 0.35 });
    play("violaShort", t + soft, 0.3, n + 24, 0.20 * g, { force: 0.8, a: 0.002, r: 0.1, pan: 0.05, far: 0.45 }); if (up(t) > 0.8) play("violinShort", t + soft, 0.3, n + 36, 0.15 * g, { force: 0.9, a: 0.002, r: 0.1, pan: -0.4, far: 0.5 });
  }
}
/** a very light techno pulse under it: kick on the beat, hat between */
function pulse(from, to, g) { for (let t = from; t < to - 0.02; t += BEAT) { drum(t, 0.55 * g(t), 49, 0.30); air(t + BEAT / 2, 0.05, 8200, 9400, 0.10 * g(t), 0.002, 0.045, dry); } }
/** long chords: low brass under strings */
function chord(t, len, [low, ...rest], g, { a = 0.05, r = 0.35, brass = 1, force = 0.8 } = {}) {
  play("bass", t, len, low, 0.42 * g, { a, r, pan: 0.4, force }); play("cello", t, len, low + 12, 0.36 * g, { a, r, pan: 0.25, force });
  if (brass) { play("tuba", t, len, low, 0.34 * g * brass, { a, r, pan: 0.2, force }); play("trombone", t, len, low + 12, 0.30 * g * brass, { a, r, pan: 0.3, force }); }
  rest.forEach((n, i) => { play(["viola", "violin", "violin"][i % 3], t, len, n, 0.26 * g, { a, r, pan: [0.05, -0.35, -0.5][i % 3], force }); if (brass) play(["trombone", "horn", "horn"][i % 3], t, len, n, 0.22 * g * brass, { a, r, pan: [0.3, -0.2, -0.1][i % 3], force }); });
}
/** the theme of Rheez: a fifth that wants to go home and never does. [note, beats] */
const theme = (t0, notes, g, who = [["horn", 1, -0.2]], o = {}) => { let t = t0; for (const [n, b] of notes) { if (n) for (const [w, h, pan, up = 0] of who) play(w, t, b * BEAT + 0.10, n + up, 0.42 * g * h, { force: 0.95, a: 0.02, r: 0.14, pan, far: 0.55, ...o }); t += b * BEAT; } };
const singers = (t, len, notes, g, vowel = AH, a = 0.12, r = 0.3) => notes.forEach((n, i) => choir(t - 0.06, len, n, g * (i === notes.length - 1 ? 0.8 : 1), vowel, a, r));

// his eye opens in silence, there is only his voice. The music starts when we fall into his eye
const fall = at("close") + FALL, war = at("fleet"), out = at("calm");
big(fall, 0.9); chord(fall, war - fall, [26, 50, 57], 0.7, { a: 0.02, r: 0.03, brass: 0.7 }); singers(fall, war - fall, [50, 57, 62], 0.55, AH, 0.8, 0.04);
sample(M + "Cymbals/susp/susp_hit_softmall_roll2_cresc.wav", fall - 0.1, { gain: 0.35, len: war - fall + 0.1, r: 0.03 }); sample(K + "Rolls/Timpani1_Roll_v5_rr1_Sum.wav", fall, { gain: 0.4, len: war - fall, a: 0.9, r: 0.03 });
air(fall - 0.2, war - fall + 0.2, 180, 5200, 0.34, 1.35, 0.01, dry); saw(fall, war - fall, 38, 0.6, 2200, 1.2, 0.01);
// the war: ten seconds, five bars, D minor. The gallop, the horns above it, the choir
const bar = (t) => Math.floor((t - war + 0.01) / (4 * BEAT)), ROOT = [26, 22, 29, 31, 33], up = ramp(war, out, 0.75, 1.15);
ride(war, out, (t) => { const r = ROOT[Math.min(4, bar(t))]; return r < 26 ? r + 12 : r; }, up); pulse(war, out, up);
[[26, 50, 57, 62], [34, 50, 58, 65], [29, 53, 60, 69], [31, 55, 58, 70], [33, 57, 64, 73]].forEach((c, i) => { const t = war + i * 4 * BEAT; chord(t, 4 * BEAT + 0.05, c, 0.62 * up(t)); singers(t, 4 * BEAT + 0.15, c.slice(1), 0.40 * up(t)); });
theme(war, [[62, 1.5], [69, 1.5], [67, 1], [65, 1.5], [62, 0.5], [70, 2], [69, 1], [72, 1], [77, 2], [74, 2], [70, 1], [67, 1], [73, 1.5], [76, 2.4]], 0.95, [["horn", 1, -0.25], ["trombone", 0.55, 0.3, -12]]); theme(war + 16 * BEAT, [[73, 1.5], [76, 2.4]], 0.5, [["trumpet", 1, -0.05]]);
for (const c of ["fleet", "between", "skim", "clash"]) { big(at(c), 0.95); crash(at(c), 0.8); } for (let k = 0; k < 20; k++) if ([3, 6, 7, 10, 11, 14, 17, 18, 19].includes(k)) kettle(war + k * BEAT, 0.6 * up(war + k * BEAT), k); for (let k = 0; k < 9; k++) kettle(out - 1.5 + k / 6, 0.35 + k * 0.07, k);
sample(M + "Cymbals/susp/susp_hit_softmall_roll2_cresc.wav", out - 2.2, { gain: 0.45, len: 2.2, r: 0.02 });
// the ships: they roll in like thunder, guns, hits, metal
for (const [t, g] of [[war, 1], [at("between"), 0.7], [at("clash"), 0.8]]) { air(t, 1.9, 160, 420, 0.7 * g, 0.2, 0.5, dry); saw(t, 1.8, 26, 0.9 * g, 420, 0.12, 0.5, dry); }
for (let i = 0; i < 23; i++) { const t = at("between") + 0.1 + i * 0.36 + 0.05 * rnd(); if (t < out - 0.2) { air(t, 0.16, 5200, 700, 0.24, 0.003, 0.14, dry); drum(t, 0.25, 90, 0.2); } }
for (const [c, t, g] of [["between", 0.45, 1], ["between", 1.9, 1], ["between", 2.7, 0.8], ["skim", 0.35, 0.8], ["skim", 1.0, 0.9], ["clash", 0.4, 1], ["clash", 1.3, 1], ["clash", 1.9, 1.1]]) blast(at(c) + t, 0.55 * g);
function blast(t, g) { sample(D + "bdrum_fff_2.wav", t, { gain: 0.8 * g, speed: 0.6, far: 0.4 }); sample(M + "Gong/gong_smack_low_1.wav", t, { gain: 0.35 * g, speed: 0.5, far: 0.5, len: 2 }); air(t, 1.1, 2200, 160, 0.42 * g, 0.004, 1.0, dry); }
air(at("skim"), 2.0, 500, 3800, 0.26, 1.0, 0.2, dry);

// back out of his eye: all of it is sucked away. Silence. The ears still ring, he breathes
air(out, 1.5, 2600, 90, 0.26, 0.01, 1.4, dry);
for (let i = 0, from = Math.floor(out * RATE); i < 3.2 * RATE; i++) { const x = i / RATE; put(room, from + i, Math.sin(T * 3150 * x) * 0.008 * Math.exp(-x * 1.3), 0.1); }
air(out + 1.1, 1.1, 380, 560, 0.05, 0.8, 0.25); air(out + 2.4, 1.7, 480, 200, 0.10, 0.35, 1.2); heart(out + 1.0, 0.7); heart(out + 2.5, 0.55);
// his ship wakes up: every lamp is a relay and a soft glass tone, then the rings of light around his wrists
const wake = at("wake") + WAKE;
[0, 0.07, 0.58, 0.66, 1.58, 1.70].forEach((x, i) => { claw(wake + x, [0.30, 0.14, 0.24, 0.13, 0.10, 0.08][i], i % 2 ? 0.5 : -0.5, 0.5); bell(wake + x + 0.02, [74, 81, 77, 86, 81, 89][i], 0.016, 0.9, i % 2 ? 0.4 : -0.4); });
for (let i = 0, k = Math.floor(wake * RATE), p = 0, len = DROP - 2.6 - wake; i < len * RATE; i++) { const x = i / RATE; p += (T * (58 + 34 * Math.min(1, x / 2.2))) / RATE; put(room, k + i, (Math.sin(p) + 0.4 * Math.sin(p * 2) + 0.2 * Math.sin(p * 3.01)) * 0.018 * env(x, len, 1.6, 1.5), 0); }
bell(wake + 1.58, 69, 0.06, 2.6, -0.5); bell(wake + 1.62, 76, 0.05, 2.6, 0.5); air(wake + 1.5, 1.1, 900, 2600, 0.05, 0.15, 0.8);
// we glide around him: one cello far away, two voices. Nothing hurries
const turn = at("turn"), sun = at("sun");
play("cello", turn + 0.3, 3.0, 50, 0.20, { force: 0, a: 0.8, r: 0.9, pan: 0.2, far: 0.8 }); play("cello", turn + 3.3, 1.9, 57, 0.18, { force: 0, a: 0.5, r: 0.7, pan: 0.2, far: 0.8 }); play("cello", turn + 5.0, 2.6, 55, 0.18, { force: 0, a: 0.5, r: 0.9, pan: 0.2, far: 0.8 });
singers(turn + 0.6, sun - turn + 0.8, [50, 57], 0.10, OH, 2.2, 1.6); play("bass", turn + 0.3, 7.4, 26, 0.16, { force: 0, a: 1.6, r: 1.6, pan: 0.3, far: 0.8 });
// the sun reaches the asteroid: the strings open like a door, B flat, F, C. Wide, warm, sad
const light = sun + SUN - 0.7;
[[light, 1.9, [34, 58, 62, 65]], [light + 1.75, 1.6, [29, 57, 60, 69]], [light + 3.2, 2.6, [36, 55, 64, 67]]].forEach(([t, len, c], i) => { chord(t, len, c, [0.34, 0.36, 0.24][i], { a: 0.7, r: [0.6, 0.6, 1.8][i], brass: 0.35, force: 0.1 }); singers(t, len, c.slice(1), [0.16, 0.18, 0.10][i], OH, 0.8, 1.0); });
play("horn", light + 0.5, 1.2, 65, 0.16, { force: 0.1, a: 0.2, r: 0.4, pan: -0.3, far: 0.85 }); play("horn", light + 1.75, 2.2, 72, 0.17, { force: 0.1, a: 0.2, r: 1.2, pan: -0.3, far: 0.85 });
sample(M + "various/windchimes_slowAsc1.wav", light + 0.1, { gain: 0.05, len: 2.5, r: 1.2, far: 0.9 });
// the controls answer his hand
const desk1 = at("controls"); [0.5, 0.95, 1.5].forEach((x, i) => { bell(desk1 + x, [81, 84, 88][i], 0.022, 0.7, -0.3 + i * 0.3); claw(desk1 + x, 0.10, 0.2, 0.4); });
/** the computer comes alive: glass, and a fine spark that runs along the band */
const alive = (t, g) => { bell(t, 81, 0.045 * g, 1.6, 0.3); bell(t + 0.11, 86, 0.035 * g, 1.6, 0.35); for (let i = 0; i < 14; i++) bell(t + 0.15 + i * 0.045, 93 + ((i * 5) % 12), 0.008 * g, 0.25, 0.5 - i * 0.07); };
alive(at("ask") + 0.12, 0.7);
// very close: three notes of his theme, alone, and his heart
const mood = at("mood"); for (const [x, len, n] of [[0.35, 1.3, 62], [1.55, 1.2, 57], [2.6, 1.5, 53]]) play("cello", mood + x, len, n, 0.24, { force: 0, a: 0.25, r: 0.55, pan: 0.1, far: 0.75 });
for (const [x, g] of [[0.7, 0.8], [2.0, 0.8], [3.2, 0.7]]) heart(mood + x, g);
// "Violence." in total calm: only the hum of the ship

// ---------- after his word: the railguns flare up at once, and everything he holds back breaks loose ----------
const shot = DROP + BLAST, bang = at("break") + SPLIT, name = at("title");
big(DROP, 1.25); crash(DROP, 1.1, 0.8); drum(DROP, 1.5, 31, 2.2); drum(DROP + 0.01, 0.7, 58, 0.9); air(DROP, 1.1, 7200, 1200, 0.32, 0.002, 1, dry);
const ROOT2 = [26, 26, 34, 29, 31, 33], beat2 = (t) => (t - DROP) / BEAT;
ride(DROP, name - 0.4, (t) => ROOT2[Math.min(5, Math.floor(beat2(t) / 2 + 0.01))], () => 1.2); pulse(DROP, name - 0.1, () => 1.25);
[[26, 50, 57, 62], [26, 50, 57, 65], [34, 53, 58, 65], [29, 53, 60, 69], [31, 55, 58, 70], [33, 57, 64, 69]].forEach((c, i) => { const t = DROP + i * 2 * BEAT; chord(t, 2 * BEAT + 0.06, c, 0.80, { a: 0.012, r: 0.16, force: 1 }); singers(t, 2 * BEAT + 0.12, c.slice(1), 0.56); big(t, 0.9); kettle(t + BEAT * 1.5, 0.7, i); if (i % 2 === 0) crash(t, 0.8); });
theme(DROP, [[62, 1], [69, 2], [67, 0.5], [65, 0.5], [70, 2], [69, 1], [72, 1], [74, 2], [73, 1], [76, 0.9]], 1.15, [["horn", 1, -0.25], ["trumpet", 0.5, -0.05], ["trombone", 0.7, 0.3, -12]]);
/** a railgun that fills up: a whine that climbs */
function whine(from, len, level) { let p1 = 0, p2 = 0; for (let i = 0, k = Math.floor(from * RATE); i < len * RATE; i++) { const x = i / RATE, p = level(x); p1 += (T * (95 + 230 * p * p)) / RATE; p2 += (T * (380 + 1500 * p * p + 14 * Math.sin(x * 11))) / RATE; const v = ((Math.sin(p1) + 0.5 * Math.sin(p1 * 2.01) + 0.3 * Math.sin(p1 * 3)) * 0.06 + Math.sin(p2) * (0.7 + 0.3 * Math.sin(p1 / 9)) * 0.018) * (0.3 + 1.3 * p * p) * env(x, len, 0.02, 0.05); put(room, k + i, v, 0); put(wet, k + i, v * 0.4, 0); } }
whine(DROP, BLAST, (x) => power(x * FAST) * 0.72); CLAMPS.forEach((c, i) => sample(M + "various/brake_fff.wav", DROP + c / FAST, { gain: 0.10 + i * 0.015, speed: 0.5 + i * 0.03, len: 0.2, r: 0.15, pan: i % 2 ? 0.5 : -0.5 }));
sample(D + "bdrum_special_sidehit.wav", shot, { gain: 0.9, speed: 0.7 }); sample(M + "various/brake_fff_2.wav", shot, { gain: 0.35, speed: 0.35, far: 0.5 }); drum(shot, 0.9, 46, 1.2); air(shot, 1.3, 6200, 800, 0.36, 0.002, 1.3, dry);
// the asteroid bursts: a crack, a floor that drops away, then a rain of stone
blast(bang, 1.6); sample(M + "Gong/gong_hit_fff.wav", bang, { gain: 0.6, speed: 0.42, far: 0.6, len: 5, r: 2 }); drum(bang, 1.5, 27, 3.4); drum(bang + 0.12, 0.7, 36, 2.4); air(bang, 0.35, 7800, 2400, 0.5, 0.002, 0.33, dry); air(bang, 3.4, 1500, 90, 0.85, 0.004, 3.2, dry); air(bang + 0.05, 5, 420, 60, 0.7, 0.03, 4.6, wet); saw(bang, 2.6, 20, 1.2, 900, 0.004, 2.5, dry);
for (let i = 0; i < 26; i++) claw(bang + 0.3 + (i / 26) ** 1.4 * 3.2, 0.20 * (1 - i / 32), rnd() * 0.9, 0.6);
sample(K + "Rolls/Timpani1_Roll_v5_rr1_Sum.wav", name - 1.4, { gain: 0.5, len: 1.35, a: 0.8, r: 0.03 });
// his name: the last hit, an open fifth. Then only the small voice
big(name, 1.4); crash(name, 1.2, 0.7); sample(M + "Gong/gong_hit_ff.wav", name, { gain: 0.4, speed: 0.6, far: 0.7, len: 5, r: 3 }); drum(name, 1.4, 31, 3);
chord(name, 2.6, [26, 50, 57, 62], 0.85, { a: 0.012, r: 2.1, force: 1 }); play("horn", name, 2.6, 69, 0.38, { force: 1, a: 0.02, r: 2.1, pan: -0.25 }); singers(name, 2.6, [50, 57, 62, 69], 0.5, AH, 0.1, 1.9);
alive(name + 1.95, 0.7); play("cello", name + 3.9, 1.8, 38, 0.2, { force: 0, a: 0.5, r: 1.1, far: 0.8 }); heart(name + 4.7, 0.8);
const silent = cuts.filter((c) => ["space", "world", "ship"].includes(c.name));
finish({ name: "trailer.wav", cuts, talk, quiet: (t) => silent.some((c) => t >= c.start - 0.004 && t < c.end - 0.004), voicesOnly: process.argv[2], limit: true, music: (t) => (t >= DROP ? 0.58 : t >= at("calm") + 0.3 ? 1.35 : t >= at("fleet") ? 0.44 : t >= at("claws1") && t < at("close") ? 2.2 : 0.8) });

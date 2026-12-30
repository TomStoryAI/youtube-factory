// Writes out/trailer.wav. Outside in space there is only his voice. The war and his shot have the music, the cockpit is quiet.
// The orchestra is real (orchestra.mjs). Guns, engines and explosions are recordings of the Sonniss GDC 2026 bundle: free inside films, never to be put into this repo.
// Monks (monks.mjs), techno (techno.mjs) and the big choir (band.mjs) are calculated. The melody is our own.
import { readdirSync } from "node:fs";
import path from "node:path";
import { band } from "./band.mjs";
import { monks } from "./monks.mjs";
import { orchestra } from "./orchestra.mjs";
import { techno } from "./techno.mjs";
import { BEAT, BURST, DROP, FALL, HITS, SHOTS, SUN, WAKE, at, cuts, seconds, talk, taps } from "./trailer-film.mjs";
import { RATE } from "./voices.mjs";
const desk = band(seconds), { T, rnd, put, env, saw, drum, bell, air, choir, dry, room, wet, finish, OH, AH } = desk, { play, sample } = orchestra(desk);
const cut = (name) => cuts.find((c) => c.name === name), P = "VSCO 1 Percussion/", M = P + "varMetal/", D = P + "drums/bass/", K = "Percussion/Timpani/";
const ramp = (a, b, x, y) => (t) => x + (y - x) * Math.min(1, Math.max(0, (t - a) / (b - a)));

/** the recordings of the war go straight to the ear, past the music */
const FX = process.env.SOUNDS ?? "C:/Programmierung/wan/download-sonniss/sounds", files = readdirSync(FX), near = orchestra({ put, dry: room, wet: room }), hall = orchestra(desk);
const fx = (start, t, o = {}) => { const f = files.find((n) => n.startsWith(start)); if (!f) throw new Error(`no recording ${start}`); near.sample(path.join(FX, f), t, { far: 0, ...o }); if (o.echo) hall.sample(path.join(FX, f), t, { ...o, gain: o.gain * o.echo, far: 1 }); };

// ---------- his ship and his hand ----------
/** the ship from inside: a deep hum with slow beats in it */
for (const name of ["claws1", "claws2", "claws3"]) hum(cut(name).start, cut(name).end, 1, 0.02, 0.02);
hum(at("calm"), DROP, 0.9, 2.4, 0.12);
function hum(start, end, g, a, r) { const len = end - start; for (let i = 0, k = Math.floor(start * RATE); i < len * RATE; i++) { const t = start + i / RATE; put(room, k + i, (Math.sin(T * 46 * t) * 0.6 + Math.sin(T * 55.3 * t) * 0.4 + Math.sin(T * 92.5 * t) * 0.18 * (1 + 0.4 * Math.sin(t * 0.9))) * 0.034 * g * env(i / RATE, len, a, r), 0); } air(start, len, 190, 250, 0.02 * g, a, r); }
for (const name of ["claws1", "claws2", "claws3"]) fx("Roomtone Space Ship", cut(name).start, { gain: 0.05, cue: 20, len: cut(name).end - cut(name).start, a: 0.02, r: 0.02 });
fx("Roomtone Space Ship", at("calm") + 0.4, { gain: 0.10, cue: 10, len: DROP - at("calm") - 0.42, a: 2.5, r: 0.1 }); // the calm: real air of a real room
/** a heavy claw on a bronze table: the tick of the horn, the ring of the metal, the weight of the hand */
function claw(t, g, pan = 0, far = 0.25) {
  sample(M + "various/brake_mp.wav", t, { gain: 0.30 * g, speed: 0.72, len: 0.5, r: 0.45, pan, far, dark: 5200 });
  sample(M + "various/cowbell_mf_1.wav", t, { gain: 0.10 * g, speed: 1.9, len: 0.05, r: 0.045, pan, far: 0.15 });
  sample(D + "bdrum_muted_mp_1.wav", t, { gain: 0.34 * g, speed: 1.5, len: 0.35, r: 0.3, pan: pan * 0.4, far, dark: 700 });
  for (let i = 0, from = Math.floor(t * RATE); i < 0.03 * RATE; i++) { const x = i / RATE; put(dry, from + i, rnd() * Math.exp(-x * 700) * 0.42 * g, pan); }
}
claw(at("claws1") + taps[0][1], 1.0 * taps[0][2], -0.35); claw(at("claws2") + taps[1][1], taps[1][2], -0.2); claw(at("claws3") + taps[2][1], 1.1 * taps[2][2], 0);
// five monks far away, under his voice. Every claw that strikes cuts them off. After the third they never come back
const clank = taps.map(([name, x]) => at(name) + x);
monks(desk, room, [
  { from: 0.15, stop: clank[0], drone: [38, 45], melody: [[50, 1.7], [53, 0.9], [51, 0.8], [50, 3]] },
  { from: at("world") + 0.15, stop: clank[1], drone: [38, 45], melody: [[50, 1.1], [55, 1.3], [53, 0.8], [51, 0.8], [50, 3]] },
  { from: at("ship") + 0.15, stop: clank[2], drone: [38, 45], melody: [[50, 0.9], [53, 0.8], [57, 1.7], [55, 0.8], [53, 0.7], [51, 0.7], [50, 3]] },
], 0.13);
const heart = (t, g) => { sample(D + "bdrum_muted_mp_1.wav", t, { gain: 0.5 * g, speed: 0.8, len: 0.6, r: 0.4, far: 0.2, dark: 260 }); sample(D + "bdrum_muted_mp_2.wav", t + 0.27, { gain: 0.32 * g, speed: 0.76, len: 0.6, r: 0.4, far: 0.2, dark: 240 }); };

// ---------- the orchestra ----------
const big = (t, g) => { sample(D + "bdrum_fff_1.wav", t, { gain: 0.85 * g, speed: 0.84, far: 0.45 }); sample(K + "Timpani1_Hit_v3_rr1_Sum.wav", t, { gain: 0.5 * g, far: 0.5 }); };
const kettle = (t, g, k = 0) => sample(K + `Timpani${1 + (k % 2)}_Hit_v3_rr${1 + (k % 2)}_Sum.wav`, t, { gain: 0.55 * g, far: 0.5, len: 1.2, r: 0.4 });
const crash = (t, g, speed = 1) => sample(M + "Cymbals/clash/crash_hit_fff_loose.wav", t, { gain: 0.30 * g, speed, far: 0.5 });
/** the strings run in sixteenths with the machine */
const RUN = [0, 12, 7, 12, 0, 12, 8, 7];
function run(from, beats, root, g) { for (let k = 0; k < beats * 4; k++) { const t = from + (k * BEAT) / 4, n = root(k / 4) + RUN[k % 8], strong = k % 4 === 0, v = g * (strong ? 1 : 0.6); play("celloShort", t, 0.3, n + 12, 0.30 * v, { force: strong ? 0.9 : 0.5, a: 0.002, r: 0.1, pan: 0.25, far: 0.4 }); play("violaShort", t, 0.25, n + 24, 0.18 * v, { force: 0.8, a: 0.002, r: 0.1, pan: -0.2, far: 0.45 }); } }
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
// ---------- the war: 22 beats of cold, fast space techno. Horns and choir stand far above it ----------
const bar = (b) => Math.min(5, Math.floor(b / 4 + 0.01)), ROOT = [26, 26, 34, 31, 29, 33], beats = Math.round((out - war) / BEAT), wt = (b) => war + b * BEAT, wild = (b) => 0.6 + 0.6 * Math.min(1, b / 14);
techno(desk, room, { from: war, to: out, beat: BEAT, root: (b) => ROOT[bar(b)], up: wild, rest: (b) => b >= beats - 1, gain: 0.62, stabs: [[0, [62, 65, 69], 1], [3, [62, 65, 69], 0.8], [8, [58, 62, 65], 1], [11, [58, 62, 65], 0.8], [14, [58, 62, 67], 1], [16, [57, 60, 65], 1], [19, [57, 61, 64], 1]] });
run(war, beats, (b) => (ROOT[bar(b)] < 27 ? 38 : ROOT[bar(b)]) - 12 + (ROOT[bar(b)] < 27 ? 0 : 0), 0.8);
[[26, 50, 57, 62], [26, 50, 57, 65], [34, 50, 58, 65], [31, 55, 58, 70], [29, 53, 60, 69], [33, 57, 64, 73]].forEach((c, i) => { const len = (i === 5 ? 2 : 4) * BEAT; chord(wt(i * 4), len + 0.05, c, 0.55 * wild(i * 4)); singers(wt(i * 4), len + 0.15, c.slice(1), 0.42 * wild(i * 4)); });
theme(war, [[62, 2], [69, 4], [67, 1], [65, 1], [70, 3], [69, 1], [67, 2], [65, 1], [67, 1], [69, 3], [72, 1], [73, 1.9]], 0.95, [["horn", 1, -0.25], ["trombone", 0.55, 0.3, -12]]);
fx("DSGNBram____Cinematic Horn Braam_ Epic_ Cinematic_ Dark_ Instrument_ Huge-67", war, { gain: 0.36, cue: 5.2, len: 2.6, r: 1.0 }); fx("DSGNBram____Cinematic Horn Braam_ Epic_ Cinematic_ Dark_ Instrument_ Huge-67", wt(16), { gain: 0.26, cue: 5.2, speed: 1.189, len: 2.2, r: 0.8 });
fx("EffectiveTrailer_Booms_Vol2_214", war, { gain: 0.50, len: 2.4, r: 1.2 });
/** an explosion recorded close by, made as big as a ship: crack, body, floor */
const BANGS = [9.05, 8.0, 11.08, 5.5, 4.32, 10.05]; let bangs = 0;
function boom(t, g, pan = 0, slow = 0.62) { const cue = BANGS[bangs++ % BANGS.length]; fx("13 Fireworks_powerful", t, { gain: 0.62 * g, cue, speed: slow, len: 1.3, r: 0.8, pan, echo: 0.5 }); fx("13 Fireworks_powerful", t, { gain: 0.40 * g, cue, speed: slow * 0.5, len: 1.8, r: 1.2, dark: 900 }); fx("EXPLDsgn_Explosion Small", t, { gain: 0.34 * g, speed: 0.7, len: 1.6, r: 0.9, dark: 3000 }); fx("EffectiveTrailer_Booms_Vol2_075", t, { gain: 0.34 * g, len: 1.1, r: 0.7 }); }
/** a heavy gun: metal kicks back, the shot cracks, a spark of electricity flies after it */
function cannon(t, g, pan = 0, speed = 1) { fx("METLImpt_METAL SWING HIT", t, { gain: 0.36 * g, cue: 0.36, speed: 0.72 * speed, len: 0.5, r: 0.35, pan }); fx("13 Fireworks_powerful", t, { gain: 0.50 * g, cue: 9.05, speed: 1.05 * speed, len: 0.32, r: 0.2, pan, echo: 0.35 }); fx("ELECArc_ArcDesign15", t, { gain: 0.20 * g, speed: 0.62 * speed, len: 0.45, r: 0.3, pan: -pan, dark: 7000 }); fx("EffectiveTrailer_Booms_Vol2_075", t, { gain: 0.26 * g, speed: 1.4, len: 0.4, r: 0.25 }); }
/** a light gun, a burst of fast shots */
const burst = (t, n, g, pan) => { for (let i = 0; i < n; i++) { const x = t + (i * BEAT) / 4; fx("ELECArc_ArcDesign15", x, { gain: 0.17 * g, speed: 0.85 + 0.12 * (i % 3), len: 0.16, r: 0.11, pan, dark: 8000 }); fx("13 Fireworks_powerful", x, { gain: 0.22 * g, cue: 8.0, speed: 1.5, len: 0.14, r: 0.1, pan }); } };
/** a jet rushes past the ear from one side to the other */
const flyby = (t, g, pan = 0, speed = 0.62) => { fx("VEHBy_Kawasaki", t - 0.55, { gain: 0.42 * g, cue: 5.35 - 0.55 * speed, speed, len: 1.6, a: 0.25, r: 0.8, pan, dark: 5200, echo: 0.3 }); fx("AEROJet_Blast Off", t - 0.6, { gain: 0.46 * g, cue: 7.1 - 0.6 * 0.9, speed: 0.9, len: 1.9, a: 0.35, r: 1.0, pan: -pan }); fx("WINDDsgn_Wind", t - 0.35, { gain: 0.20 * g, speed: 0.8, len: 1.0, r: 0.3, pan }); };
for (const [name, b, g] of HITS) name === "tower" ? cannon(at(name) + b * BEAT, 1.15 * g, b % 2 ? 0.35 : -0.2, 0.78) : boom(at(name) + b * BEAT, 0.85 * g, ((b * 7) % 3) * 0.3 - 0.3);
flyby(at("fleet") + 1.0, 0.7, -0.5); flyby(at("dog") + 1.25, 1.1, 0.6); flyby(at("tower") + 0.55, 1.0, -0.6, 0.72); flyby(at("between") + 0.5, 0.8, 0.4, 0.7); flyby(at("hunt") + 0.6, 0.9, -0.3, 0.8); flyby(at("clash") + 0.7, 0.9, 0.5);
burst(at("dog") + BEAT * 0.5, 4, 1, 0.5); burst(at("dog") + BEAT * 2, 6, 1, -0.4); burst(at("between") + BEAT, 5, 0.9, 0.3); burst(at("hunt") + BEAT * 0.25, 4, 1.1, 0); burst(at("hunt") + BEAT * 1.5, 6, 1.1, 0.1); burst(at("clash") + BEAT * 0.5, 4, 0.9, -0.5);
fx("Woosh Debris", at("hunt") + BEAT * 3, { gain: 0.4, speed: 0.8 }); fx("EffectiveTrailer_Alarms_Vol2_WholeNotes_011", wt(8), { gain: 0.10, cue: 14.4, len: 3, r: 1 });
sample(M + "Cymbals/susp/susp_hit_softmall_roll2_cresc.wav", out - 2.2, { gain: 0.45, len: 2.2, r: 0.02 }); for (let k = 0; k < 8; k++) kettle(out - 2 * BEAT + (k * BEAT) / 4, 0.4 + k * 0.07, k);

// back out of his eye: all of it is sucked away. Silence. The ears still ring. He mourns: only his heart, then one cello
air(out, 1.5, 2600, 90, 0.20, 0.01, 1.4, dry);
for (let i = 0, from = Math.floor(out * RATE); i < 3.2 * RATE; i++) { const x = i / RATE; put(room, from + i, Math.sin(T * 3150 * x) * 0.008 * Math.exp(-x * 1.3), 0.1); }
heart(out + 1.3, 0.6); heart(out + 2.9, 0.5); play("cello", out + 2.0, 2.0, 57, 0.13, { force: 0, a: 0.7, r: 0.8, pan: 0.15, far: 0.85 }); play("cello", out + 3.7, 2.4, 53, 0.13, { force: 0, a: 0.6, r: 1.3, pan: 0.15, far: 0.85 });
// his ship wakes up: every lamp is a relay and a soft glass tone, then the rings of light around his wrists
const wake = at("wake") + WAKE; [0, 0.58, 1.58].forEach((x, i) => { fx("MECHLtch_Click Deep", wake + x, { gain: 0.16, pan: i % 2 ? 0.4 : -0.4, echo: 0.6 }); fx("MECHClik_USA", wake + x + 0.07, { gain: 0.07, pan: i % 2 ? 0.5 : -0.5, echo: 0.5 }); });
[0, 0.07, 0.58, 0.66, 1.58, 1.70].forEach((x, i) => { claw(wake + x, [0.30, 0.14, 0.24, 0.13, 0.10, 0.08][i], i % 2 ? 0.5 : -0.5, 0.5); bell(wake + x + 0.02, [74, 81, 77, 86, 81, 89][i], 0.016, 0.9, i % 2 ? 0.4 : -0.4); });
for (let i = 0, k = Math.floor(wake * RATE), p = 0, len = DROP - 2.6 - wake; i < len * RATE; i++) { const x = i / RATE; p += (T * (58 + 34 * Math.min(1, x / 2.2))) / RATE; put(room, k + i, (Math.sin(p) + 0.4 * Math.sin(p * 2) + 0.2 * Math.sin(p * 3.01)) * 0.018 * env(x, len, 1.6, 1.5), 0); }
bell(wake + 1.58, 69, 0.06, 2.6, -0.5); bell(wake + 1.62, 76, 0.05, 2.6, 0.5); air(wake + 1.5, 1.1, 900, 2600, 0.05, 0.15, 0.8);
// we glide around him: one cello far away, two voices. Nothing hurries
const turn = at("turn"), sun = at("sun");
play("cello", turn + 0.3, 3.0, 50, 0.20, { force: 0, a: 0.8, r: 0.9, pan: 0.2, far: 0.8 }); play("cello", turn + 3.3, 1.9, 57, 0.18, { force: 0, a: 0.5, r: 0.7, pan: 0.2, far: 0.8 }); 
singers(turn + 0.6, sun - turn + 0.8, [50, 57], 0.10, OH, 2.2, 1.6); play("bass", turn + 0.3, 5.9, 26, 0.16, { force: 0, a: 1.6, r: 1.6, pan: 0.3, far: 0.8 });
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

// ---------- after his word: both guns flare up at once, the ship fires, the asteroid bursts, he flies right through it ----------
const bang = DROP + BURST * BEAT, name = at("title"), dt = (b) => DROP + b * BEAT, long = Math.round((name - DROP) / BEAT), ROOT2 = [26, 26, 34, 29], back2 = (b) => ROOT2[Math.min(3, Math.floor(b / 4 + 0.01))];
big(DROP, 1.1); crash(DROP, 1.0, 0.8); fx("EffectiveTrailer_Booms_Vol2_011", DROP, { gain: 0.6, len: 3, r: 1.5 }); fx("DSGNBram____Cinematic Horn Braam_ Epic_ Cinematic_ Dark_ Instrument_ Huge-32", DROP, { gain: 0.42, cue: 6.9, len: 2.4, r: 0.9 });
techno(desk, room, { from: DROP, to: name - 1.25 * BEAT, beat: BEAT, root: back2, up: () => 1.2, gain: 0.58, stabs: [[0, [62, 65, 69], 1.1], [3, [62, 65, 69], 0.9], [5.5, [62, 65, 70], 1.1], [8, [58, 62, 65], 1.1], [11, [58, 62, 65], 0.9], [12, [57, 60, 65], 1.1]] });
run(DROP, long - 1.5, (b) => (back2(b) < 27 ? 26 : back2(b) - 12), 1);
[[26, 50, 57, 62], [26, 50, 57, 65], [34, 53, 58, 65], [29, 53, 60, 69]].forEach((c, i) => { const len = (i === 3 ? 1.7 : 4) * BEAT; chord(dt(i * 4), len + 0.06, c, 0.74, { a: 0.012, r: 0.2, force: 1 }); singers(dt(i * 4), len + 0.12, c.slice(1), 0.55); big(dt(i * 4), 0.7); });
theme(DROP, [[62, 1], [69, 3], [67, 0.75], [65, 0.75], [70, 2.5], [69, 1], [72, 1], [74, 2.5], [72, 1]], 1.1, [["horn", 1, -0.25], ["trumpet", 0.5, -0.05], ["trombone", 0.7, 0.3, -12]]);
SHOTS.forEach((b, i) => cannon(dt(b), i ? 0.95 : 1.4, i % 2 ? 0.45 : -0.45, 0.9)); fx("ELECArc_ArcPowerUp", DROP, { gain: 0.10, cue: 3.6, len: 1.7, r: 0.3 });
// it bursts: thunder that struck right beside the microphone, stone, fire. Then the fire roars past both ears
boom(bang, 1.35, 0, 0.5); fx("STORM_Texas", bang, { gain: 0.55, cue: 3.28, speed: 0.72, len: 3.4, r: 2, echo: 0.4 }); fx("EffectiveTrailer_Booms_Vol2_214", bang, { gain: 0.62, len: 3.4, r: 2 }); fx("ICEBrk_Skill", bang, { gain: 0.34, speed: 0.55 }); fx("Woosh Debris", bang + 0.1, { gain: 0.42, speed: 0.7 }); sample(M + "Gong/gong_hit_fff.wav", bang, { gain: 0.4, speed: 0.42, far: 0.6, len: 4, r: 2 });
const into = at("break"); fx("FIREWhsh_Whoosh Fire", into + 0.9, { gain: 0.55, speed: 0.75, echo: 0.3 }); flyby(into + 0.7, 0.8, 0.5); flyby(into + 2.0, 1.1, -0.4, 0.55); fx("METLMisc_Metal_ Slow Whoosh", into + 1.2, { gain: 0.32, speed: 0.6, pan: -0.6 }); fx("METLMisc_Metal_ Slow Whoosh", into + 1.9, { gain: 0.32, speed: 0.5, pan: 0.6 });
[[0.5, -0.7], [0.95, 0.6], [1.35, -0.4], [1.7, 0.7], [2.1, -0.6], [2.45, 0.4]].forEach(([x, pan], i) => { boom(into + x, 0.42, pan, 0.7 + (i % 3) * 0.1); }); fx("AEROJet_Unidentified", into + 0.4, { gain: 0.34, cue: 22.5, len: name - into - 0.6, a: 1.2, r: 0.3 });
// everything is pulled into one point, half a breath of nothing
fx("Transition Braam Slow", name - 2.5, { gain: 0.30, len: 2.3, r: 0.05 }); sample(M + "Cymbals/susp/susp_hit_softmall_roll2_cresc.wav", name - 2.3, { gain: 0.5, len: 2.15, r: 0.03 });
// his name: the last hit, an open fifth. Then only the small voice
fx("EffectiveTrailer_Booms_Vol2_011", name, { gain: 0.75, len: 5.4, r: 3 }); fx("DSGNBram____Cinematic Horn Braam_ Epic_ Cinematic_ Dark_ Instrument_ Huge-32", name, { gain: 0.30, cue: 6.9, speed: 0.89, len: 3.2, r: 2 }); big(name, 1.4); crash(name, 1.2, 0.7); sample(M + "Gong/gong_hit_ff.wav", name, { gain: 0.4, speed: 0.6, far: 0.7, len: 5, r: 3 }); drum(name, 1.4, 31, 3);
chord(name, 2.6, [26, 50, 57, 62], 0.85, { a: 0.012, r: 2.1, force: 1 }); play("horn", name, 2.6, 69, 0.38, { force: 1, a: 0.02, r: 2.1, pan: -0.25 }); singers(name, 2.6, [50, 57, 62, 69], 0.5, AH, 0.1, 1.9);
alive(name + 1.95, 0.7); play("cello", name + 3.9, 1.8, 38, 0.2, { force: 0, a: 0.5, r: 1.1, far: 0.8 }); heart(name + 4.7, 0.8);
finish({ name: "trailer.wav", cuts, talk, voicesOnly: process.argv[2], limit: true, music: (t) => (t >= DROP ? 0.40 : t >= at("calm") + 0.3 ? 1.35 : t >= at("fleet") ? 0.36 : t < at("close") ? 2.2 : 0.8) });

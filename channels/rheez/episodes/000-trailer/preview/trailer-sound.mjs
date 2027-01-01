// Writes out/trailer.wav. Outside in space there is only his voice. The war and his shot have the music, the cockpit is quiet.
// The techno, the monks and the lasers, guns, engines and explosions on top are made with ElevenLabs for this film (ELEVEN=folder, never in this repo).
// Under them: recordings of the Sonniss GDC 2026 bundle (free inside films, never to be put into this repo) and a real orchestra (orchestra.mjs). The melody is our own.
import { readdirSync } from "node:fs";
import path from "node:path";
import { band } from "./band.mjs";
import { orchestra } from "./orchestra.mjs";
import { BEAMS, BEAT, BREATH, BURN, BURST, DROP, FALL, FULL, HITS, QUIET, WAKES, at, cuts, seconds, talk, taps } from "./trailer-film.mjs";
import { RATE } from "./voices.mjs";
const desk = band(seconds), { T, rnd, put, env, saw, drum, bell, air, choir, dry, room, wet, finish, OH, AH } = desk, { play, sample } = orchestra(desk);
const cut = (name) => cuts.find((c) => c.name === name), P = "VSCO 1 Percussion/", M = P + "varMetal/", D = P + "drums/bass/", K = "Percussion/Timpani/";
const ramp = (a, b, x, y) => (t) => x + (y - x) * Math.min(1, Math.max(0, (t - a) / (b - a)));

/** the recordings of the war go straight to the ear, past the music */
/** for measuring: MUSIC=0 leaves voice and effects, NOISE=0 leaves voice and music */
const MUSIC = Number(process.env.MUSIC ?? 1), NOISE = Number(process.env.NOISE ?? 1);
/** in the two fast parts the effects make room, so the machine and the orchestra come through */
const space = (t) => NOISE * ((t >= at("fleet") - 0.01 && t < at("calm")) || (t >= DROP - 0.01 && t < at("title") - 0.01) ? 0.90 : 1);
const FX = process.env.SOUNDS ?? "C:/Programmierung/wan/download-sonniss/sounds", files = readdirSync(FX), near = orchestra({ put, dry: room, wet: room }), hall = orchestra(desk);
const fx = (start, t, o = {}) => { const f = files.find((n) => n.startsWith(start)); if (!f) throw new Error(`no recording ${start}`); o = { ...o, gain: o.gain * space(t) }; near.sample(path.join(FX, f), t, { far: 0, ...o }); if (o.echo) hall.sample(path.join(FX, f), t, { ...o, gain: o.gain * o.echo, far: 1 }); };

/** the takes made for this film. What is short and hard gets its own room */
const TAKES = process.env.ELEVEN ?? "C:/Programmierung/wan/eleven18", el = (name, t, o = {}) => { const file = path.join(TAKES, name + ".wav"); o = { ...o, gain: o.gain * (o.music ?? space(t)) }; near.sample(file, t, { far: 0, ...o }); if (o.echo) hall.sample(file, t, { ...o, gain: o.gain * o.echo, far: 1 }); };
/** the machine: a take from its second cue on, exactly on the beat. All of them run at 128 */
const machine = (name, t, len, cue, gain, o = {}) => el(name, t, { gain: gain * 1.20, music: MUSIC, cue, len, a: 0.003, r: 0.02, ...o });

// ---------- his ship and his hand ----------
/** the ship from inside: a deep hum with slow beats in it */
for (const name of ["claws1", "claws2", "claws3"]) hum(cut(name).start, cut(name).end, 1, 0.02, 0.02);
hum(at("calm") + WAKES.guns * BEAT, at("split"), 0.5, 1.8, 0.12); hum(at("split") - 0.1, at("split") + QUIET, 0.9, 0.12, 0.5); // outside there is nothing
 hum(at("split") + QUIET - 0.6, DROP, 0.16, 0.6, 0.06); // nearly nothing is left under his word
function hum(start, end, g, a, r) { const len = end - start; for (let i = 0, k = Math.floor(start * RATE); i < len * RATE; i++) { const t = start + i / RATE; put(room, k + i, (Math.sin(T * 46 * t) * 0.6 + Math.sin(T * 55.3 * t) * 0.4 + Math.sin(T * 92.5 * t) * 0.18 * (1 + 0.4 * Math.sin(t * 0.9))) * 0.034 * g * env(i / RATE, len, a, r), 0); } air(start, len, 190, 250, 0.02 * g, a, r); }
for (const name of ["claws1", "claws2", "claws3"]) fx("Roomtone Space Ship", cut(name).start, { gain: 0.05, cue: 20, len: cut(name).end - cut(name).start, a: 0.02, r: 0.02 });
fx("Roomtone Space Ship", at("calm") + 3.0, { gain: 0.12, cue: 10, len: 24 * BEAT - 3.0, a: 0.6, r: 0.1 }); fx("Roomtone Space Ship", at("split") - 0.1, { gain: 0.12, cue: 14, len: QUIET, a: 0.1, r: 0.8 }); // the calm: real air of a real room
/** a heavy claw on a bronze table: the tick of the horn, the ring of the metal, the weight of the hand */
function claw(t, g, pan = 0, far = 0.25) {
  sample(M + "various/brake_mp.wav", t, { gain: 0.30 * g, speed: 0.72, len: 0.5, r: 0.45, pan, far, dark: 5200 });
  sample(M + "various/cowbell_mf_1.wav", t, { gain: 0.10 * g, speed: 1.9, len: 0.05, r: 0.045, pan, far: 0.15 });
  sample(D + "bdrum_muted_mp_1.wav", t, { gain: 0.34 * g, speed: 1.5, len: 0.35, r: 0.3, pan: pan * 0.4, far, dark: 700 });
  for (let i = 0, from = Math.floor(t * RATE); i < 0.03 * RATE; i++) { const x = i / RATE; put(dry, from + i, rnd() * Math.exp(-x * 700) * 0.42 * g, pan); }
}
/** one single claw falls, one single clank. Every time another one, a little deeper */
taps.forEach(([name, x, hard], i) => { const t = at(name) + x; claw(t, [1.15, 1.2, 1.3][i] * hard, [-0.35, -0.05, 0.25][i]); sample(M + "various/brake_mp.wav", t, { gain: 0.16 * hard, speed: [0.55, 0.5, 0.45][i], len: 1.1, r: 1.0, pan: [-0.35, -0.05, 0.25][i], far: 0.6, dark: 3000 }); });
// the monks far away, under his voice. The first two claws cut them off. Over the ship no new singing starts: the low music from the beginning goes on.
// The third claw strikes alone, the music breathes in again and goes on right until he says that he has to look even deeper
const clank = taps.map(([name, x]) => at(name) + x), LOW = 2 ** (-2 / 12);
[[0.1, clank[0], 1.0], [at("world") + 0.1, clank[1], 7.6], [at("ship") + 0.1, clank[2], 0.9], [clank[2] + 0.16, at("close") + 0.47, 0.9 + (clank[2] + 0.06 - at("ship")) * LOW, 0.30, 0.05, 2.1]].forEach(([t, end, cue, a = 0.9, r = 0.012, loud = 1]) => { el("monk1", t, { music: MUSIC, gain: 0.26 * loud, speed: LOW, cue, len: end - t, a, r }); hall.sample(path.join(TAKES, "monk1.wav"), t, { gain: 0.065 * loud, speed: LOW, cue, len: end - t, a, r, far: 1 }); });
const heart = (t, g) => { sample(D + "bdrum_muted_mp_1.wav", t, { gain: 0.5 * g, speed: 0.8, len: 0.6, r: 0.4, far: 0.2, dark: 260 }); sample(D + "bdrum_muted_mp_2.wav", t + 0.27, { gain: 0.32 * g, speed: 0.76, len: 0.6, r: 0.4, far: 0.2, dark: 240 }); };

// ---------- the orchestra ----------
const big = (t, g) => { sample(D + "bdrum_fff_1.wav", t, { gain: 0.85 * g, speed: 0.84, far: 0.45 }); sample(K + "Timpani1_Hit_v3_rr1_Sum.wav", t, { gain: 0.5 * g, far: 0.5 }); };
const kettle = (t, g, k = 0) => sample(K + `Timpani${1 + (k % 2)}_Hit_v3_rr${1 + (k % 2)}_Sum.wav`, t, { gain: 0.55 * g, far: 0.5, len: 1.2, r: 0.4 });
const crash = (t, g, speed = 1) => sample(M + "Cymbals/clash/crash_hit_fff_loose.wav", t, { gain: 0.30 * g, speed, far: 0.5 });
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
machine("deep1", fall, war - fall, 30 - (war - fall), 0.7, { a: 0.4 });
// ---------- the war: 24 beats of cold, fast space techno, louder than everything else. Horns and choir stand far behind it ----------
// only while the father holds his child the machine steps back: a low beat, a choir, his heart
const wt = (b) => war + b * BEAT, kid = at("father"), back = at("clash"), beatsTo = (a, b) => b - a;
// one piece from the first beat to the last, never a jump to another place. Only its loudness changes, and the hats go on under the father
const run = (name, a, z, cue, g, r = 0.05) => machine(name, a - 0.03, z - a + 0.06, cue - 0.03, g, { a: 0.06, r });
run("deep1-hot", war, kid, 30, 0.95); run("tech2-top", war, kid, 15, 0.50); run("epic2-top", wt(6), kid, 22.5 + 6 * BEAT, 0.42);
run("deep1-hot", kid, back, 30 + 12 * BEAT, 0.62); run("tech2-top", kid, back, 15 + 12 * BEAT, 0.24); singers(kid, 2 * BEAT, [50, 57, 65, 69], 0.75, OH, 0.05, 0.12); heart(kid + 0.02, 1.1); heart(kid + BEAT, 0.9); play("violin", kid, 2 * BEAT, 77, 0.30, { force: 0.5, a: 0.05, r: 0.2, pan: -0.3, far: 0.7 });
run("deep1-hot", back, out, 30 + 14 * BEAT, 0.98, 0.10); run("epic2-top", back, out, 22.5 + 14 * BEAT, 0.6, 0.10); run("tech2-top", back, out, 15 + 14 * BEAT, 0.45, 0.10); el("hit2", back, { gain: 0.6, len: 1, r: 0.5 });
[[26, 50, 57, 62], [26, 50, 57, 65], [26, 53, 58, 65], [26, 50, 58, 67], [26, 53, 57, 69], [26, 57, 62, 69]].forEach((c, i) => { chord(wt(i * 4), 4 * BEAT + 0.05, c, i === 3 ? 0.3 : 0.44 + 0.05 * i); if (i > 1) singers(wt(i * 4), 4 * BEAT + 0.15, c.slice(1), 0.30 + 0.05 * i); });
theme(war, [[62, 2], [69, 4], [67, 1], [65, 1], [70, 3], [69, 1], [0, 2], [65, 1], [67, 1], [69, 3], [74, 3], [72, 1.9]], 1.0, [["horn", 1, -0.25], ["trombone", 0.55, 0.3, -12]]);
fx("DSGNBram____Cinematic Horn Braam_ Epic_ Cinematic_ Dark_ Instrument_ Huge-67", war, { gain: 0.34, cue: 5.2, len: 2.6, r: 1.0 }); el("hit3", war, { gain: 0.7, len: 3, r: 1 });
fx("DSGNBram____Cinematic Horn Braam_ Epic_ Cinematic_ Dark_ Instrument_ Huge-67", at("hunt"), { gain: 0.36, cue: 5.2, speed: 1.0, len: 2.0, r: 0.6 }); el("hit1", at("hunt"), { gain: 0.6, len: 2, r: 1 });
/** an explosion recorded close by, made as big as a ship: crack, body, floor */
const BANGS = [9.05, 8.0, 11.08, 5.5, 4.32, 10.05]; let bangs = 0;
function boom(t, g, pan = 0, slow = 0.62) { const k = bangs++, cue = BANGS[k % BANGS.length]; el(["boom2", "boom3", "boom1"][k % 3], t, { gain: 0.52 * g, speed: 0.72 + 0.4 * slow, len: 3, r: 1.2, pan, echo: 0.35 }); fx("13 Fireworks_powerful", t, { gain: 0.26 * g, cue, speed: slow, len: 1.3, r: 0.8, pan: -pan, echo: 0.3 }); fx("EffectiveTrailer_Booms_Vol2_075", t, { gain: 0.34 * g, len: 1.1, r: 0.7 }); }
/** a gun tower as big as a house */
function cannon(t, g, pan = 0, speed = 1) { el("turret2", t, { gain: 0.62 * g, speed, len: 1.6, r: 0.8, pan, echo: 0.4 }); el("turret1", t, { gain: 0.45 * g, speed: 0.8 * speed, len: 1.4, r: 0.8, pan: -pan }); fx("METLImpt_METAL SWING HIT", t, { gain: 0.26 * g, cue: 0.36, speed: 0.72 * speed, len: 0.5, r: 0.35, pan }); }
/** a beam that burns as long as we see it: the crack when it lights, the roar while it stands. Ours is warm and rough, theirs cold and thin */
let lit = 0; function beam(t, len, who, g, pan = 0) {
  const k = lit++; if (who === "cold") { el(k % 2 ? "cold2" : "cold4", t, { gain: 0.44 * g, len: len + 0.12, r: 0.14, pan, echo: 0.3 }); return; }
  el("laser1", t, { gain: 0.26 * g, speed: 0.7, len: 0.4, r: 0.3, pan }); el("beam3", t, { gain: 0.46 * g, cue: 0.36, len: len + 0.10, a: 0.004, r: 0.12, pan, echo: 0.3 }); el(k % 2 ? "beam1" : "beam4", t, { gain: 0.36 * g, cue: k % 2 ? 0.15 : 0.31, speed: 0.9, len: len + 0.14, a: 0.004, r: 0.16, pan: -pan }); saw(t, len, 55, 0.16 * g, 900, 0.01, 0.06);
}
let shots = 0;
/** far away the others shoot too */
const farfire = (t, g, pan) => el(["burst3", "burst2"][shots++ % 2], t, { gain: 0.20 * g, speed: 0.95, len: 1.6, r: 0.5, pan, echo: 0.8, dark: 6000 });
/** a jet rushes past the ear from one side to the other */
let jets = 0; const PASS = [["jet3", 1.40], ["jet2", 1.67], ["jet1", 2.10]], flyby = (t, g, pan = 0, speed = 1) => { const [name, top] = PASS[jets++ % 3], lead = Math.min(0.9, t); el(name, t - lead, { gain: 0.42 * g, cue: top - lead * speed, speed, len: 1.9, a: 0.15, r: 0.8, pan, echo: 0.25 }); fx("AEROJet_Blast Off", t - 0.6, { gain: 0.34 * g, cue: 7.1 - 0.6 * 0.9, speed: 0.9, len: 1.9, a: 0.35, r: 1.0, pan: -pan }); };
for (const [name, b, g] of HITS) name === "guns" || name === "guns2" || name === "side" ? cannon(at(name) + b * BEAT, 0.95 * g, b % 2 ? 0.35 : -0.2, 0.78) : boom(at(name) + b * BEAT, 0.85 * g, ((b * 7) % 3) * 0.3 - 0.3);
for (const [name, b, len, who, pan, g] of BEAMS) beam(at(name) + b * BEAT, len, who, g, pan);
flyby(at("fleet") + 0.6, 0.8, -0.5, 0.9); flyby(at("side") + 1.1, 0.9, 0.6); flyby(at("swarm") + 0.3, 1.2, -0.6, 1.1); flyby(at("chase") + 0.3, 1.1, -0.3, 1.1); flyby(at("hunt") + 0.35, 1.2, 0.5, 1.0); flyby(at("hunt") + 1.0, 1.2, -0.5, 1.1); flyby(at("boom") + 0.62, 1.3, 0.2, 0.9); // he comes straight through the fire
flyby(at("boom") + 0.30, 1.0, -0.6, 1.15); fx("Woosh Debris", at("boom") + 0.45, { gain: 0.35, speed: 0.95, pan: 0.5 });
for (const [name, b, pan] of [["fleet", 0, 0.6], ["side", 0.5, -0.6], ["ram", 0, 0.5], ["clash", 0, -0.3], ["hunt", 0.5, 0.6]]) farfire(at(name) + b * BEAT, 0.8, pan);
fx("Woosh Debris", at("chase") + BEAT * 1.5, { gain: 0.4, speed: 0.8 }); fx("Woosh Debris", at("ram") + 0.05, { gain: 0.45, speed: 0.9 }); el("rock3", at("ram") - 0.3, { gain: 0.4, len: 1.2, r: 0.4 });
// the rich drink to the war: one clear glass. The gold falls into his hand
el("glass1", at("rich") + 0.12, { gain: 0.62, len: 1.6, r: 0.8, echo: 0.3 }); el("glass4", at("rich") + 0.13, { gain: 0.34, len: 1.4, r: 0.8, pan: 0.3 }); el("coin4", at("money") - 0.06, { gain: 0.80, cue: 0.50, len: 1.1, a: 0.01, r: 0.25, pan: 0.15, echo: 0.2 }); el("coin2", at("money") + 0.1, { gain: 0.60, cue: 0.60, len: 0.95, a: 0.02, r: 0.25, pan: -0.25 });
// behind their thick window the cruiser bursts: only the low part comes through
boom(at("rich") + 0.10, 0.9, -0.3, 0.6); el("boom3", at("rich") + 0.12, { gain: 0.45, speed: 0.72, len: 1.6, r: 0.8, pan: -0.3 });
// the hunted ship screams into the lens and blows up in our face
const face = at("boom"); el("crash3", face + 0.10 - 1.36, { gain: 0.80, len: 2.2, r: 0.5, echo: 0.3 }); el("crash4", face + 0.06 - 1.22, { gain: 0.45, len: 1.9, r: 0.4, pan: 0.4 }); boom(face + 0.02, 1.3, 0, 0.5); el("boom3", face + 0.05, { gain: 0.6, speed: 0.6, len: out - face, r: 0.05 }); el("fire2", face + 0.35 - 0.6, { gain: 0.6, cue: 0.79, len: 1.0, a: 0.1, r: 0.05 });
sample(M + "Cymbals/susp/susp_hit_softmall_roll2_cresc.wav", face - 2.2, { gain: 0.45, len: 2.2, r: 0.02 }); for (let k = 0; k < 8; k++) kettle(face - 2 * BEAT + (k * BEAT) / 4, 0.4 + k * 0.07, k);

// back out of his eye: all of it is sucked away. Silence. The ears still ring. He mourns: only his heart, then one cello
air(out, 1.5, 2600, 90, 0.13, 0.01, 1.4, dry);
for (let i = 0, from = Math.floor(out * RATE); i < 1.6 * RATE; i++) { const x = i / RATE; put(room, from + i, Math.sin(T * 3150 * x) * 0.008 * Math.exp(-x * 1.3), 0.1); }
// the last of the fire dies in his pupil, dull as if from another room
el("fire3", out, { gain: 0.42, cue: 1.2, len: 1.0, a: 0.01, r: 0.9, dark: 620 }); heart(out + 0.62, 0.6); play("cello", out + 0.55, 1.4, 57, 0.15, { force: 0, a: 0.4, r: 0.7, pan: 0.15, far: 0.85 });
// his ship hangs there dark and wakes up slowly: a low string and far voices swell under it, every lamp has its own hit, each one deeper. Then we are inside, he turns to us, the controls start
const wake = (b) => out + b * BEAT, wEnd = at("split");
/** a held note, bow after bow: every bow takes over from the one before without a gap */
const held = (who, from, to, n, g, o) => { const L = 3.4, k = Math.max(1, Math.round((to - from) / L)), l = (to - from) / k; for (let i = 0; i < k; i++) play(who, from + i * l, l + 0.7, n, g, { force: 0.4, r: 0.75, far: 0.7, ...o, a: i ? 0.7 : 1.4 }); };
held("bass", wake(1.5), wEnd, 26, 0.045, { force: 0.5, pan: 0.3, far: 0.6 }); held("cello", wake(3), wEnd, 38, 0.04, { pan: 0.2 }); held("cello", wake(9), wEnd, 45, 0.036, { pan: -0.2 });
singers(wake(2.5), wake(14) - wake(2.5) + 0.4, [50, 57], 0.032, OH, 1.8, 0.9); singers(wake(14), wEnd - wake(14) + 0.1, [50, 57, 62], 0.040, OH, 1.2, 0.4);
// he is alone with it: one cello, four slow notes that want to go home and never do. Under them his heart
[[8.5, 4, 53], [12.2, 4, 57], [16, 3.4, 55], [19.2, 4.2, 52]].forEach(([b, l, n]) => play("cello", wake(b), l * BEAT + 0.35, n, 0.085, { force: 0.3, a: 0.45, r: 0.7, pan: 0.1, far: 0.75 })); for (const b of [8, 11, 15.5, 18.5, 22]) heart(wake(b), 0.34);
/** one lamp: a relay as big as a door, a floor under it */
const lamp = (t, g, pan, deep) => { fx("MECHLtch_Click Deep", t, { gain: 0.34 * g, speed: deep, pan, echo: 0.5 }); el("turret3", t, { gain: 0.10 * g, speed: 0.8 * deep, len: 0.5, r: 0.35, pan }); drum(t, 0.22 * g, 31 - 5 * g, 2); sample(D + "bdrum_muted_mp_1.wav", t, { gain: 0.26 * g, speed: 0.8, len: 0.9, r: 0.6, far: 0.5, dark: 320 }); };
lamp(wake(WAKES.lamps), 0.65, -0.5, 0.95); lamp(wake(WAKES.slits), 0.75, 0.4, 0.85); lamp(wake(WAKES.guns), 0.90, -0.4, 0.70); lamp(wake(WAKES.engines), 1.15, 0.0, 0.55);
big(wake(WAKES.engines), 0.26); el("fire2", wake(WAKES.engines) - 0.1, { gain: 0.24, cue: 0.69, len: 1.5, a: 0.12, r: 0.9, dark: 3500 }); el("power2", wake(WAKES.engines) - 0.1, { gain: 0.17, cue: 1.2, len: 1.6, a: 0.2, r: 0.9 }); fx("AEROJet_Blast Off", wake(WAKES.engines), { gain: 0.13, cue: 6.9, speed: 0.75, len: 1.7, a: 0.15, r: 1.1 });
// inside: button after button from his side to him, then the rings close around his wrists
for (let i = 0; i < 17; i++) { const t = wake(WAKES.panels) + 0.1 + i * 0.15 + ((i * 7) % 5) * 0.022; fx("MECHLtch_Click Deep", t, { gain: 0.09 + 0.004 * i, speed: 1.35 + (i % 4) * 0.12, len: 0.2, r: 0.12, pan: -0.7 + i * 0.03, echo: 0.3 }); if (i % 2) bell(t, 74 + ((i * 5) % 12), 0.010, 0.3, -0.5); }
lamp(wake(WAKES.panels), 0.7, -0.5, 0.8); lamp(wake(WAKES.warm), 0.95, 0.45, 0.55); lamp(wake(WAKES.rings), 1.05, 0.1, 0.6); big(wake(WAKES.rings), 0.22); el("power2", wake(WAKES.rings) - 0.05, { gain: 0.24, cue: 1.2, len: 1.0, a: 0.04, r: 0.6 }); fx("ELECArc_ArcPowerUp", wake(WAKES.rings), { gain: 0.13, cue: 3.0, len: 0.8, a: 0.02, r: 0.5 });
// the computer wakes while the ship flares up
/** the computer comes alive: glass, and a fine spark that runs along the band */
const alive = (t, g) => { bell(t, 81, 0.045 * g, 1.6, 0.3); bell(t + 0.11, 86, 0.035 * g, 1.6, 0.35); for (let i = 0; i < 14; i++) bell(t + 0.15 + i * 0.045, 93 + ((i * 5) % 12), 0.008 * g, 0.25, 0.5 - i * 0.07); };
alive(wake(WAKES.line), 0.9);
// the splitscreen. Left: clamps lock, the rails fill with current, louder and higher. Right: he. Then he breathes out, and with his breath everything goes quiet
const split = at("split"), full = split + FULL;
air(split - 0.12, 0.35, 700, 3800, 0.10, 0.1, 0.2); [0.15, 0.62, 1.08, 1.5, 1.88, 2.22, 2.52].forEach((x, i) => { fx("MECHLtch_Click Deep", split + x, { gain: 0.24 + 0.02 * i, speed: 0.75 + i * 0.05, pan: -0.5, echo: 0.4 }); el("turret3", split + x, { gain: 0.07 + 0.01 * i, speed: 1.5 + i * 0.08, len: 0.3, r: 0.2, pan: -0.5 }); });
el("charge2", split, { gain: 0.26, cue: 1.9, len: FULL + 0.25, a: 0.1, r: 0.45, pan: -0.35, echo: 0.3 }); el("charge3", full - 1.75, { gain: 0.50, cue: 4.34 - 1.75, len: 2.1, a: 0.3, r: 0.45, pan: -0.35, echo: 0.35 }); el("charge1", split, { gain: 0.22, cue: 1.6, len: FULL + 0.25, a: 0.4, r: 0.45, pan: -0.2 });
fx("ELECArc_ArcPowerUp", split + 0.3, { gain: 0.10, cue: 2.2, len: 2.4, a: 0.5, r: 0.8, pan: -0.5 });
el("breath2", split + BREATH, { gain: 0.33, cue: 1.05, len: 1.12, a: 0.12, r: 0.6, pan: 0.15 }); heart(split + 0.5, 0.5); heart(split + 1.6, 0.6); heart(split + 2.65, 0.8);
// "Violence." in total calm. Only a thin whine of the full gun creeps up under its last half and is cut off by the shot
el("charge3", DROP - 0.95, { gain: 0.16, cue: 4.34 - 0.95, len: 0.95, a: 0.7, r: 0.004, pan: -0.35 });

// ---------- after his word: two rails of fire launch, the asteroid bursts, he flies along them into the light. 6 beats, the machine at its hardest ----------
const bang = DROP + BURST * BEAT, name = at("title"), dt = (b) => DROP + b * BEAT;
big(DROP, 1.1); crash(DROP, 1.0, 0.8); el("hit3", DROP, { gain: 0.9, len: 2.8, r: 1.0 }); fx("EffectiveTrailer_Booms_Vol2_011", DROP, { gain: 0.5, len: 2.6, r: 1.2 }); fx("DSGNBram____Cinematic Horn Braam_ Epic_ Cinematic_ Dark_ Instrument_ Huge-32", DROP, { gain: 0.40, cue: 6.9, len: 2.2, r: 0.7 });
// the same piece of the machine that runs on under his name, so nothing breaks at the title
const END = name + 8 * BEAT; machine("epic2-hot", DROP, END - DROP + 0.25, 37.5 - (name - DROP), 0.96, { r: 0.28 }); machine("tech2-top", DROP, name - DROP + 0.04, 37.5 - (name - DROP), 0.6, { r: 0.08 }); machine("tech1-top", dt(2), 3.8 * BEAT, 33.75, 0.35);
[[26, 50, 57, 62], [26, 53, 58, 65], [26, 53, 57, 69]].forEach((c, i) => { const len = 2 * BEAT; chord(dt(i * 2), len + 0.06, c, 0.70, { a: 0.012, r: 0.15, force: 1 }); singers(dt(i * 2), len + 0.10, c.slice(1), 0.55); big(dt(i * 2), 0.7); });
theme(DROP, [[62, 1], [69, 2], [70, 1], [72, 1], [74, 1]], 1.1, [["horn", 1, -0.25], ["trumpet", 0.5, -0.05], ["trombone", 0.7, 0.3, -12]]);
/** the railgun: a crack like a whip, a beam that burns, a floor that shakes */
const rail = (t, g, pan) => { el("laser3", t, { gain: 0.62 * g, speed: 0.72, len: 1.2, r: 0.6, pan, echo: 0.4 }); el("rail1", t, { gain: 0.50 * g, len: 2.2, r: 1.0, pan: -pan, echo: 0.3 }); el("laser1", t, { gain: 0.30 * g, speed: 0.6, len: 1.0, r: 0.5, pan }); el("turret2", t, { gain: 0.34 * g, speed: 0.75, len: 1.2, r: 0.8 }); el("hit2", t, { gain: 0.5 * g, len: 0.9, r: 0.5 }); };
rail(DROP, 1.15, -0.3); rail(dt(1), 0.8, 0.45); rail(dt(1.48), 0.75, -0.45);
// the rails burn on without a pause until he is in the light: fire that rushes past both ears
for (let t = DROP, k = 0; t < dt(BURN) - 0.3; t += 1.1, k++) { const len = Math.min(1.5, dt(BURN) - t), o = { len, a: k ? 0.3 : 0.004, r: 0.35 }; el("beam3", t, { gain: 0.44, cue: 0.36, pan: k % 2 ? 0.45 : -0.45, echo: 0.25, ...o }); el("beam1", t, { gain: 0.34, cue: 0.45, speed: 0.92, pan: k % 2 ? -0.45 : 0.45, ...o }); }
saw(DROP, BURN * BEAT, 55, 0.2, 1100, 0.01, 0.25); el("fire2", DROP - 0.05, { gain: 0.5, cue: 0.69, len: 1.0, a: 0.03, r: 0.5, pan: 0.3 });
// it bursts: thunder that struck right beside the microphone, stone, fire
boom(bang, 1.4, 0, 0.5); el("boom3", bang, { gain: 0.8, speed: 0.6, len: name - bang, r: 0.6 }); el("rock3", bang - 0.32, { gain: 0.7, len: 2.5, r: 0.6 }); fx("STORM_Texas", bang, { gain: 0.45, cue: 3.28, speed: 0.72, len: 2.2, r: 0.8, echo: 0.3 }); fx("EffectiveTrailer_Booms_Vol2_214", bang, { gain: 0.55, len: 2.2, r: 0.9 }); fx("Woosh Debris", bang + 0.1, { gain: 0.42, speed: 0.7 }); sample(M + "Gong/gong_hit_fff.wav", bang, { gain: 0.4, speed: 0.42, far: 0.6, len: 2.2, r: 0.8 });
// he hits the throttle and shoots off along the rails, the fire closes around us
flyby(dt(1), 1.7, 0.1, 0.9); flyby(dt(3.1), 0.9, -0.5, 1.1); el("fire3", dt(2.2), { gain: 0.75, cue: 0.99, len: 1.7, a: 0.3, r: 0.2, echo: 0.2 }); boom(dt(3), 0.6, -0.6, 0.7); boom(dt(3.75), 0.7, 0.6, 0.65); boom(dt(4.7), 1.0, 0, 0.55); fx("Woosh Debris", dt(2.7), { gain: 0.4, speed: 0.9, pan: 0.5 }); el("rock3", dt(4) - 0.32, { gain: 0.5, len: 1.2, r: 0.1 });
// everything is pulled into one point, without a gap before his name
fx("Transition Braam Slow", name - 2.0, { gain: 0.26, cue: 0.5, len: 2.03, r: 0.05 }); sample(M + "Cymbals/susp/susp_hit_softmall_roll2_cresc.wav", name - 2.27, { gain: 0.5, len: 2.30, r: 0.05 });
// his name: the last hit, an open fifth. Then only the small voice
fx("EffectiveTrailer_Booms_Vol2_011", name, { gain: 0.75, len: 5.4, r: 3 }); fx("DSGNBram____Cinematic Horn Braam_ Epic_ Cinematic_ Dark_ Instrument_ Huge-32", name, { gain: 0.30, cue: 6.9, speed: 0.89, len: 3.2, r: 2 }); big(name, 1.4); crash(name, 1.2, 0.7); sample(M + "Gong/gong_hit_ff.wav", name, { gain: 0.4, speed: 0.6, far: 0.7, len: 5, r: 3 }); drum(name, 1.4, 31, 3);
chord(name, 2.8, [26, 50, 57, 62], 0.85, { a: 0.012, r: 2.0, force: 1 }); play("horn", name, 2.8, 69, 0.38, { force: 1, a: 0.02, r: 2.0, pan: -0.25 }); singers(name, 2.8, [50, 57, 62, 69], 0.5, AH, 0.1, 1.9);
// the machine runs on under his name, two bars, then it breaks off and only the small voice is left
machine("tech2-top", name - 0.04, 8 * BEAT + 0.29, 37.5 - 0.04, 0.42, { a: 0.08, r: 0.28 }); el("hit1", name + 8 * BEAT, { gain: 0.7, len: 3.5, r: 2 }); big(name + 8 * BEAT, 0.9);
alive(name + 3.95, 0.7); // the end takes its time: one low string, far voices, his heart gets slower
play("cello", name + 6.5, 3.2, 38, 0.2, { force: 0, a: 0.5, r: 1.6, far: 0.8 }); play("bass", name + 6.5, 3.2, 26, 0.2, { force: 0.2, a: 0.8, r: 1.6, far: 0.7 }); singers(name + 6.7, 2.9, [50, 57], 0.16, OH, 0.9, 1.6); heart(name + 7.0, 0.8); heart(name + 8.05, 0.7); heart(name + 9.25, 0.55);
/** how loud the music is. It glides from one loudness to the next, over as many seconds as the last number says: a step would be a hiccup */
const LEVELS = [[0, 2.7, 0], [at("close") + 0.5, 1.2, 0.5], [at("fleet"), 0.30, 0.05], [at("calm") + 0.3, 1.9, 0.5], [at("split"), 1.35, 0.9], [DROP, 0.42, 0.01], [at("title"), 0.48, 0.3]];
const level = (t) => { let v = LEVELS[0][1]; for (const [x, to, slow] of LEVELS.slice(1)) { const q = slow ? Math.min(1, Math.max(0, (t - x) / slow + (slow < 0.06 ? 1 : 0.5))) : Number(t >= x); v = v * (to / v) ** (q * q * (3 - 2 * q)); } return v; };
finish({ name: process.env.OUT ?? "trailer.wav", cuts, talk, voicesOnly: process.argv[2], limit: true, music: (t) => MUSIC * level(t) });

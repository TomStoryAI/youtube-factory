// Writes out/sound.wav: own music, room noise inside the ship and the voices. In space there is no sound.
import { at, cuts, seconds, talk } from "./film.mjs";
import { band } from "./band.mjs";
import { RATE } from "./voices.mjs";
const { N, T, rnd, put, env, choir, saw, drum, bell, air, room, finish, OH, AH } = band(seconds);
const c = Object.fromEntries(cuts.map((q) => [q.name, q.start]));
// 1. the ship over home: one low line of voices, then the strings under it
[[0.5, 38, 3], [3.2, 45, 1.9], [4.9, 43, 1.1], [5.8, 46, 1.7], [7.3, 45, 2.3]].forEach(([t, n, l]) => { choir(t, l + 0.7, n, 0.8); choir(t, l + 0.7, n + 12, 0.35, OH, 1); });
saw(1.5, 8, 26, 0.9, 260, 3, 1.5); saw(5.8, 3.6, 38, 0.5, 300, 1.5, 1);
// 2. the belly: slow drums, the glow creeps up the rails
[[9, 41, 4], [12.8, 43, 2], [14.6, 45, 2.7]].forEach(([t, n, l]) => { saw(t, l + 0.5, n - 12, 0.9, 420, 0.8, 1); saw(t, l + 0.5, n, 0.6, 500, 0.9, 1); choir(t, l + 0.6, n + 12, 0.35, AH, 1); });
for (const t of [9, 10.67, 12.33, 14, 15.25, 15.67, 16.5]) drum(t, t > 15 ? 0.55 : 0.42);
drum(17, 0.75, 42, 2.4);
// 3. cockpit: threads connect, tension climbs and is cut off
saw(17, 6.6, 26, 0.8, 200, 0.4, 0.05); for (const [t, n] of [[19.2, 38], [20.4, 39], [21.6, 41], [22.5, 44]]) saw(t, 23.5 - t, n, 0.6, 900, 0.5, 0.02);
choir(21, 2.6, 50, 0.4, AH, 1.8, 0.03); for (const t of [21.8, 22.3, 22.7, 23, 23.2, 23.35]) drum(t, 0.3 + (t - 21.8) * 0.18, 60, 0.6);
// 4. Rheez speaks: almost nothing
saw(27.2, 10.3, 26, 0.55, 150, 1.5, 0.05); choir(31.8, 5.6, 45, 0.28, OH, 2, 0.05); choir(33.4, 4, 46, 0.26, OH, 2, 0.05);
// 5. the war for a moment
for (const t of [37.5, 37.92, 38.33, 38.55, 38.75]) drum(t, 0.9, 44, 1); saw(37.5, 1.5, 33, 1.3, 2600, 0.03, 0.03); saw(37.5, 1.5, 34, 1.1, 2600, 0.03, 0.03); choir(37.5, 1.5, 57, 0.8, AH, 0.05, 0.03); choir(37.5, 1.5, 58, 0.7, AH, 0.05, 0.03);
// 6. the glass: the only warm chords
[[39.6, [50, 57, 62], 3.4], [42.8, [46, 53, 62], 2.4], [45, [48, 55, 60], 2.6]].forEach(([t, ns, l]) => ns.forEach((n) => choir(t, l + 0.6, n, 0.24, OH, 1.2, 1.4)));
[[39.8, 74], [41.2, 81], [42.8, 77], [44.4, 76], [46, 72]].forEach(([t, n], i) => bell(t, n, 0.07, 3, i % 2 ? 0.4 : -0.4));
// 7. the offers
bell(47.4, 81, 0.06, 3, -0.6); bell(47.8, 86, 0.05, 3, -0.6); choir(47.5, 3, 62, 0.25, OH, 0.8, 0.8); saw(47.5, 6.6, 26, 0.6, 170, 1, 0.5);
drum(49.95, 0.8, 38, 2.4); saw(49.95, 4.2, 27, 1.1, 700, 0.1, 0.8); saw(49.95, 4.2, 33, 0.8, 600, 0.1, 0.8);
// 8. torn: warm on the left, hard on the right, both grow
[[54, 50], [54, 57], [55.6, 62], [57, 65]].forEach(([t, n]) => choir(t, 61.2 - t, n, 0.42, AH, 1.8, 0.04)); [[54.2, 27], [55.8, 39], [57.4, 45], [58.6, 51]].forEach(([t, n]) => saw(t, 61.2 - t, n, 0.85, 1300, 1.6, 0.04));
for (let t = 54.5, g = 0.3; t < 61; t += 0.8333, g += 0.06) drum(t, g, 46, 1);
drum(61.2, 0.9, 36, 1.7);
// 9. black: everything the silence held back
for (const [n, g] of [[26, 1.6], [38, 1.5], [45, 1.2], [50, 1.1], [57, 0.8]]) saw(c.end, 3.4, n, g, 2400, 0.03, 2.6);
for (const n of [50, 57, 62, 69]) choir(c.end, 3.4, n, 0.8, AH, 0.06, 2.6); drum(c.end, 1.5, 36, 3); drum(c.end + 0.03, 1, 55, 2);
// inside the ship: hum, threads, breath
for (const [a, z] of [[c.cockpit, c.laser], [c.speak, c.red], [c.sigh, c.go]]) { for (let i = Math.floor(a * RATE); i < z * RATE; i++) { const t = i / RATE - a; put(room, i, (Math.sin(T * 55 * t) * 0.5 + Math.sin(T * 82.6 * t) * 0.3 + Math.sin(T * 110.4 * t) * 0.15) * 0.022 * env(t, z - a, 0.05, 0.02), 0); } air(a, z - a, 240, 240, 0.02, 0.05, 0.02); }
air(17.4, 1.9, 700, 5200, 0.05, 1.4, 0.3); for (let k = 0; k < 14; k++) bell(17.6 + k * 0.11 + rnd() * 0.04, 84 + Math.round(rnd() * 9), 0.018, 0.4, rnd() * 0.8);
for (const t of [27.3, 32.6]) air(t, 0.8, 420, 700, 0.05, 0.5, 0.3);
air(40.1, 0.9, 380, 800, 0.08, 0.6, 0.3); air(41.1, 2, 760, 260, 0.17, 0.25, 1.6); // the sigh
// no sound in space: every tail is cut when the camera goes outside
const quiet = (t) => (t >= c.laser && t < c.speak) || (t >= c.go && t < c.end);
finish({ name: "sound.wav", cuts, talk, quiet, voicesOnly: process.argv[2] });

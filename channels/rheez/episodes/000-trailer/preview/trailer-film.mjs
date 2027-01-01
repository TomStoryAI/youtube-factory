// The trailer, cut like in trailer.md. Picture and sound both read this.
export const FPS = 60;
/** seconds until we fall into his eye: first he says his line, to its very end */
export const FALL = 3.75;
/** the beat of the war: 128 a minute. Every cut of the war and of the shot lies on it */
export const BEAT = 60 / 128;
/** the splitscreen: the gun and his rage are full, he breathes out, everything is quiet, his word. It ends with the last sound of the word, the next picture is the shot */
export const FULL = 2.7, BREATH = 2.35, QUIET = 3.35, WORD = 4.0, SPLITS = 5.4;
/** [name, seconds, movement, second of the movement it starts at, outside in space] */
export const cuts = [
  ["space", 5.5, "space", 0, true], ["claws1", 1.25, "none", 0], ["world", 5.75, "bare", 0, true], ["claws2", 1.25, "none", 0], ["ship", 6.25, "over", 0, true], ["claws3", 1.15, "none", 0], ["close", FALL + 1.3, "into", 0],
  // the war: 24 beats, six bars of techno, fourteen pictures. Who pays, who is paid, who loses. At the end he hunts a ship into the lens and it blows up
  ["fleet", 2 * BEAT, "none", 0, true], ["side", 3 * BEAT, "none", 0, true], ["guns", 1 * BEAT, "none", 0, true], ["rich", 2 * BEAT, "none", 0], ["ram", 1 * BEAT, "none", 0, true], ["money", 2 * BEAT, "none", 0], ["swarm", 1 * BEAT, "none", 0, true], ["father", 2 * BEAT, "none", 0], ["clash", 1 * BEAT, "none", 0, true], ["chase", 2 * BEAT, "none", 0, true], ["guns2", 1 * BEAT, "none", 0, true], ["ram2", 1 * BEAT, "none", 0, true], ["hunt", 3 * BEAT, "none", 0, true], ["boom", 2 * BEAT, "none", 0, true],
  // 24 beats in one camera move: out of the white of the explosion his ship hangs dark in space, its lamps come on one after another while we fly in through the front window. Inside we glide slowly on to him for eight seconds: the buttons, he turns to us, the rings, the warm light, the computer
  ["calm", 24 * BEAT, "none", 0], ["split", SPLITS, "none", 0],
  // six beats, one shot: two rails of fire launch from his guns, the asteroid bursts on beat 1, he flies along the rails into the fire and into the light, out of the light comes the title
  ["fly", 6 * BEAT, "none", 0, true], ["title", 10.2, "title", 0],
].reduce((all, [name, seconds, move, from, outside = false]) => { const start = all.at(-1)?.end ?? 0; return [...all, { name, move, from, outside, start, end: start + seconds }]; }, []);
export const at = (name) => cuts.find((c) => c.name === name).start;
export const seconds = cuts.at(-1).end;
/** seconds of their cut, only for the older drawn scenes */
export const WAKE = 1.0, SPLIT = 0, FIRE = 0.08;
/** [line, start, how far the music steps back, how loud] */
export const talk = [["r1", at("space") + 0.8], ["r8", at("world") + 0.3], ["r9", at("ship") + 0.3], ["r11", at("close") + 0.45], ["c5", at("split") - 0.15, 0.6, 1.6], ["r10", at("split") + WORD, 0.92, 1.8], ["c7", at("title") + 4.35]];
/** the claws hit the bronze: [cut, second of the cut, how hard] */
export const taps = [["claws1", 0.45, 0.8], ["claws2", 0.45, 0.9], ["claws3", 0.42, 1.15]];
/** the railgun fills clamp by clamp, seconds of the cut "gun"; the shot */
export const CLAMPS = [0.05, 0.35, 0.7, 1.05, 1.4, 1.7, 1.95, 2.2], BLAST = 0.45;
export const power = (x) => CLAMPS.reduce((sum, c) => sum + Math.min(1, Math.max(0, (x - c) / 0.16)) / CLAMPS.length, 0);
/** the railgun scene runs this much faster than its own seconds */
export const FAST = 5.6;
/** DROP: he has said his word in total calm, the guns flare up, and only then the music breaks loose */
export const DROP = at("fly");
/** beats after DROP. BURN: until then his guns burn. BURST: the asteroid bursts */
export const BURN = 2, BURST = 2;
/** beats of "calm": lamps on the hull, slits, guns, engines; inside the panels, the rings of light on his wrists, the warm lamp over him, the line of the computer */
export const WAKES = { lamps: 2, slits: 3, guns: 4, engines: 5, panels: 9, rings: 14, warm: 17, line: 20.5 };
/** the big hits of the war: [cut, beat of the cut, how hard] */
export const HITS = [["fleet", 1.2, 0.6], ["side", 0, 1], ["side", 1, 0.8], ["side", 2, 1], ["guns", 0, 1], ["ram", 0, 1.4], ["swarm", 0.6, 0.9], ["clash", 0, 1], ["chase", 1.5, 1.2], ["guns2", 0, 1], ["ram2", 0.5, 1.2], ["hunt", 1.2, 0.8]];
/** the beams of the war: [cut, beat of the cut, seconds it burns, ours or theirs, side, how loud] */
export const BEAMS = [["fleet", 0.25, 0.42, "cold", -0.3, 0.5], ["fleet", 0.6, 0.34, "beam", 0.3, 0.6], ["side", 0, 0.42, "beam", -0.4, 1], ["side", 1, 0.4, "cold", 0.4, 0.8], ["side", 2, 0.42, "beam", -0.3, 1], ["guns", 0, 0.46, "beam", -0.2, 1.1], ["swarm", 0.08, 0.36, "beam", -0.5, 0.8], ["clash", 0, 0.45, "beam", 0, 1.1], ["chase", 0.12, 0.70, "beam", 0, 1.1], ["guns2", 0, 0.46, "beam", 0.2, 1.1], ["ram2", 0, 0.42, "cold", -0.4, 0.7], ["hunt", 0.1, 1.25, "beam", 0, 1.1], ["boom", 0.75, 0.52, "beam", 0, 0.9]];

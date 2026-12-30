// The trailer, cut like in trailer.md. Picture and sound both read this.
export const FPS = 60;
/** seconds until we fall into his eye: first he says his line, to its very end */
export const FALL = 4.1;
/** [name, seconds, movement, second of the movement it starts at, outside in space] */
export const cuts = [
  ["space", 5.5, "space", 0, true], ["claws1", 1.25, "none", 0], ["world", 5.75, "bare", 0, true], ["claws2", 1.25, "none", 0], ["ship", 6.25, "over", 0, true], ["claws3", 1.15, "none", 0], ["close", FALL + 1.3, "into", 0],
  ["fleet", 2, "none", 0, true], ["between", 3.5, "none", 0, true], ["skim", 2, "none", 0, true], ["clash", 2.5, "none", 0, true],
  ["calm", 4, "none", 0], ["wake", 3.5, "none", 0], ["turn", 7, "none", 0], ["sun", 4.5, "none", 0], ["controls", 2.75, "none", 0], ["ask", 2.75, "none", 0], ["mood", 4, "none", 0], ["strike", 2.5, "none", 0],
  ["gun", 0.8, "none", 0, true], ["fire", 0.7, "none", 0, true], ["break", 4.5, "none", 0, true], ["title", 5.8, "title", 0],
].reduce((all, [name, seconds, move, from, outside = false]) => { const start = all.at(-1)?.end ?? 0; return [...all, { name, move, from, outside, start, end: start + seconds }]; }, []);
export const at = (name) => cuts.find((c) => c.name === name).start;
export const seconds = cuts.at(-1).end;
/** seconds of their cut: the first lamp wakes up, the sun reaches the asteroid, the rock breaks, the rails fire */
export const WAKE = 1.0, SUN = 0.9, SPLIT = 0.22, FIRE = 0.08;
/** [line, start, how far the music steps back, how loud] */
export const talk = [["r1", at("space") + 0.8], ["r8", at("world") + 0.3], ["r9", at("ship") + 0.3], ["r11", at("close") + 0.45], ["c5", at("ask") + 0.45, 0.5, 1.6], ["r10", at("strike") + 0.35, 0.92, 1.8], ["c7", at("title") + 2.3]];
/** the claws hit the bronze: [cut, second of the cut, how hard] */
export const taps = [["claws1", 0.45, 0.8], ["claws2", 0.45, 0.9], ["claws3", 0.42, 1.15]];
/** the railgun fills clamp by clamp, seconds of the cut "gun"; the shot */
export const CLAMPS = [0.05, 0.35, 0.7, 1.05, 1.4, 1.7, 1.95, 2.2], BLAST = 0.45;
export const power = (x) => CLAMPS.reduce((sum, c) => sum + Math.min(1, Math.max(0, (x - c) / 0.16)) / CLAMPS.length, 0);
/** the railgun scene runs this much faster than its own seconds */
export const FAST = 5.6;
/** the beat: 120 a minute. DROP: he has said his word in total calm, the railguns flare up, and only then the music breaks loose */
export const BEAT = 0.5, DROP = at("gun");

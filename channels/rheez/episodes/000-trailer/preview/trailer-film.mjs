// The trailer, cut like in trailer.md. Picture and sound both read this.
export const FPS = 24;
/** seconds until we fall into his eye: first he says his line */
export const FALL = 3.7;
/** [name, seconds, movement, second of the movement it starts at, outside in space] */
export const cuts = [
  ["space", 5, "space", 0, true], ["claws1", 1.25, "claws", 0], ["world", 5, "bare", 0, true], ["claws2", 1.25, "clawsNear", 1.6], ["ship", 5, "over", 0, true], ["claws3", 1, "clawTip", 3.25], ["close", FALL + 1.3, "into", 0],
  ["war2", 2, "armada", 0, true], ["war4", 1.25, "rich", 0, true], ["war5", 1, "money", 0, true], ["war6", 1.5, "panic", 0, true], ["war7", 1, "skim", 0, true], ["war8", 1.75, "clash", 0, true], ["war9", 1, "soldier", 0, true],
  ["calm", 4, "calm", 0], ["out", 3.5, "back", 0], ["dial", 1, "dial", 0], ["side", 1.5, "side", 0], ["ask", 1.9, "mind", 0], ["mood", 6, "mood", 0], ["strike", 2.1, "mood", 6], ["gun", 0.8, "gun", 0, true], ["fire", 0.7, "fire", 0, true], ["break", 2.95, "break", 0, true], ["title", 5.5, "title", 0],
].reduce((all, [name, seconds, move, from, outside = false]) => { const start = all.at(-1)?.end ?? 0; return [...all, { name, move, from, outside, start, end: start + seconds }]; }, []);
export const at = (name) => cuts.find((c) => c.name === name).start;
export const seconds = cuts.at(-1).end;
/** seconds of their movement: his word is over and the railguns flare up, the slam, the rock breaks, the rails fire, the fall into his eye begins, his ship starts to wake up, the target is locked */
export const FIST = 2.1, SLAM = 0.35, SPLIT = 0.45, FIRE = 0.08, WAKE = -0.4, LOCK = 0.5;
/** [line, start] */
export const talk = [["r1", at("space") + 0.8], ["r8", at("world") + 0.1], ["r9", at("ship") + 0.1], ["r11", at("close") + 0.5], ["c5", at("ask") + 0.3, 0.5, 1.6], ["r10", at("strike") + 0.12, 0.92, 1.8], ["c7", at("title") + 2.1]];
/** claw hits: [finger, second of the claw movement], 3 is the far finger, 1 the near one */
export const taps = [[3, 0.45], [2, 2.05], [1, 3.5]];
/** the railgun fills clamp by clamp, seconds of its cut; the shot, seconds of the cut "gun" */
export const CLAMPS = [0.05, 0.35, 0.7, 1.05, 1.4, 1.7, 1.95, 2.2], BLAST = 0.45;
export const power = (x) => CLAMPS.reduce((sum, c) => sum + Math.min(1, Math.max(0, (x - c) / 0.16)) / CLAMPS.length, 0);
/** the railgun scene runs this much faster than its own seconds */
export const FAST = 5.6;
/** the beat: 120 a minute, it starts when we fall into his eye. HUSH: he is angry, everything stops, he says his word in total calm. DROP: the railguns flare up, 59 beats after the first war picture, only then it breaks loose */
export const BEAT = 0.5, HUSH = at("strike"), DROP = at("war2") + 59 * BEAT;

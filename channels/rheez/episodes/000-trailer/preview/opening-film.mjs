// The opening of the episode, shots 01 to 03, cut like in shot-plan.md. Picture and sound both read this.
// Three taps of his claws. The third one charges the railguns. He breathes out, and they fire.
export const FPS = 24;
/** [name, seconds, movement, second of the movement it starts at, outside in space] */
export const cuts = [
  ["claws1", 1.5, "claws", 0], ["ship1", 1.5, "far", 0, true], ["claws2", 1.5, "clawsNear", 1.5], ["ship2", 1.5, "wing", 0, true], ["claws3", 1, "clawTip", 3], ["charge1", 4, "charge", 0, true],
  ["eye", 2, "eye", 0.4], ["sight1", 3, "sight", 0, true], ["charge2", 3, "chargeNear", 0, true],
  ["face1", 3, "face", 0], ["charge3", 1.5, "muzzle", 0, true], ["face2", 3.5, "face", 4], ["breath", 4, "breath", 0], ["fire", 1.5, "fire", 0, true], ["mirror", 1.5, "mirror", 0], ["hit", 3, "hit", 0, true], ["after", 4, "after", 0, true], ["title", 3, "title", 0],
].reduce((all, [name, seconds, move, from, outside = false]) => { const start = all.at(-1)?.end ?? 0; return [...all, { name, move, from, outside, start, end: start + seconds }]; }, []);
export const at = (name) => cuts.find((c) => c.name === name).start;
export const seconds = cuts.at(-1).end;
/** [line, start] */
export const talk = [["r1", at("charge1") + 0.4], ["r2", at("sight1") + 0.25], ["c3", at("face1") + 0.5], ["c4", at("charge3") + 0.15], ["c5", at("face2") + 1.2], ["c6", at("after") + 0.45]];
/** claw hits: [finger, second of the claw movement], 3 is the far finger, 1 the near one */
export const taps = [[3, 0.45], [2, 2.05], [1, 3.5]];
/** how full the railguns are at every second of the film, 0 to 1: they fill clamp by clamp */
export const CLAMPS = Array.from({ length: 8 }, (_, i) => at("charge1") + [0.05, 0.75, 1.5, 2.4, 8.3, 9.6, 14.4, 18.5][i]);
export const power = (t) => CLAMPS.reduce((sum, c) => sum + Math.min(1, Math.max(0, (t - c) / 0.22)) / CLAMPS.length, 0);
/** seconds of their movement: breath in and out, eye opens, rails fire, beams cross the eye, beam grazes the rock */
export const IN = 0.35, OUT = 1.6, OPEN = 0.9, FIRE = 0.35, CROSS = 0.1, GRAZE = 0.3;

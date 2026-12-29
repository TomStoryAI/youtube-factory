// The reveal of Rheez: from his claws up to his face. Picture and sound both read this.
export const FPS = 24;
export const cuts = [["black", 1.5], ["claws", 7.5], ["scales", 4.5], ["armour", 4], ["thread", 5.5], ["breath", 5.5], ["eye", 6], ["face", 10], ["end", 2.5]]
  .reduce((all, [name, seconds]) => { const start = all.at(-1)?.end ?? 0; return [...all, { name, start, end: start + seconds }]; }, []);
export const at = (name) => cuts.find((c) => c.name === name).start;
export const seconds = cuts.at(-1).end;
/** [line, start] */
export const talk = [["c3", at("claws") + 4.5], ["c4", at("scales") + 1.6], ["c5", at("face") + 6.2]];
/** claw hits: [finger 3 is the far one, second inside the cut] */
export const taps = [[3, 1.9], [2, 2.12], [1, 2.34], [3, 3.5], [2, 3.72], [1, 3.94]];
/** the thread finds the socket, the eye opens, the lights in the face come on: seconds inside their cut */
export const SNAP = 3.1, OPEN = 2.3, LIGHTS = [1.1, 1.55, 2, 2.45];

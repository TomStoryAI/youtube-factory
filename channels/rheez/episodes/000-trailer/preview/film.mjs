// The cuts of the preview in seconds and when each line starts. Both the picture and the sound read this.
export const FPS = 24;
export const cuts = [
  ["black", 1.5], ["ship", 7.5], ["belly", 8], ["cockpit", 6.5], ["laser", 3.5], ["speak", 10.5], ["red", 1.5],
  ["sigh", 8], ["offer", 7], ["torn", 5.5], ["hand", 3.5], ["go", 6.5], ["end", 3.5],
].reduce((all, [name, seconds]) => { const start = all.at(-1)?.end ?? 0; return [...all, { name, start, end: start + seconds }]; }, []);
export const at = (name) => cuts.find((c) => c.name === name).start;
export const seconds = cuts.at(-1).end;
/** [line, start] */
export const talk = [
  ["r1", at("ship") + 2.6], ["r2", at("belly") + 1.2], ["c1", at("cockpit") + 3], ["r3", at("speak") + 1.2], ["r4", at("speak") + 3.6],
  ["r5", at("speak") + 6], ["c2", at("sigh") + 4.2], ["r6", at("sigh") + 6.2], ["b1", at("offer") + 1.3], ["d1", at("offer") + 3.6], ["r7", at("go") + 0.9],
];

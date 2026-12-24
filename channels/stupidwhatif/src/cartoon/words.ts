/**
 * Every word an episode may use, with a short explanation. The check, the
 * renderer and docs/CATALOG.md all read these lists.
 */
export const COLUMNS = {
  'far-left': 170,
  left: 330,
  center: 540,
  right: 750,
  'far-right': 910,
} as const;
export const ROWS = {
  floor: { y: 1480, about: 'on the floor in front (default, leave the word out)' },
  back: { y: 1350, about: 'on the floor further back' },
  high: { y: 1060, about: 'at chest height, as if on a shelf' },
  air: { y: 800, about: 'up in the air' },
} as const;
export type Column = keyof typeof COLUMNS;
export type Row = keyof typeof ROWS;

const columns = Object.keys(COLUMNS) as Column[];
const rows = Object.keys(ROWS) as Row[];
export const SPOTS: string[] = columns.flatMap((column) =>
  rows.map((row) => (row === 'floor' ? column : `${column}-${row}`)),
);

export function spotXY(spot: string): [number, number] {
  const row = rows.find((name) => spot.endsWith(`-${name}`)) ?? 'floor';
  const column = (row === 'floor' ? spot : spot.slice(0, -row.length - 1)) as Column;
  return [COLUMNS[column], ROWS[row].y];
}

export const POSES = {
  stand: 'arms hanging, the normal Dave',
  walk: 'walking on the spot; add goTo to travel',
  run: 'fast walk, arms flying',
  sit: 'sitting on the floor, legs out',
  lie: 'flat on the floor, head to the left',
  hold: 'one hand in front, for something in holds',
  eat: 'hand goes to the mouth again and again',
  point: 'one arm straight out to the side (right; with flip left)',
  shrug: 'both hands up: no idea',
  cheer: 'both arms in the air',
  salute: 'hand at the forehead',
  hug: 'both arms wide open',
  think: 'hand on the chin',
} as const;
export type Pose = keyof typeof POSES;

export const FACES = {
  blank: 'no feelings, best for deadpan',
  happy: 'smile',
  worried: 'raised brows, wavy mouth',
  scared: 'huge eyes, open mouth',
  crazy: 'uneven eyes, big grin',
  smug: 'half closed eyes, smirk',
  sad: 'droopy eyes, frown',
  angry: 'brows down',
  eating: 'chewing',
  love: 'hearts for eyes',
  dead: 'crosses for eyes, for objects without power',
  strain: 'eyes squeezed shut, red cheeks: holding something in',
} as const;
export type Mood = keyof typeof FACES;

export const WEARS = {
  crown: 'gold crown',
  pot: 'saucepan as a helmet',
  cape: 'red cape',
  tie: 'office tie',
  'party-hat': 'party hat',
  'santa-hat': 'red hat with a white bobble',
  'elf-hat': 'green pointed hat with a bell',
} as const;

export const MOVES = {
  still: 'only breathes (default)',
  hop: 'jumps on the spot',
  shake: 'trembles',
  sway: 'rocks from side to side',
  float: 'drifts up and down',
  march: 'stomps left, right',
  spin: 'turns around itself',
} as const;
export type Move = keyof typeof MOVES;

export const ENTERS = {
  none: 'is simply there (default)',
  pop: 'pops up from nothing',
  drop: 'falls from above and lands',
  rise: 'comes up from below',
  'from-left': 'slides in from the left',
  'from-right': 'slides in from the right',
} as const;
export type Enter = keyof typeof ENTERS;

export const LIGHTS = {
  day: 'normal (default)',
  candle: 'dark with a warm circle in the middle, for no electricity',
  night: 'dark blue',
  alarm: 'red, pulsing',
} as const;

export const CAMERAS = {
  still: 'no movement',
  push: 'slowly closer (default)',
  pull: 'slowly away',
  shake: 'short earthquake at the start of the shot',
} as const;

export const EFFECTS = {
  confetti: 'falling paper',
  hearts: 'rising hearts',
  dust: 'drifting dust balls',
  sparks: 'flashes in the air',
} as const;

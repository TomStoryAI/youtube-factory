/**
 * Voice of film 006. The spoken phrases set the clock: every phrase has its place in the film,
 * and the pictures (tools/gsap/e006.tsx) and the score (score.mjs) follow through `story`.
 */
export const seconds = 31.6;

/** Film second and the second of the story that is shown then. */
const CLOCK = [
  [0, 0],
  [3.3, 3.3],
  [10.8, 9.3],
  [20, 18.5],
  [25.1, 23.5],
  [seconds, 30],
];
const between = (from, to) => (t) => {
  const i = Math.max(
    1,
    Math.min(
      CLOCK.length - 1,
      CLOCK.findIndex((p) => t < p[from]),
    ),
  );
  const k = CLOCK.findIndex((p) => t < p[from]) < 0 ? CLOCK.length - 1 : i;
  const [a, b] = [CLOCK[k - 1], CLOCK[k]];
  return a[to] + ((t - a[from]) / (b[from] - a[from])) * (b[to] - a[to]);
};
export const story = between(0, 1);
export const filmTime = between(1, 0);

/** Where each phrase begins in the film. */
export const PHRASES = [
  [0.05, 'They were typing.'],
  [1.45, 'Then they stopped.'],
  [3.45, 'Your brain fills in the rest.'],
  [5.4, 'Always with the worst.'],
  [7.4, "They're mad."],
  [8.45, 'They forgot me. They never liked me.'],
  [11.1, 'But what really happened?'],
  [14.5, 'They wrote to you.'],
  [15.6, 'And deleted it.'],
  [18.5, 'Four times.'],
  [19.8, 'They were just as nervous as you.'],
  [21.85, 'Everybody is waiting for the other one.'],
  [25.15, 'A small hello means more than you think.'],
  [28.65, 'So you start typing.'],
  [30, 'And then'],
  [30.65, 'you stop.'],
];

/** Recordings (ElevenLabs, eleven_v4): from and to of every phrase in the file. */
export const TAKES = {
  kristen: [
    [0.04, 1.02],
    [1.5, 2.42],
    [2.92, 4.73],
    [4.92, 6.84],
    [6.92, 7.82],
    [7.98, 10.38],
    [10.65, 12.4],
    [12.75, 13.6],
    [13.95, 14.76],
    [14.95, 16.04],
    [16.32, 18.1],
    [18.39, 21.05],
    [21.37, 23.83],
    [24.06, 25.22],
    [25.52, 26.08],
    [26.35, 27.05],
  ],
  jamie: [
    [0.1, 1.12],
    [1.58, 2.46],
    [2.93, 4.73],
    [4.87, 6.39],
    [6.46, 7.46],
    [7.47, 9.58],
    [10.12, 11.41],
    [11.74, 12.56],
    [12.9, 13.74],
    [13.9, 14.88],
    [15.29, 16.82],
    [17.07, 19.46],
    [19.71, 22.01],
    [22.25, 23.45],
    [23.8, 24.31],
    [24.58, 25.09],
  ],
};
export const VOICE = 'kristen';

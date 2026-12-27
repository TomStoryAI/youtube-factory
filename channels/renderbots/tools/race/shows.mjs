/** What can be filmed: the long cup in 16:9 and short single races in 9:16. */
import { ROUNDS } from './cup.mjs';
import { MONTHS } from './year.mjs';

export const INTRO = 5.5; // flight over the track before each round
export const BOARD = 6; // who is through, who is out
export const PODIUM = 13;
export const MONTH = 3; // name and rule of a month
export const OUT = 2.6; // who did not get through it

export const SHOWS = {
  cup1: {
    size: [1920, 1080],
    seed: 1,
    rounds: ROUNDS,
    teams: undefined, // all 24
  },
  year1: {
    size: [1920, 1080],
    seed: 2027,
    year: true,
    title: ['24 COUNTRIES', '12 MONTHS. 12 TRAPS.', 'Who reaches 2027?'],
    preview: ['12 MONTHS', '1 REACHES 2027'],
    win: 'REACHES 2027 FIRST!',
    champion: 'FIRST INTO 2027',
    ask: 'Which country should be first next year? Write it below.',
    gap: 4.2,
    music: 1,
    rounds: MONTHS,
  },
  luck1: {
    size: [1080, 1920],
    seed: 31,
    hook: '2027 GOES TO...',
    win: 'OWNS 2027!',
    end: 'Full race: 12 months, 12 traps',
    gap: 4,
    tail: 3.2,
    music: 1,
    teams: ['FRA', 'ITA', 'KOR', 'TUR', 'IDN', 'PAK', 'ARG', 'POL'],
    rounds: [
      {
        name: 'New Year',
        keep: 1,
        look: MONTHS[11].look,
        weather: 'snow',
        plan: [
          ['pistons', 3],
          ['pendulums', 3],
          ['bumpers', 3],
          ['wheel'],
          ['split', 2.2],
          ['zigzag', 2],
          ['pendulums', 2],
          ['pins', 4],
        ],
      },
    ],
  },
  short1: {
    size: [1080, 1920],
    seed: 11,
    hook: 'PICK ONE. QUICK!',
    win: 'WINS!',
    end: '24 countries. 1 cup. Full race on the channel',
    gap: 4,
    tail: 3.2,
    teams: ['USA', 'IND', 'BRA', 'GBR', 'DEU', 'JPN', 'PHL', 'CAN'],
    rounds: [
      {
        name: 'The Sprint',
        keep: 1,
        plan: [
          ['pins', 3],
          ['wheel'],
          ['bumpers', 3],
          ['zigzag', 3],
          ['sliders', 3],
          ['spinners', 2],
          ['bumpers', 3],
          ['pins', 4],
        ],
      },
    ],
  },
};

/** Film seconds of every part. Shorts start with the gate already opening and have no boards. */
export function timeline(show, rounds) {
  const parts = [];
  let t = 0;
  const push = (kind, seconds, round, from = 0) => {
    parts.push({ kind, start: t, seconds, round, from });
    t += seconds;
  };
  const short = show.size[1] > show.size[0];
  rounds.forEach((round, i) => {
    if (short) {
      push('race', round.seconds - 1.6, i, 1.6);
      return;
    }
    push('intro', show.year ? (i ? MONTH : INTRO) : INTRO, i);
    push('race', round.seconds, i);
    if (i < rounds.length - 1) push('board', show.year ? OUT : BOARD, i);
  });
  if (!short) push('podium', PODIUM, rounds.length - 1);
  return { parts, seconds: t };
}

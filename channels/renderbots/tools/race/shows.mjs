/** What can be filmed: the long cup in 16:9 and short single races in 9:16. */
import { ROUNDS } from './cup.mjs';

export const INTRO = 5.5; // flight over the track before each round
export const BOARD = 6; // who is through, who is out
export const PODIUM = 13;

export const SHOWS = {
  cup1: {
    size: [1920, 1080],
    seed: 1,
    rounds: ROUNDS,
    teams: undefined, // all 24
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
    push('intro', INTRO, i);
    push('race', round.seconds, i);
    if (i < rounds.length - 1) push('board', BOARD, i);
  });
  if (!short) push('podium', PODIUM, rounds.length - 1);
  return { parts, seconds: t };
}

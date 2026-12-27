/** A knockout cup: every round has its own track, the last ones across the line are out. */
import { race } from './physics.mjs';
import { buildTrack } from './track.mjs';

export const ROUNDS = [
  {
    name: 'The Drop',
    keep: 20,
    plan: [
      ['pins', 9],
      ['zigzag', 4],
      ['slats', 6],
      ['bumpers', 5],
      ['funnel'],
      ['pins', 8],
      ['zigzag', 4],
      ['slats', 6],
      ['bumpers', 4],
      ['funnel'],
      ['pins', 7],
    ],
  },
  {
    name: 'The Mills',
    keep: 16,
    plan: [
      ['zigzag', 4],
      ['spinners', 5],
      ['wheel'],
      ['pins', 7],
      ['funnel'],
      ['spinners', 5],
      ['slats', 6],
      ['wheel'],
      ['spinners', 3],
      ['zigzag', 4],
      ['pins', 6],
    ],
  },
  {
    name: 'Pinball Alley',
    keep: 12,
    plan: [
      ['bumpers', 7],
      ['stairs', 6],
      ['bumpers', 6],
      ['funnel'],
      ['bumpers', 7],
      ['zigzag', 4],
      ['wheel'],
      ['bumpers', 7],
      ['stairs', 4],
      ['zigzag', 3],
      ['bumpers', 5],
    ],
  },
  {
    name: 'Mind the Gap',
    keep: 8,
    plan: [
      ['sliders', 6],
      ['zigzag', 5],
      ['sliders', 6],
      ['pins', 8],
      ['sliders', 6],
      ['stairs', 6],
      ['slats', 6],
      ['sliders', 5],
      ['zigzag', 3],
      ['pins', 6],
    ],
  },
  {
    name: 'Two Ways Down',
    keep: 4,
    plan: [
      ['stairs', 5],
      ['split'],
      ['pins', 7],
      ['split'],
      ['wheel'],
      ['split'],
      ['zigzag', 4],
      ['spinners', 3],
      ['split'],
      ['stairs', 6],
      ['pins', 6],
      ['slats', 6],
      ['wheel'],
    ],
  },
  {
    name: 'The Final',
    keep: 1,
    plan: [
      ['zigzag', 5],
      ['spinners', 3],
      ['bumpers', 5],
      ['wheel'],
      ['sliders', 5],
      ['split'],
      ['slats', 6],
      ['stairs', 5],
      ['pins', 8],
      ['wheel'],
      ['zigzag', 5],
      ['spinners', 3],
    ],
  },
];

/**
 * Plays the whole cup. `seed` is the only choice, and it is taken before anybody knows the winner.
 * The final ends `tail` seconds after the winner; whoever is down by then has a real place too.
 */
export function playCup(teams, { seed = 1, rounds = ROUNDS, tail = 9 } = {}) {
  let field = teams.map((_, i) => i);
  return rounds.map((round, i) => {
    const track = buildTrack({ seed: seed * 100 + i, plan: round.plan, opens: round.opens });
    const last = i === rounds.length - 1;
    const result = race(track, field.length, {
      seed: seed * 1000 + i,
      places: round.keep,
      air: round.air,
      tail: last ? tail : 2.5,
    });
    const starters = field;
    const order = result.order.map(({ racer, t }) => ({ team: starters[racer], t }));
    const through = order.slice(0, round.keep).map((o) => o.team);
    const out = starters.filter((team) => !through.includes(team));
    field = starters.filter((team) => through.includes(team));
    return { ...round, ...result, track, starters, order, through, out };
  });
}

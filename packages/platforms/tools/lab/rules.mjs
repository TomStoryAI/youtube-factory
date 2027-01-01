/**
 * The rules of the film pipeline, without files and without network: the same input always gives the same answer.
 * Where a limit comes from is written next to it. Hard limits stop a film, soft ones only warn.
 */
import { createHash } from 'node:crypto';

/** A film passes its theory's test when this many percent stayed, and fails it below the second mark. */
export const HOLDS = 62;
export const WRONG = 58;
/** The first reading is a hint, after a day it counts: rates still move by several points in the first hours. */
export const EARLY_HOURS = 2;
export const FINAL_HOURS = 24;

export function judge(stayed, hours) {
  if (!Number.isFinite(stayed) || hours < EARLY_HOURS) return null;
  const result = stayed >= HOLDS ? 'holds' : stayed <= WRONG ? 'wrong' : 'open';
  return { result, final: hours >= FINAL_HOURS };
}

/** Wrong twice: dead. Held three times and at most one miss per three: proven. Everything else stays a guess. */
export function standing({ tests = [] }) {
  const count = (result) => tests.filter((t) => t.final && t.result === result).length;
  const [good, bad] = [count('holds'), count('wrong')];
  if (good >= 3 && bad * 3 <= good) return 'proven';
  if (bad >= 2 && bad > good) return 'dead';
  return 'open';
}

/** One entry per film; a final reading replaces an early one, never the other way round. */
export function noteTest(theory, episode, verdict) {
  const old = theory.tests.find((t) => t.episode === episode);
  if (old?.final) return false;
  if (old && old.result === verdict.result && old.final === verdict.final) return false;
  theory.tests = [
    ...theory.tests.filter((t) => t.episode !== episode),
    { episode, ...verdict },
  ].sort((a, b) => a.episode.localeCompare(b.episode));
  return true;
}

/**
 * Ten ideas with ten mechanisms, then one. Says what is missing.
 * "stake": who can lose what, visible in the very first picture. Film 033 showed its stake after 13 seconds and lost.
 */
export function ideaFaults(sheet) {
  const bad = [];
  const ideas = sheet?.ideas ?? [];
  if (ideas.length < 10) bad.push(`ten ideas, not ${ideas.length}`);
  for (const [i, idea] of ideas.entries())
    for (const key of ['name', 'mechanism', 'first', 'stake', 'surprise', 'like'])
      if (!String(idea[key] ?? '').trim()) bad.push(`idea ${i + 1} has no "${key}"`);
  const kinds = ideas.map((i) => String(i.mechanism).trim().toLowerCase());
  if (new Set(kinds).size < kinds.length) bad.push('two ideas share a mechanism');
  return bad;
}

export function pickFaults(sheet) {
  if (!sheet?.ideas?.some((i) => i.name === sheet.pick)) return ['"pick" names none of the ideas'];
  return String(sheet.why ?? '').length < 40
    ? ['"why" explains the pick with our numbers or the market']
    : [];
}

/** The bet names the theory it tests. A dead theory gets no more films. */
export function betFaults(bet, theories) {
  const bad = [];
  if (!bet?.fresh) bad.push('"fresh": what none of ours had');
  if (!(bet?.views24h > 0)) bad.push('"views24h": what counts as won');
  if (!(bet?.forecast >= 10 && bet.forecast <= 90))
    bad.push('"forecast": how many percent will stay? Written before the release, never changed');
  const theory = theories.find((t) => t.id === bet?.theory);
  if (!theory) bad.push(`"theory": one of ${theories.map((t) => t.id).join(', ')}`);
  else if (standing(theory) === 'dead')
    bad.push(`"${theory.id}" was wrong twice: test another one`);
  return bad;
}

/** Below this link on films we know, the blind jury is asked again. */
export const WEAK = 0.35;

/**
 * The jury has to rank the known films well enough, and the new opening above the bottom third of them. Not higher: it finds
 * losers, but its best third held no more people than its middle one (2026-12-30).
 */
export function openingFaults(jury, hash) {
  if (!hash) return ['no work/opening.mp4: the first two seconds, before the rest is built'];
  if (jury?.opening !== hash) return ['the blind jury has not seen this opening'];
  if (jury.link < WEAK) return ['the jury was too weak on the films we know: ask again'];
  if (jury.beaten * 3 < jury.of)
    return [`better than only ${jury.beaten} of ${jury.of} openings: change it or drop the idea`];
  return [];
}

/** [name of the fact, lowest, highest, hard?, why] */
export const LIMITS = [
  ['width', 1080, 2160, true, 'upright, 1080 x 1920 or 4K'],
  ['height', 1920, 3840, true, 'upright, 1080 x 1920 or 4K'],
  ['pictures per second', 60, 60, true, 'every channel renders 60'],
  ['seconds long', 20, 60, true, 'the owner: never below 20 seconds'],
  ['loudness (LUFS)', -20, -12, true, 'the owner: not too loud'],
  ['peak (dB)', -60, -0.3, true, 'no distortion'],
  ['treble share (%)', 0, 6, true, 'the owner: nothing shrill'],
  ['sound starts (s)', 0, 0.6, true, 'the first second decides'],
  [
    'moves first half second',
    1,
    200,
    false,
    'no movement at the start (hint: our second best film had none)',
  ],
  ['loop', 0.88, 1, false, 'the last picture runs into the first (only with "perfect-loop")'],
  ['light first second', 45, 230, false, 'dark first pictures did worse (hint)'],
  ['detail first picture', 0, 11, false, 'crowded first pictures did worse (hint)'],
  [
    'first second vs film (dB)',
    -14,
    -3,
    false,
    'films that start quiet and grow did better (hint)',
  ],
];

export function filmFaults(facts, levers = []) {
  const [hard, soft] = [[], []];
  for (const [name, low, high, must, why] of LIMITS) {
    if (name === 'loop' && !levers.includes('perfect-loop')) continue;
    const value = facts[name];
    if (Number.isFinite(value) && value >= low && value <= high) continue;
    (must ? hard : soft).push(
      `${name}: ${value ?? 'not measured'}, wanted ${low} to ${high}. ${why}`,
    );
  }
  return { hard, soft };
}

/** The name of one exact version of a film. The pipeline and the release must build it the same way. */
export const filmHash = (bytes) => createHash('sha256').update(bytes).digest('hex').slice(0, 16);

/**
 * Rounds of the blind look-and-sound judge, and how far apart the owner's good and bad films must be in their mean. One round
 * jumps a lot (film 034: look 62, then 31), so all rounds are averaged; none is left out because it does not suit.
 */
export const ROUNDS = 4;
export const TELLS = 10;
const average = (list) => list.reduce((sum, v) => sum + v, 0) / list.length;
/** Does the judge see (or hear) what the owner sees? */
export function tells(rows, sense) {
  const of = (kind) => rows.filter((r) => r.owner[sense] === kind).map((r) => r[sense]);
  const [good, bad] = [of('good'), of('bad')];
  return good.length > 0 && bad.length > 0 && average(good) - average(bad) >= TELLS;
}
/** Where a film stands in one round: 0 is what the owner threw out, 1 is what he likes. */
export function grade(rows, name) {
  const film = rows.find((r) => r.name === name);
  const senses = ['look', 'sound'].map((sense) => {
    const of = (kind) => average(rows.filter((r) => r.owner[sense] === kind).map((r) => r[sense]));
    return (film[sense] - of('bad')) / (of('good') - of('bad'));
  });
  return average(senses);
}
/** How far a film has to be on the way from what the owner threw out (0) to what he likes (1), in both senses. */
export const PASS = 0.75;
export function sensesFaults(sheet, hash) {
  if (!sheet || sheet.film !== hash) return ['nobody has judged look and sound of this version'];
  // The owner has seen and heard this very version: his word beats every judge.
  if (sheet.owner)
    return ['look', 'sound']
      .filter((sense) => sheet.owner[sense] !== 'good')
      .map((sense) =>
        sheet.owner[sense]
          ? `${sense}: the owner does not like it. Rebuild it`
          : `${sense}: the owner has not said anything about it yet. Ask him`,
      );
  if (sheet.rounds.length < ROUNDS)
    return [`look and sound: ${sheet.rounds.length} of ${ROUNDS} rounds judged`];
  const bad = [];
  for (const sense of ['look', 'sound']) {
    const of = (kind) => average(sheet.rounds.map((r) => average([r[sense][kind]].flat())));
    const [mine, good, poor] = [of('film'), of('good'), of('bad')];
    if (good - poor < TELLS) {
      // He said in his own words that nobody has to wait for him. A judge who tells good from bad still stops the film.
      if (sheet.waived?.said && sheet.waived.at) continue;
      bad.push(
        `${sense}: the judge does not see what the owner sees (${good.toFixed(0)} against ${poor.toFixed(0)}), the owner decides`,
      );
      continue;
    }
    const line = poor + PASS * (good - poor);
    if (mine < line)
      bad.push(
        `${sense}: ${mine.toFixed(0)}, needed ${line.toFixed(0)}. Rebuild it; an opinion does not overrule this`,
      );
  }
  return bad;
}

/** What the council said and what was done with it. */
export function councilFaults(council, hash) {
  if (!council?.film) return ['the council has not seen the film'];
  const bad = [];
  if (!council.film.seen?.includes(hash)) bad.push('the council saw another version of the film');
  if (!council.taken?.length && !council.rejected?.length)
    bad.push('write down in work/council.json what you took and what you rejected, and why');
  return bad;
}

export const STAGES = [
  'learn',
  'scout',
  'idea',
  'pick',
  'bet',
  'opening',
  'build',
  'check',
  'senses',
  'council',
  'cover',
  'release',
  'spread',
  'judge',
];

/** The first stage that is not done. Later ones do not count before it is. */
export const next = (state) => STAGES.find((s) => !state[s]?.done);

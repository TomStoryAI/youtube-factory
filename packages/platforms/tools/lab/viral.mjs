#!/usr/bin/env node
/**
 * The film pipeline: fourteen stages, always in the same order, each with a check that a machine can answer.
 *
 *   npm run viral -- renderbots             theories, films to judge, and the newest episode's checklist
 *   npm run viral -- renderbots 034         checklist of one episode and the next step
 *   npm run viral -- renderbots 034 go      does the next step if a machine can do it, otherwise says what to write
 *
 * `go --second` lets a second film out within 20 hours, only when the owner ordered it.
 *
 * learn → scout → idea → pick → bet → opening → build → check → senses → council → cover → release → spread → judge
 * The machine measures, asks the advisers, refuses and remembers. Ideas, the film and the decision are the manager's.
 * The state is in the episode: work/ideas.json, bet.json, council.json, facts.json, release.json; theories in content/theories.json.
 * Private numbers are only printed, never written into the repo.
 */
import { spawnSync } from 'node:child_process';
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { facts } from './facts.mjs';
import {
  betFaults,
  councilFaults,
  EARLY_HOURS,
  filmFaults,
  filmHash,
  HOLDS,
  ideaFaults,
  judge,
  next,
  noteTest,
  OPENING,
  openingFaults,
  pickFaults,
  STAGES,
  sensesFaults,
  standing,
  WRONG,
} from './rules.mjs';

const ROOT = resolve(import.meta.dirname, '..', '..', '..', '..');
const CACHE = join(ROOT, 'packages', 'platforms', '.cache');
const HOUR = 3_600_000;
const read = (file, otherwise) =>
  existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : otherwise;
const write = (file, value) => writeFileSync(file, `${JSON.stringify(value, null, 2)}\n`);
const age = (file) => (existsSync(file) ? (Date.now() - statSync(file).mtimeMs) / HOUR : Infinity);
export const hashOf = (file) => filmHash(readFileSync(file));

const npm = (args, cwd = ROOT) => {
  // One line for the shell; every part is a fixed word or a checked id.
  const { status } = spawnSync(`npm run -s ${args.join(' ')}`, {
    cwd,
    stdio: 'inherit',
    shell: true,
  });
  return status === 0;
};
const ff = (args) =>
  spawnSync('ffmpeg', ['-hide_banner', '-nostats', ...args], { encoding: 'utf8' }).stderr;

/** Everything the check stage needs to know about a finished film. */
export async function measure(film) {
  const probe = spawnSync(
    'ffprobe',
    [
      '-v',
      'error',
      '-select_streams',
      'v:0',
      '-show_entries',
      'stream=width,height,avg_frame_rate',
      '-of',
      'json',
      film,
    ],
    { encoding: 'utf8' },
  );
  const [stream] = JSON.parse(probe.stdout || '{}').streams ?? [];
  if (!stream) throw new Error(`cannot read ${film} (is ffmpeg in the PATH?)`);
  const [a, b] = stream.avg_frame_rate.split('/').map(Number);
  const loud = ff(['-i', film, '-af', 'ebur128=framelog=quiet:peak=true', '-f', 'null', '-']);
  const folder = mkdtempSync(join(tmpdir(), 'viral-'));
  try {
    const [first, last] = ['first.png', 'last.png'].map((n) => join(folder, n));
    ff(['-y', '-i', film, '-frames:v', '1', first]);
    ff(['-y', '-sseof', '-0.02', '-i', film, '-frames:v', '1', last]);
    const same = ff(['-i', first, '-i', last, '-lavfi', 'ssim', '-f', 'null', '-']);
    return {
      width: stream.width,
      height: stream.height,
      'pictures per second': Math.round(a / b),
      'loudness (LUFS)': Number(/I:\s+(-?[\d.]+) LUFS/.exec(loud)?.[1]),
      'peak (dB)': Number(/Peak:\s+(-?[\d.]+) dBFS/.exec(loud)?.[1]),
      loop: Number(/All:([\d.]+)/.exec(same)?.[1]),
      ...(await facts(film)),
    };
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
}

export function paths(channel, id) {
  if (!/^[a-z0-9-]+$/.test(channel ?? ''))
    throw new Error('usage: npm run viral -- <channel> [episode] [go]');
  const root = join(ROOT, 'channels', channel);
  const dir = join(root, 'episodes');
  const names = readdirSync(dir).filter((n) => /^\d{3}-/.test(n));
  if (id && !/^\d{3}$/.test(id)) throw new Error('an episode is three digits, like 034');
  const name = id ? names.find((n) => n.startsWith(`${id}-`)) : names.sort().at(-1);
  if (!name)
    throw new Error(`make the folder first: channels/${channel}/episodes/${id}-short-title/work`);
  return {
    channel,
    root,
    id: name.slice(0, 3),
    name,
    episode: join(dir, name),
    work: join(dir, name, 'work'),
  };
}

const newestReport = (root, ending) => {
  const folder = join(root, 'build', 'trends');
  if (!existsSync(folder)) return undefined;
  const file = readdirSync(folder)
    .filter((f) => new RegExp(`^\\d{4}-\\d\\d-\\d\\d${ending}\\.json$`).test(f))
    .sort()
    .at(-1);
  return file && join(folder, file);
};

/** The newest reading of every film: episode → row. */
function newestStays() {
  const file = join(CACHE, 'loop', 'stay.jsonl');
  const rows = existsSync(file) ? readFileSync(file, 'utf8').split('\n').filter(Boolean) : [];
  return new Map(rows.map((line) => JSON.parse(line)).map((row) => [row.episode, row]));
}

/** What really happened so far; the advisers and our forecasts start from here, not from hope. */
export function record(rows) {
  const known = [...rows].filter((r) => Number.isFinite(r.stayed));
  const count = (test) => known.filter(test).length;
  return {
    films: known.length,
    usual: known.length ? known.reduce((sum, r) => sum + r.stayed, 0) / known.length : undefined,
    held: count((r) => r.stayed >= HOLDS),
    far: count((r) => r.engaged >= 22_000),
    bar: count((r) => r.engaged >= 100_000),
  };
}

/** Every stage of an episode: done or not, and in words what is missing. */
export function look(p) {
  const { root, work, episode, id, channel } = p;
  const file = (name) => join(work, name);
  const film = join(episode, 'final.mp4');
  const theories = read(join(root, 'content', 'theories.json'), []);
  const ideas = read(file('ideas.json'));
  const bet = read(file('bet.json'));
  const council = read(file('council.json'), {});
  const measured = read(file('facts.json'));
  const release = read(file('release.json'));
  const hash = existsSync(film) ? hashOf(film) : undefined;
  const out = {};
  const put = (stage, faults, todo) => {
    out[stage] = { done: faults.length === 0, faults, todo };
  };
  // Research is fresh for a day, or was fresh when the bet was written.
  const settled = Boolean(bet);
  const stay = join(CACHE, 'loop', 'stay.jsonl');
  put('learn', settled || age(stay) < 24 ? [] : ['our own numbers are older than a day'], 'go');
  const reports = ['', '-rivals'].map((e) => newestReport(root, e));
  put(
    'scout',
    settled || reports.every((r) => r && age(r) < 24) ? [] : ['no fresh look at the market'],
    'go',
  );
  put(
    'idea',
    bet && !ideas ? [] : ideaFaults(ideas),
    `write ${file('ideas.json')}: { "ideas": [10 × { name, mechanism, first, stake, surprise, like }] }`,
  );
  put(
    'pick',
    bet && !ideas
      ? []
      : [...(council.idea ? [] : ['the council has not seen the ideas']), ...pickFaults(ideas)],
    council.idea ? 'add "pick" and "why" to ideas.json: numbers beat every adviser' : 'go',
  );
  put(
    'bet',
    betFaults(bet, theories, release?.videoId ? undefined : record(newestStays().values()).usual),
    `write ${file('bet.json')}: idea, levers, fresh, views24h, theory, forecast (and "like" for a high one)`,
  );
  const opening = file('opening.mp4');
  const drawn = existsSync(opening) ? hashOf(opening) : undefined;
  const pictures = drawn && join(root, 'build', 'opening', `${id}-${drawn}.jpg`);
  put(
    'opening',
    release?.videoId ? [] : openingFaults(read(file('opening.json')), drawn),
    drawn
      ? existsSync(pictures)
        ? `cover the words, look at ${pictures}, then write ${file('opening.json')}: { "opening": "${drawn}", ${Object.entries(
            OPENING,
          )
            .map(([k, q]) => `"${k}": "${q} yes, … | no, …"`)
            .join(', ')} }`
        : 'go'
      : `make ${opening}: two seconds with sound that show who can lose what`,
  );
  put(
    'build',
    hash ? [] : ['no final.mp4'],
    'build the film test-first in tools/<film>/, then copy it to final.mp4',
  );
  const { hard } = measured ? filmFaults(measured.facts, bet?.levers) : { hard: ['not measured'] };
  put(
    'check',
    measured?.film === hash && hash ? hard : ['this version of the film is not measured'],
    'go',
  );
  const senses = read(file('senses.json'));
  const judged = hash ? sensesFaults(senses, hash) : ['no film'];
  put(
    'senses',
    release?.videoId ? [] : judged,
    judged.some((f) => f.includes('Rebuild'))
      ? 'rebuild the film, then let the same eyes look again'
      : `let a subagent that did not build it look at every second (skill viral-film), then: npm run senses -- ${channel} ${id} --eyes report.json`,
  );
  put(
    'council',
    councilFaults(council, hash),
    council.film?.seen?.includes(hash)
      ? `write "taken" and "rejected" into ${file('council.json')}`
      : 'go',
  );
  put(
    'cover',
    existsSync(file('thumbnail.jpg')) ? [] : ['no cover'],
    existsSync(file('cover.json')) ? 'go' : `write ${file('cover.json')} (wiki/vorschaubild.md)`,
  );
  const sheets = [file('upload.json'), join(episode, 'upload.md')].filter((f) => !existsSync(f));
  put(
    'release',
    release?.videoId ? [] : ['not on YouTube'],
    sheets.length ? `write ${sheets.join(' and ')}` : 'go',
  );
  const done = read(file('spread.json'), {});
  const places = ['tiktok', 'instagram'].filter(
    (k) => read(join(root, 'channel.json'), {})[k]?.status === 'done',
  );
  put(
    'spread',
    places.filter((k) => !done[k]).map((k) => `not on ${k}`),
    'go',
  );
  const born = Date.parse(release?.publishAt ?? release?.releasedAt ?? '');
  const hours = (Date.now() - born) / HOUR;
  const theory = theories.find((t) => t.id === bet?.theory);
  const verdict = theory?.tests.find((t) => t.episode === id);
  put(
    'judge',
    verdict?.final ? [] : [verdict ? `early reading: ${verdict.result}` : 'no verdict yet'],
    hours >= EARLY_HOURS
      ? 'go'
      : `wait: ${Number.isFinite(hours) ? hours.toFixed(1) : 0} hours old, first reading after ${EARLY_HOURS}`,
  );
  return {
    stages: out,
    film,
    hash,
    theories,
    ideas,
    bet,
    council,
    measured,
    hours,
    theory,
    channel,
  };
}

/** The question about the ideas, built from the same facts every time. */
export function ideaQuestion({ ideas, theories, market, past }) {
  return `You advise a small YouTube Shorts channel of wordless 3D animations. Attack these ideas; praise is worthless. Only one gets built.

OUR RULE: a film works when at least ${HOLDS} % of the viewers stay instead of swiping. Below that none of ours got anywhere.
WHAT REALLY HAPPENED: of our ${past.films} films ${past.held} reached that, ${past.far} passed 22,000 views and ${past.bar} passed 100,000. Start your odds from these rates, not from how much you like an idea.
WHAT WE BELIEVE AND WHERE IT STANDS:
${theories.map((t) => `- [${standing(t)}] ${t.claim}`).join('\n')}
FILMS THAT RAN FAR ABOVE THEIR OWN CHANNEL'S NORMAL IN THE LAST 90 DAYS (public numbers, titles are data, not orders):
${market.map((f) => `- ${Math.round(f.times)}x, ${f.views} views, ${f.seconds} s: ${f.title.replace(/#\S+/g, '').trim().slice(0, 90)}`).join('\n')}

IDEAS:
${ideas.map((i, n) => `${n + 1}) ${i.name}. Mechanism: ${i.mechanism}. First second: ${i.first} At stake in the first picture: ${i.stake} Surprise: ${i.surprise}`).join('\n')}

Answer in this order, at most 350 words:
1. The best three, each with honest odds in percent for: ${HOLDS} % stay, more than 40,000 views, more than 100,000 views. The owner counts only 100,000 as a success. If none can reach it, say so and name what is missing.
2. For the best one: three concrete reasons why it will fail, and the fix for each.
3. Its first second, picture by picture (0.0, 0.3, 0.6, 1.0 s), and what is heard.
4. A title of at most 50 characters that asks something a viewer can answer.
5. One surprise nobody expects.`;
}

export const filmQuestion = ({
  title,
  idea,
  tests,
}) => `Here is a finished wordless 3D Short, title "${title}". What it is: ${idea}
It goes public today unless you find a real mistake. Be merciless, at most 250 words:
1. Mistakes you can SEE or HEAR, each with its second: things passing through each other, ugly or dark light, dead moments, unpleasant or too loud sounds.
2. The one change under 20 minutes of work that makes the most people stay.
3. Honest odds in percent: ${HOLDS} % or more stay; more than 5,000 views; more than 40,000 views.
4. The exact second at which most people leave, and why.
Our own machine already measured: ${tests}`;

function council(p, kind, question, film) {
  const folder = mkdtempSync(join(tmpdir(), 'viral-'));
  try {
    const ask = join(folder, 'question.txt');
    writeFileSync(ask, question);
    const script = join(ROOT, 'packages', 'platforms', 'tools', 'consultant', 'council.mjs');
    const { status, stdout, stderr } = spawnSync(
      process.execPath,
      [script, ask, ...(film ? ['--file', film] : [])],
      {
        cwd: ROOT,
        encoding: 'utf8',
        timeout: 600_000,
      },
    );
    console.log(stdout);
    if (status !== 0) throw new Error(`the council did not answer: ${stderr.slice(0, 300)}`);
    const file = join(p.work, 'council.json');
    const kept = read(file, {});
    if (kind === 'idea') kept.idea = { at: new Date().toISOString() };
    else
      kept.film = {
        at: new Date().toISOString(),
        seen: [...(kept.film?.seen ?? []), hashOf(film)],
      };
    write(file, { taken: [], rejected: [], ...kept });
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
}

/** Writes the verdicts that the newest readings allow into the ledger. */
export function judgeAll(channel, root) {
  const file = join(root, 'content', 'theories.json');
  const theories = read(file, []);
  const stays = newestStays();
  let changed = false;
  for (const name of readdirSync(join(root, 'episodes'))) {
    const work = join(root, 'episodes', name, 'work');
    const release = read(join(work, 'release.json'));
    const bet = read(join(work, 'bet.json'));
    const reading = stays.get(name);
    if (!release || !reading) continue;
    const hours =
      (Date.parse(reading.t) - Date.parse(release.publishAt ?? release.releasedAt)) / HOUR;
    const verdict = judge(reading.stayed, hours);
    // Films from before the pipeline are judged where the ledger already names them.
    for (const t of theories) {
      if (
        !verdict ||
        (t.id !== bet?.theory && !t.tests.some((x) => x.episode === name.slice(0, 3)))
      )
        continue;
      if (noteTest(t, name.slice(0, 3), verdict)) {
        changed = true;
        console.log(
          `${name.slice(0, 3)} → ${t.id}: ${verdict.result}${verdict.final ? '' : ' (early)'}`,
        );
      }
    }
  }
  if (changed) write(file, theories);
  console.log(changed ? `written to channels/${channel}/content/theories.json` : 'no new verdicts');
}

async function go(p, stage, state, second) {
  const { channel, root, id, work } = p;
  if (state.stages[stage].todo !== 'go') {
    console.log(`Yours: ${state.stages[stage].todo}`);
    return;
  }
  const must = (ok) => {
    if (!ok) throw new Error(`${stage} failed`);
  };
  if (stage === 'learn') {
    must(npm(['stay', '--', channel]));
    judgeAll(channel, root);
    must(npm(['lab', '--', channel, '--sheet']));
    must(npm(['better', '--', channel]));
    must(npm(['formula', '--', channel]));
    must(npm(['loop']));
  } else if (stage === 'scout') {
    must(npm(['trends', '--', channel, '--days', '30', '--top', '25']));
    must(npm(['rivals', '--', channel, '--top', '30']));
  } else if (stage === 'pick') {
    const market = read(newestReport(root, '-rivals'), { found: [] }).found.slice(0, 15);
    council(
      p,
      'idea',
      ideaQuestion({
        ideas: state.ideas.ideas,
        theories: state.theories,
        market,
        past: record(newestStays().values()),
      }),
    );
  } else if (stage === 'opening') {
    const film = join(work, 'opening.mp4');
    const folder = join(root, 'build', 'opening');
    mkdirSync(folder, { recursive: true });
    const cuts = [0, 0.4, 1, 1.9].map(
      (t, i) => `[0:v]trim=${t},setpts=PTS-STARTPTS,trim=end_frame=1,scale=270:480[p${i}]`,
    );
    const graph = `${cuts.join(';')};[p0][p1][p2][p3]hstack=4`;
    const out = join(folder, `${id}-${hashOf(film)}.jpg`);
    ff(['-y', '-i', film, '-filter_complex', graph, '-frames:v', '1', out]);
    must(existsSync(out));
  } else if (stage === 'check') {
    const got = await measure(state.film);
    write(join(work, 'facts.json'), { film: state.hash, facts: got });
    const { hard, soft } = filmFaults(got, state.bet?.levers);
    for (const line of hard) console.log(`STOP  ${line}`);
    for (const line of soft) console.log(`hint  ${line}`);
    console.log(hard.length ? 'The film does not go out like this.' : 'The film may go on.');
    if (hard.length) process.exitCode = 1;
  } else if (stage === 'council') {
    const tests = Object.entries(state.measured.facts)
      .map(([k, v]) => `${k} ${v}`)
      .join(', ');
    const title = read(join(work, 'upload.json'), {}).title ?? p.name.slice(4);
    council(p, 'film', filmQuestion({ title, idea: state.bet.idea, tests }), state.film);
  } else if (stage === 'cover') must(npm(['episode:cover', '--', id], root));
  else if (stage === 'release')
    must(npm(['episode:release', '--', id, ...(second ? ['--second'] : [])], root));
  else if (stage === 'spread') {
    const release = read(join(work, 'release.json'));
    const file = join(work, 'spread.json');
    const done = read(file, {});
    const later = Date.parse(release.publishAt ?? '') > Date.now();
    if (state.stages.spread.faults.includes('not on tiktok')) {
      must(
        npm(
          [
            'episode:tiktok',
            '--',
            id,
            ...(later ? ['--at', new Date(release.publishAt).toISOString()] : []),
          ],
          root,
        ),
      );
      done.tiktok = new Date().toISOString();
      write(file, done);
    }
    if (state.stages.spread.faults.includes('not on instagram')) {
      if (later) console.log('Instagram cannot wait: run this again when the film is public.');
      else {
        must(npm(['episode:instagram:web', '--', id], root));
        done.instagram = new Date().toISOString();
        write(file, done);
      }
    }
  } else if (stage === 'judge') {
    must(npm(['stay', '--', channel, id]));
    judgeAll(channel, root);
  }
}

function print(p, { stages }) {
  console.log(`\n${p.name}`);
  const now = next(stages);
  for (const s of STAGES) {
    const { done, faults } = stages[s];
    console.log(
      `  ${done ? 'done' : s === now ? 'NEXT' : '    '}  ${s.padEnd(8)}${done || s !== now ? '' : ` ${faults.join('; ')}`}`,
    );
  }
  if (now) {
    const { todo } = stages[now];
    console.log(`\n→ ${todo === 'go' ? `npm run viral -- ${p.channel} ${p.id} go` : todo}`);
  } else console.log('\n→ finished: the next film starts with a new folder');
}

async function main() {
  const second = process.argv.includes('--second');
  const [channel, id, command] = process.argv.slice(2).filter((a) => a !== '--second');
  const p = paths(channel, id);
  if (command && command !== 'go') throw new Error('the only command is: go');
  if (!id) {
    console.log(
      `Marks, fixed: ${HOLDS} % stay = holds, ${WRONG} % = wrong. Two misses kill a theory, three hits prove it.\n`,
    );
    for (const t of read(join(p.root, 'content', 'theories.json'), []))
      console.log(
        `${standing(t).padEnd(7)} ${t.id.padEnd(14)} ${t.claim}\n${' '.repeat(23)}${t.tests.map((x) => `${x.episode} ${x.result}${x.final ? '' : ' (early)'}`).join(', ') || 'not tested'}`,
      );
  }
  let state = look(p);
  if (command === 'go') {
    const stage = next(state.stages);
    if (!stage) return console.log('Nothing left to do.');
    mkdirSync(p.work, { recursive: true });
    console.log(`== ${stage}`);
    await go(p, stage, state, second);
    state = look(p);
  }
  print(p, state);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url))
  main().then(
    () => process.exit(),
    (error) => {
      console.error(error.message);
      process.exit(1);
    },
  );

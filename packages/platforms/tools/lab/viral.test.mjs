import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { middle, outliers, seconds } from '../../cli/rivals.ts';
import { next } from './rules.mjs';
import { filmQuestion, hashOf, ideaQuestion, look, paths, record } from './viral.mjs';

const folders = [];
afterEach(() => {
  for (const f of folders.splice(0)) rmSync(f, { recursive: true, force: true });
});

function episode() {
  const root = mkdtempSync(join(tmpdir(), 'viral-test-'));
  folders.push(root);
  const dir = join(root, 'episodes', '901-a-film');
  mkdirSync(join(dir, 'work'), { recursive: true });
  mkdirSync(join(root, 'content'));
  const put = (name, value) => writeFileSync(join(dir, name), JSON.stringify(value));
  writeFileSync(
    join(root, 'content', 'theories.json'),
    JSON.stringify([{ id: 'x', claim: 'c', tests: [] }]),
  );
  writeFileSync(join(root, 'channel.json'), JSON.stringify({ tiktok: { status: 'done' } }));
  return {
    p: { channel: 'x', root, id: '901', name: '901-a-film', episode: dir, work: join(dir, 'work') },
    put,
  };
}

describe('the pipeline', () => {
  it('does not go on to the council before the film itself is measured', () => {
    const { p, put } = episode();
    put('work/bet.json', {
      idea: 'i',
      levers: ['a'],
      fresh: 'f',
      views24h: 1,
      theory: 'x',
      forecast: 50,
      like: '018',
    });
    expect(next(look(p).stages)).toBe('opening');
    put('work/opening.mp4', 'two seconds');
    expect(look(p).stages.opening.faults).toEqual([
      'nobody has looked at the four pictures of this opening',
    ]);
    const opening = hashOf(join(p.work, 'opening.mp4'));
    put('work/opening.json', {
      opening,
      moves: 'yes, it tips',
      finished: 'yes, it lies',
      next: 'yes, a sofa',
    });
    expect(next(look(p).stages)).toBe('build');
    put('final.mp4', 'one');
    expect(next(look(p).stages)).toBe('check');
    put('work/facts.json', { film: 'of another version', facts: {} });
    expect(look(p).stages.check.faults).toEqual(['this version of the film is not measured']);
  });
  it('asks for a bet on a theory of the ledger', () => {
    const { p, put } = episode();
    put('work/bet.json', { idea: 'i', levers: ['a'], fresh: 'f', views24h: 1, forecast: 50 });
    expect(look(p).stages.bet.faults[0]).toMatch('one of x');
  });
  it('spreads only to platforms that the channel has, and judges from the public hour', () => {
    const { p, put } = episode();
    put('work/release.json', {
      videoId: 'v',
      releasedAt: '2020-01-01T00:00:00Z',
      publishAt: new Date(Date.now() + 3_600_000).toISOString(),
    });
    const { stages } = look(p);
    expect(stages.spread.faults).toEqual(['not on tiktok']);
    expect(stages.judge.todo).toMatch('wait');
  });
  it('counts what really happened', () => {
    const rows = [
      { stayed: 70, engaged: 150_000 },
      { stayed: 40, engaged: 30_000 },
      { stayed: null, engaged: null },
    ];
    expect(record(rows)).toEqual({ films: 2, usual: 55, held: 1, far: 2, bar: 1 });
    expect(record([]).usual).toBeUndefined();
  });
  it('takes only plain channel names and episode numbers', () => {
    expect(() => paths('x; rm', '033')).toThrow('usage');
    expect(() => paths('renderbots', '33 && x')).toThrow('three digits');
  });
  it('asks the same question for the same facts', () => {
    const facts = {
      ideas: [{ name: 'n', mechanism: 'm', first: 'f', stake: 'z', surprise: 's' }],
      theories: [{ claim: 'c', tests: [] }],
      past: { films: 9, held: 2, far: 1, bar: 0 },
      market: [{ times: 12.3, views: 5, seconds: 20, title: 'A film #tag' }],
    };
    expect(ideaQuestion(facts)).toBe(ideaQuestion(facts));
    expect(ideaQuestion(facts)).toContain('- 12x, 5 views, 20 s: A film\n');
    expect(ideaQuestion(facts)).toContain('of our 9 films 2 reached that');
    expect(filmQuestion({ title: 't', idea: 'i', tests: 'loop 1' })).toContain('loop 1');
  });
});

describe('rivals', () => {
  it('reads lengths and middles', () => {
    expect([seconds('PT24S'), seconds('PT1M3S'), seconds('PT1H')]).toEqual([24, 63, 3600]);
    expect([middle([3, 1, 2]), middle([1, 2, 3, 4])]).toEqual([2, 2.5]);
  });
  it('measures a film against its own channel', () => {
    const now = Date.parse('2026-12-30');
    const film = (views, n) => ({
      id: `${n}`,
      title: 't',
      views,
      seconds: 20,
      published: '2026-12-10',
    });
    const films = [...[1, 2, 3, 4, 5, 6].map((n) => film(50_000, n)), film(900_000, 7)];
    const found = outliers([{ channel: 'c', subscribers: 1, films }], { now });
    expect(found).toHaveLength(1);
    expect(found[0].times).toBe(18);
    expect(outliers([{ channel: 'c', subscribers: 1, films: films.slice(4) }], { now })).toEqual(
      [],
    );
  });
});

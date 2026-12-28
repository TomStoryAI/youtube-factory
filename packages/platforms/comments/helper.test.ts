import { mkdirSync, mkdtempSync, utimesSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test, vi } from 'vitest';
import {
  claudePath,
  type HelperDeps,
  type OpenRow,
  PER_CHANNEL,
  readState,
  runHelper,
  systemPrompt,
  watch,
} from './helper';

const row = (key: string, text = 'nice', answered = false): OpenRow => ({
  key,
  author: '@x',
  text,
  video: 'Film',
  answered,
});
const channel = (slug: string) => ({
  slug,
  name: slug,
  channelId: `id-${slug}`,
  voice: `voice of ${slug}`,
});

function setup(over: Partial<HelperDeps> = {}) {
  const lines: string[] = [];
  const deps = {
    channels: [channel('a'), channel('b')],
    stateFile: join(mkdtempSync(join(tmpdir(), 'helper-')), 'state.json'),
    count: vi.fn(async (_id: string) => 1),
    list: vi.fn(async (slug: string) => [row(`${slug}1`)]),
    write: vi.fn(
      async (_system: string, input: string): Promise<unknown> => ({
        answers: (JSON.parse(input) as Array<{ comments: Array<{ key: string }> }>).flatMap((c) =>
          c.comments.map(({ key }) => ({ key, reply: `Hello ${key}`, like: true, note: '' })),
        ),
      }),
    ),
    post: vi.fn(async () => {}),
    log: (line: string) => void lines.push(line),
    ...over,
  };
  return { deps, lines };
}

test('all channels go to Haiku in one question and each gets its own answers', async () => {
  const { deps } = setup();
  expect(await runHelper(deps)).toBe(0);
  expect(deps.write).toHaveBeenCalledTimes(1);
  expect(deps.post).toHaveBeenCalledWith('a', [{ key: 'a1', reply: 'Hello a1', like: true }]);
  expect(deps.post).toHaveBeenCalledWith('b', [{ key: 'b1', reply: 'Hello b1', like: true }]);
});

test('without a new comment neither Chrome nor Haiku is touched', async () => {
  const { deps } = setup();
  await runHelper(deps);
  deps.count = vi.fn(async () => 2); // our own reply
  deps.list = vi.fn();
  await runHelper(deps);
  expect(deps.list).not.toHaveBeenCalled();
  expect(deps.write).toHaveBeenCalledTimes(1);
});

test('a channel without any comment is not opened', async () => {
  const { deps } = setup({ count: async () => 0 });
  await runHelper(deps);
  expect(deps.list).not.toHaveBeenCalled();
});

test('a deleted comment does not hide the next one', async () => {
  const { deps } = setup({ channels: [channel('a')] });
  await runHelper(deps);
  deps.count = async () => 1;
  await runHelper(deps);
  deps.count = async () => 2;
  await runHelper(deps);
  expect(deps.list).toHaveBeenCalledTimes(2);
});

test('a comment left alone is not shown to Haiku again, and its note is kept', async () => {
  const { deps, lines } = setup({
    channels: [channel('a')],
    write: vi.fn(async () => ({
      answers: [{ key: 'a1', reply: '', like: false, note: 'asks for a contract' }],
    })),
  });
  await runHelper(deps);
  expect(deps.post).not.toHaveBeenCalled();
  expect(lines.join()).toContain('asks for a contract');
  deps.count = async () => 9;
  await runHelper(deps);
  expect(deps.write).toHaveBeenCalledTimes(1);
});

test('bad replies are dropped, good ones still go out, and the channel stays open', async () => {
  const { deps } = setup({
    channels: [channel('a')],
    list: vi.fn(async () => [row('a1'), row('a2')]),
    write: vi.fn(async () => ({
      answers: [
        { key: 'a1', reply: 'see https://bad.example', like: true, note: '' },
        { key: 'a2', reply: 'The cat is flattered.', like: true, note: '' },
        { key: 'other', reply: 'Hi', like: true, note: '' },
      ],
    })),
  });
  await runHelper(deps);
  expect(deps.post).toHaveBeenCalledWith('a', [
    { key: 'a2', reply: 'The cat is flattered.', like: true },
  ]);
  expect(readState(deps.stateFile).counts.a).toBeUndefined();
});

test('an answered comment is never answered again and a flood is cut', async () => {
  const many = Array.from({ length: PER_CHANNEL + 5 }, (_, i) => row(`k${i}`));
  const { deps } = setup({
    channels: [channel('a')],
    list: vi.fn(async () => [row('old', 'x', true), ...many]),
  });
  await runHelper(deps);
  const sent = JSON.parse(vi.mocked(deps.write).mock.calls[0][1])[0].comments as Array<{
    key: string;
  }>;
  expect(sent).toHaveLength(PER_CHANNEL);
  expect(sent.some((c) => c.key === 'old')).toBe(false);
  expect(readState(deps.stateFile).counts.a).toBeUndefined();
});

test('a busy Chrome on one channel does not stop the other, and is tried again', async () => {
  const { deps } = setup({
    list: vi.fn(async (slug: string) => {
      if (slug === 'a') throw new Error('Chrome is busy');
      return [row('b1')];
    }),
  });
  expect(await runHelper(deps)).toBe(1);
  expect(deps.post).toHaveBeenCalledTimes(1);
  expect(readState(deps.stateFile).counts).toEqual({ b: 2 });
});

test('names of viewers stay here, the voices go along', async () => {
  const { deps } = setup();
  await runHelper(deps);
  expect(vi.mocked(deps.write).mock.calls[0][1]).not.toContain('@x');
  expect(systemPrompt(deps.channels)).toContain('voice of b');
});

test('the newest Claude Code of the desktop app is found', () => {
  const home = mkdtempSync(join(tmpdir(), 'home-'));
  const put = (version: string, time: number) => {
    const dir = join(home, 'Claude-Data', 'x', 'claude-code', version, 'hash');
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, 'claude.exe'), '');
    utimesSync(join(dir, 'claude.exe'), time, time);
    return join(dir, 'claude.exe');
  };
  const newest = put('2.1.9', 2000);
  put('2.1.10', 1000);
  expect(claudePath({ LOCALAPPDATA: home }, home)).toBe(newest);
  expect(claudePath({ CLAUDE_CLI_PATH: 'mine' }, home)).toBe('mine');
  expect(claudePath({}, home)).toBe('claude');
});

test('a watched channel is only counted, and one that fails does not stop the others', async () => {
  const stateFile = join(mkdtempSync(join(tmpdir(), 'watch-')), 'watch.json');
  const lines: string[] = [];
  const counts: Record<string, number> = { a: 2, c: 0 };
  const round = () =>
    watch({
      channels: ['a', 'b', 'c'].map((slug) => ({ slug, channelId: slug })),
      stateFile,
      count: async (id) => {
        if (id === 'b') throw new Error('no answer');
        return counts[id] ?? 0;
      },
      log: (line) => lines.push(line),
    });
  expect(await round()).toBe(1);
  expect(lines).toEqual(['a: 2 new comments wait for a human answer', 'b: no answer']);
  counts.a = 3;
  lines.length = 0;
  await round();
  expect(lines[0]).toBe('a: 1 new comments wait for a human answer');
});

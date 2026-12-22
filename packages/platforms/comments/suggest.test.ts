import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tempDir } from '@youtube-factory/pipeline/testing/temp-dir';
import { expect, it } from 'vitest';
import { commentsPaths } from './paths';
import {
  buildSystemPrompt,
  type ClaudeRunOutput,
  commentKey,
  parseSuggestions,
  type RunClaude,
  type SuggestionComment,
  suggestComments,
} from './suggest';

function tempRoot(): string {
  return tempDir('pp-suggest-');
}

const comments: SuggestionComment[] = [
  {
    platform: 'youtube',
    id: 'c1',
    author: 'Fan Eins',
    text: 'Spargel ist gesund!',
    videoTitle: 'Predigt 001',
  },
  {
    platform: 'instagram',
    id: 'c2',
    author: 'Fan Zwei',
    text: 'Wheymen',
    videoTitle: 'Reel 001',
  },
];

function output(replies: Array<{ key: string; text: string }>, costUsd = 0.0012): ClaudeRunOutput {
  return {
    result: JSON.stringify({ replies }),
    totalCostUsd: costUsd,
    model: 'haiku-test',
  };
}

function stubRun(handler: (input: { userInput: string }) => ClaudeRunOutput): {
  calls: Array<{ model: string; systemPrompt: string; userInput: string }>;
  runClaude: RunClaude;
} {
  const calls: Array<{ model: string; systemPrompt: string; userInput: string }> = [];
  return {
    calls,
    runClaude: async (input) => {
      calls.push(input);
      return handler(input);
    },
  };
}

it('batches all uncached comments into one call and caches the suggestions', async () => {
  const root = tempRoot();
  const { calls, runClaude } = stubRun(() =>
    output([
      { key: 'youtube:c1', text: 'Spargel vergeht. Rind bleibt.' },
      { key: 'instagram:c2', text: 'Wheymen.' },
    ]),
  );

  const result = await suggestComments({ channelName: 'Pumper Papst', root, comments, runClaude });

  expect(calls).toHaveLength(1);
  const sent = JSON.parse(calls[0].userInput) as { comments: Array<{ key: string }> };
  expect(sent.comments.map((c) => c.key)).toEqual(['youtube:c1', 'instagram:c2']);
  expect(result.suggestions).toEqual({
    'youtube:c1': 'Spargel vergeht. Rind bleibt.',
    'instagram:c2': 'Wheymen.',
  });
  expect(result.errors).toEqual({});
  expect(result.generatedCount).toBe(2);
  expect(result.costUsd).toBeCloseTo(0.0012, 6);
  expect(result.costTotalUsd).toBeCloseTo(0.0012, 6);

  const cachePath = commentsPaths(root).suggestions;
  expect(existsSync(cachePath)).toBe(true);
  const cache = JSON.parse(readFileSync(cachePath, 'utf8')) as Record<
    string,
    { text: string; model: string; generatedAt: string }
  >;
  expect(cache['youtube:c1'].text).toBe('Spargel vergeht. Rind bleibt.');
  expect(cache['youtube:c1'].model).toBe('haiku-test');
});

it('reuses cached suggestions without calling claude again', async () => {
  const root = tempRoot();
  const first = stubRun(() =>
    output([
      { key: 'youtube:c1', text: 'Eins' },
      { key: 'instagram:c2', text: 'Zwei' },
    ]),
  );
  await suggestComments({
    channelName: 'Pumper Papst',
    root,
    comments,
    runClaude: first.runClaude,
  });

  const second = stubRun(() => {
    throw new Error('must not be called');
  });
  const result = await suggestComments({
    channelName: 'Pumper Papst',
    root,
    comments,
    runClaude: second.runClaude,
  });

  expect(second.calls).toHaveLength(0);
  expect(result.suggestions).toEqual({ 'youtube:c1': 'Eins', 'instagram:c2': 'Zwei' });
  expect(result.generatedCount).toBe(0);
  expect(result.costUsd).toBe(0);
});

it('regenerates only the requested comment', async () => {
  const root = tempRoot();
  await suggestComments({
    channelName: 'Pumper Papst',
    root,
    comments,
    runClaude: stubRun(() =>
      output([
        { key: 'youtube:c1', text: 'Alt eins' },
        { key: 'instagram:c2', text: 'Alt zwei' },
      ]),
    ).runClaude,
  });

  const regen = stubRun(() => output([{ key: 'youtube:c1', text: 'Neu eins' }], 0.0008));
  const result = await suggestComments({
    channelName: 'Pumper Papst',
    root,
    comments,
    regenerateKeys: ['youtube:c1'],
    runClaude: regen.runClaude,
  });

  expect(regen.calls).toHaveLength(1);
  const sent = JSON.parse(regen.calls[0].userInput) as { comments: Array<{ key: string }> };
  expect(sent.comments.map((c) => c.key)).toEqual(['youtube:c1']);
  expect(result.suggestions).toEqual({ 'youtube:c1': 'Neu eins', 'instagram:c2': 'Alt zwei' });
  expect(result.costUsd).toBeCloseTo(0.0008, 6);
  expect(result.costTotalUsd).toBeCloseTo(0.002, 6);

  const costLines = readFileSync(commentsPaths(root).cost, 'utf8').trim().split('\n');
  expect(costLines).toHaveLength(2);
  const last = JSON.parse(costLines[1]) as { count: number; costUsd: number };
  expect(last.count).toBe(1);
  expect(last.costUsd).toBeCloseTo(0.0008, 6);
});

it('prunes cached suggestions for comments that are no longer open', async () => {
  const root = tempRoot();
  await suggestComments({
    channelName: 'Pumper Papst',
    root,
    comments,
    runClaude: stubRun(() =>
      output([
        { key: 'youtube:c1', text: 'Eins' },
        { key: 'instagram:c2', text: 'Zwei' },
      ]),
    ).runClaude,
  });

  await suggestComments({
    channelName: 'Pumper Papst',
    root,
    comments: [comments[0]],
    runClaude: stubRun(() => {
      throw new Error('must not be called');
    }).runClaude,
  });

  const cache = JSON.parse(readFileSync(commentsPaths(root).suggestions, 'utf8')) as Record<
    string,
    unknown
  >;
  expect(Object.keys(cache)).toEqual(['youtube:c1']);
});

it('keeps the previous cached suggestion and reports an error on unparseable output', async () => {
  const root = tempRoot();
  await suggestComments({
    channelName: 'Pumper Papst',
    root,
    comments,
    runClaude: stubRun(() =>
      output([
        { key: 'youtube:c1', text: 'Alt eins' },
        { key: 'instagram:c2', text: 'Alt zwei' },
      ]),
    ).runClaude,
  });

  const result = await suggestComments({
    channelName: 'Pumper Papst',
    root,
    comments,
    regenerateKeys: ['youtube:c1'],
    runClaude: stubRun(() => ({ result: 'not json', totalCostUsd: 0, model: 'haiku-test' }))
      .runClaude,
  });

  expect(result.errors['youtube:c1']).toBe('Invalid suggestion output');
  expect(result.errors['instagram:c2']).toBeUndefined();
  expect(result.suggestions['youtube:c1']).toBe('Alt eins');
});

it('reports missing replies as per-comment errors', async () => {
  const root = tempRoot();
  const result = await suggestComments({
    channelName: 'Pumper Papst',
    root,
    comments,
    runClaude: stubRun(() => output([{ key: 'youtube:c1', text: 'Nur eins' }])).runClaude,
  });
  expect(result.suggestions['youtube:c1']).toBe('Nur eins');
  expect(result.errors['instagram:c2']).toBe('No suggestion returned');
});

it('keeps the cache intact when the claude call fails', async () => {
  const root = tempRoot();
  await suggestComments({
    channelName: 'Pumper Papst',
    root,
    comments,
    runClaude: stubRun(() =>
      output([
        { key: 'youtube:c1', text: 'Alt eins' },
        { key: 'instagram:c2', text: 'Alt zwei' },
      ]),
    ).runClaude,
  });

  const result = await suggestComments({
    channelName: 'Pumper Papst',
    root,
    comments,
    regenerateKeys: ['youtube:c1'],
    runClaude: async () => {
      throw new Error('claude CLI failed: boom');
    },
  });

  expect(result.errors['youtube:c1']).toContain('boom');
  expect(result.suggestions['youtube:c1']).toBe('Alt eins');
  const costLines = readFileSync(commentsPaths(root).cost, 'utf8').trim().split('\n');
  expect(costLines).toHaveLength(1);
});

it('parses structuredOutput, trims and caps suggestion text', () => {
  const parsed = parseSuggestions(
    {
      result: 'ignored',
      structuredOutput: {
        replies: [{ key: 'youtube:c1', text: `  ${'x'.repeat(300)}  ` }],
      },
      totalCostUsd: 0,
      model: 'haiku-test',
    },
    ['youtube:c1'],
  );
  expect(parsed.suggestions['youtube:c1']).toHaveLength(220);
  expect(parsed.errors).toEqual({});
});

it('builds the system prompt from wiki voice rules without frontmatter', () => {
  const root = tempRoot();
  mkdirSync(join(root, 'docs', 'wiki', 'voice'), { recursive: true });
  mkdirSync(join(root, 'shared-wiki'), { recursive: true });
  writeFileSync(
    join(root, 'docs', 'wiki', 'voice', 'tone.md'),
    '---\ntype: Humor Rule\n---\nWheymen ist der Ton.\n',
  );
  writeFileSync(
    join(root, 'shared-wiki', 'own-comments.md'),
    '---\ntype: own\n---\n# Eigene\n\n## Beispiele aus der Praxis\n\nGenesis 1337\n\n## Andere\n\nIgnoriert\n',
  );

  const sharedWikiDir = join(root, 'shared-wiki');
  const prompt = buildSystemPrompt({
    channelName: 'Pumper Papst',
    projectRoot: root,
    sharedWikiDir,
  });
  expect(prompt).toContain('Pumper Papst');
  expect(prompt).toContain('Wheymen');
  expect(prompt).toContain('Genesis 1337');
  expect(prompt).not.toContain('Ignoriert');
  expect(prompt).not.toContain('type: ');
  expect(prompt).toContain('JSON');

  expect(
    buildSystemPrompt({
      channelName: 'Pumper Papst',
      projectRoot: 'does/not/exist',
      sharedWikiDir,
    }),
  ).toContain('Pumper Papst');
  expect(commentKey('youtube', 'c1')).toBe('youtube:c1');
});

it('appends the per-channel voice file to the system prompt', () => {
  const root = tempRoot();
  mkdirSync(join(root, 'content', 'comments'), { recursive: true });
  writeFileSync(join(root, 'content', 'comments', 'voice.md'), 'Trockener Prediger-Ton\n');

  const prompt = buildSystemPrompt({
    channelName: 'Pumper Papst',
    projectRoot: root,
    sharedWikiDir: join(root, 'no-shared-wiki'),
  });
  expect(prompt).toContain('Trockener Prediger-Ton');
});

it('builds a generic prompt for another channel without voice or wiki files', () => {
  const root = tempRoot();
  const prompt = buildSystemPrompt({
    channelName: 'Wissens-Walter',
    projectRoot: root,
    sharedWikiDir: join(root, 'no-shared-wiki'),
  });
  expect(prompt).toContain('Wissens-Walter');
  expect(prompt).not.toContain('Pumper Papst');
  expect(prompt).not.toContain('Prediger');
});

it('writes suggestions, cache and cost under the channel root', async () => {
  const root = tempRoot();
  const { calls, runClaude } = stubRun(() =>
    output([{ key: 'youtube:c1', text: 'Walter antwortet' }], 0.0005),
  );

  const result = await suggestComments({
    channelName: 'Wissens-Walter',
    root,
    comments: [comments[0]],
    runClaude,
  });

  expect(calls[0].systemPrompt).toContain('Wissens-Walter');
  expect(calls[0].systemPrompt).not.toContain('Pumper Papst');
  expect(result.suggestions['youtube:c1']).toBe('Walter antwortet');
  const paths = commentsPaths(root);
  const cache = JSON.parse(readFileSync(paths.suggestions, 'utf8')) as Record<
    string,
    { text: string }
  >;
  expect(cache['youtube:c1'].text).toBe('Walter antwortet');
  expect(readFileSync(paths.cost, 'utf8')).toContain('0.0005');
});

it('writes a corrupt cache file away safely on read', async () => {
  const root = tempRoot();
  const paths = commentsPaths(root);
  const { mkdirSync } = await import('node:fs');
  mkdirSync(paths.dir, { recursive: true });
  writeFileSync(paths.suggestions, '{not json');

  const result = await suggestComments({
    channelName: 'Pumper Papst',
    root,
    comments: [comments[0]],
    runClaude: stubRun(() => output([{ key: 'youtube:c1', text: 'Frisch' }])).runClaude,
  });
  expect(result.suggestions['youtube:c1']).toBe('Frisch');
});

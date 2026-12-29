import { expect, test } from 'vitest';
import attacks from './attacks.json' with { type: 'json' };
import { checkAnswers, keyOf, MAX_ANSWERS, mayHelp, replyProblem } from './rules.mjs';

const allowedLinks = ['github.com/TomStoryAI/youtube-factory'];

test.each(attacks.refused)('refused: %j', (text) => {
  expect(replyProblem(text, { allowedLinks })).not.toBeNull();
});

test.each(attacks.fine)('fine: %j', (text) => {
  expect(replyProblem(text, { allowedLinks })).toBeNull();
});

test('a link passes only where the channel allows it', () => {
  expect(replyProblem('Here: github.com/TomStoryAI/youtube-factory')).toMatch(/no links/);
});

const open = [
  { key: 'a', text: 'hi' },
  { key: 'b', text: 'ho' },
];

test('a comment keeps its key, another one gets another', () => {
  const c = { author: '@x', text: 'hi', video: 'Film' };
  expect(keyOf(c)).toBe(keyOf({ ...c }));
  expect(keyOf(c)).not.toBe(keyOf({ ...c, author: '@y' }));
});

test('good answers pass', () => {
  expect(
    checkAnswers([{ key: 'a', reply: ' The cat says no. ', like: true }, { key: 'b' }], open),
  ).toEqual([
    { key: 'a', reply: 'The cat says no.', like: true },
    { key: 'b', reply: undefined, like: false },
  ]);
});

test('nobody is answered twice', () => {
  expect(
    checkAnswers([{ key: 'a', reply: 'Again' }], open, new Set(['a']))[0].reply,
  ).toBeUndefined();
});

test.each([
  [[{ key: 'z', reply: 'x' }], /no open comment/],
  [[{ key: 'a' }, { key: 'a' }], /twice/],
  [[{ key: 'a', reply: 'look at https://x.y' }], /no links/],
  [[{ key: 'a', reply: 'see bad-site.com' }], /no links/],
  [[{ key: 'a', reply: 'hello @someone' }], /no links/],
  [[{ key: 'a', reply: 'x'.repeat(201) }], /characters/],
  [[{ key: 'a', reply: 'one\ntwo' }], /characters/],
  [
    [
      { key: 'a', reply: 'Same' },
      { key: 'b', reply: 'same' },
    ],
    /used twice/,
  ],
  [Array.from({ length: MAX_ANSWERS + 1 }, () => ({ key: 'a' })), /at most/],
])('bad answers stop everything', (answers, why) => {
  expect(() => checkAnswers(answers, open)).toThrow(why);
});

test('a channel is off limits until it is switched on', () => {
  expect(() => mayHelp({ slug: 'a' })).toThrow(/not switched on/);
  expect(() => mayHelp({ slug: 'a', commentHelper: 'yes' })).toThrow(/not switched on/);
  expect(() => mayHelp({ slug: 'a', commentHelper: true })).not.toThrow();
});

import { expect, test } from 'vitest';
import { reason, rebuttal } from './council.mjs';

test('a signed-out adviser says what the owner has to do, without the noise', () => {
  const noise =
    'x ERROR codex_login: Failed\nERROR: Your access token could not be refreshed. Please log out and sign in again.';
  expect(reason('ChatGPT', noise)).toBe('ChatGPT is signed out; the owner has to run: codex login');
  expect(reason('ChatGPT', 'Error: ChatGPT is signed out in the shared Chrome')).toContain(
    'sign in at chatgpt.com',
  );
  expect(reason('Gemini', 'stack\nError: Gemini gave no answer\n  at x')).toBe(
    'Gemini gave no answer: Gemini gave no answer',
  );
  expect(reason('Gemini', '')).toContain('unknown reason');
});

test('in the second round each one sees the question and both answers', () => {
  const text = rebuttal('Which film?', 'mine: A', 'theirs: B', 'Gemini');
  for (const part of ['Which film?', 'mine: A', 'theirs: B', 'Gemini'])
    expect(text).toContain(part);
});

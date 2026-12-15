import { expect, it } from 'vitest';
import { promoPaths } from './paths';

it('returns promo paths at repo root', () => {
  expect(promoPaths()).toEqual({
    dir: 'content/promo',
    config: 'content/promo/config.json',
    queue: 'content/promo/queue.md',
    targets: 'content/promo/targets.json',
    history: 'content/promo/history.jsonl',
    secretsDir: '.secrets',
    clientFile: '.secrets/youtube-client.json',
    tokenFile: '.secrets/youtube-oauth.json',
    wikiDir: 'docs/wiki',
  });
});

it('prefixes an explicit root', () => {
  expect(promoPaths('E:/repo').queue).toBe('E:/repo/content/promo/queue.md');
});

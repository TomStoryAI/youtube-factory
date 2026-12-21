import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

const html = readFileSync(new URL('./page.html', import.meta.url), 'utf8');

it('contains the channel switcher hooks and channel-aware endpoints', () => {
  expect(html).toContain('id="channel-tabs"');
  expect(html).toContain('/api/channels');
  expect(html).toContain('/api/stats?channel=');
  expect(html).toContain('channel: active');
  expect(html).toContain('Not connected yet');
  expect(html).not.toContain('Pumper Papst');
});

it('has a syntactically valid inline script', () => {
  const match = html.match(/<script>([\s\S]*?)<\/script>/);
  expect(match).not.toBeNull();
  expect(() => new Function(match![1])).not.toThrow();
});

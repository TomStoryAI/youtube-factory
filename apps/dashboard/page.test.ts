import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

const html = readFileSync(new URL('./page.html', import.meta.url), 'utf8');
const css = readFileSync(new URL('./page.css', import.meta.url), 'utf8');
const insights = readFileSync(new URL('./insights.js', import.meta.url), 'utf8');
const js = readFileSync(new URL('./page.js', import.meta.url), 'utf8');

it('contains the channel switcher hooks and channel-aware endpoints', () => {
  expect(html).toContain('id="channel-tabs"');
  expect(js).toContain('/api/channels');
  expect(js).toContain('/api/stats?channel=');
  expect(js).toContain('channel: active');
  expect(js).toContain('Not connected yet');
  expect(`${html}${css}${js}`).not.toContain('Pumper Papst');
});

it('loads its stylesheet and script as external files for a strict CSP', () => {
  expect(html).toContain('<link rel="stylesheet" href="/page.css">');
  expect(html).toContain('<script src="/page.js" defer></script>');
  expect(html).not.toMatch(/<style[\s>]/);
  expect(html).not.toMatch(/<script(?![^>]*\bsrc=)[\s>]/);
  expect(css.trim().length).toBeGreaterThan(0);
});

it('has a syntactically valid script', () => {
  expect(() => new Function(js)).not.toThrow();
});

it('surfaces channel discovery errors and has no stale repo wording', () => {
  expect(js).toContain('body?.errors');
  expect(js).toContain('No channels configured under channels/');
  expect(js).not.toContain('next to youtube-factory');
});

it('opens on the insights and keeps the list of all channels', () => {
  expect(html).toContain('id="insights"');
  expect(html).toContain('<script src="/insights.js" defer></script>');
  expect(js).toContain('/api/insights');
  expect(js).toContain("requested === 'all' ? ALL : INSIGHTS");
  expect(insights).not.toMatch(/innerHTML|insertAdjacentHTML/);
  expect(() => new Function(insights)).not.toThrow();
  expect(html).toContain('id="all-videos"');
  expect(js).toContain('/api/videos');
  expect(js).toContain("'All channels'");
});

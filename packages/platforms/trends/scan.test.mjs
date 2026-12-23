import { describe, expect, it } from 'vitest';
import { factsFromWatch, idsFromSearch, loadTrendConfig, rank, scan } from './scan.mjs';

const NOW = Date.parse('2026-12-23T12:00:00Z');
const watch = (title, views, published, seconds = 30) =>
  `"publishDate":"${published}T01:00:00-08:00","ownerChannelName":"Some \\"Channel\\"",` +
  `"videoDetails":{"title":${JSON.stringify(title)},"lengthSeconds":"${seconds}","viewCount":"${views}"}`;

describe('trend scan', () => {
  it('finds each video once, in page order', () => {
    const html =
      '{"videoId":"aaaaaaaaaaa"}{"entityId":"shorts-shelf-item-bbbbbbbbbbb"}{"videoId":"aaaaaaaaaaa"}';
    expect(idsFromSearch(html)).toEqual(['aaaaaaaaaaa', 'bbbbbbbbbbb']);
  });

  it('reads title, channel and views, and never turns missing views into zero', () => {
    const facts = factsFromWatch(watch('A "quoted" title', 1200, '2026-12-20'), 'aaaaaaaaaaa');
    expect(facts).toMatchObject({
      title: 'A "quoted" title',
      channel: 'Some "Channel"',
      views: 1200,
      published: '2026-12-20',
    });
    expect(factsFromWatch('<html></html>', 'aaaaaaaaaaa')).toBeNull();
  });

  it('ranks by views per day and drops old videos', () => {
    const ranked = rank(
      [
        { id: 'slow', views: 1000, published: '2026-12-03' },
        { id: 'fast', views: 900, published: '2026-12-21' },
        { id: 'old', views: 9_000_000, published: '2026-01-01' },
      ],
      { days: 30, now: NOW },
    );
    expect(ranked.map((video) => video.id)).toEqual(['fast', 'slow']);
  });

  it('splits Shorts from long videos and reports what failed', async () => {
    const getPage = async (url) => {
      if (url.includes('broken')) throw new Error('HTTP 429');
      if (url.includes('/results')) return '{"videoId":"aaaaaaaaaaa"}{"videoId":"bbbbbbbbbbb"}';
      return url.includes('aaaaaaaaaaa')
        ? watch('Short one', 500, '2026-12-22')
        : watch('Long one', 800, '2026-12-22', 900);
    };
    const report = await scan(
      { subject: 'bots', queries: ['good', 'broken'] },
      { days: 30, now: NOW, getPage },
    );
    expect(report.shorts.map((video) => video.title)).toEqual(['Short one']);
    expect(report.long.map((video) => video.title)).toEqual(['Long one']);
    expect(report.problems.join()).toContain('HTTP 429');
  });

  it('refuses a channel name that is not a plain slug', () => {
    expect(() => loadTrendConfig('../secrets')).toThrow(/usage/);
  });
});

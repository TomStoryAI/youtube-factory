import { expect, it } from 'vitest';
import { commentsVoiceFile, instagramTokenFile, youtubeOwnTokenFile } from './paths';

it('returns expected posix paths for root variants', () => {
  for (const [root, prefix] of [
    ['', ''],
    ['/repo', '/repo/'],
    ['C:\\repo', 'C:/repo/'],
  ] as const) {
    expect(instagramTokenFile(root)).toBe(`${prefix}.secrets/instagram-token.txt`);
    expect(youtubeOwnTokenFile(root)).toBe(`${prefix}.secrets/youtube-oauth.json`);
    expect(commentsVoiceFile(root)).toBe(`${prefix}content/comments/voice.md`);
  }
});

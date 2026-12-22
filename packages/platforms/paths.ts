import { posix } from 'node:path';

export { repoRoot } from './workspace.mjs';

function at(root: string, ...parts: string[]): string {
  return posix.join(root.replace(/\\/g, '/'), ...parts);
}
export function instagramTokenFile(root = ''): string {
  return at(root, '.secrets', 'instagram-token.txt');
}
export function youtubeOwnTokenFile(root = ''): string {
  return at(root, '.secrets', 'youtube-oauth.json');
}
export function commentsVoiceFile(root = ''): string {
  return at(root, 'content', 'comments', 'voice.md');
}

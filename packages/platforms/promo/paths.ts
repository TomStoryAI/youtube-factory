import { posix } from 'node:path';

export interface PromoPaths {
  dir: string;
  config: string;
  queue: string;
  targets: string;
  history: string;
  secretsDir: string;
  clientFile: string;
  tokenFile: string;
  wikiDir: string;
}

/** Every promo path, always with forward slashes. */
export function promoPaths(root = ''): PromoPaths {
  const base = root.replace(/\\/g, '/');
  const at = (...parts: string[]) => posix.join(base, ...parts);
  const dir = at('content', 'promo');
  const secrets = at('.secrets');
  return {
    dir,
    config: posix.join(dir, 'config.json'),
    queue: posix.join(dir, 'queue.md'),
    targets: posix.join(dir, 'targets.json'),
    history: posix.join(dir, 'history.jsonl'),
    secretsDir: secrets,
    clientFile: posix.join(secrets, 'youtube-client.json'),
    tokenFile: posix.join(secrets, 'youtube-oauth.json'),
    wikiDir: at('docs', 'wiki'),
  };
}

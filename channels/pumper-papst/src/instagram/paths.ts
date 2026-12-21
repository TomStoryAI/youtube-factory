import { posix } from 'node:path';

export interface InstagramPaths {
  dir: string;
  history: string;
  secretsDir: string;
  clientFile: string;
  tokenFile: string;
  unifiedTokenFile: string;
}

/** Every Instagram path, always with forward slashes. */
export function instagramPaths(root = ''): InstagramPaths {
  const base = root.replace(/\\/g, '/');
  const at = (...parts: string[]) => posix.join(base, ...parts);
  const dir = at('content', 'instagram');
  const secrets = at('.secrets');
  return {
    dir,
    history: posix.join(dir, 'history.jsonl'),
    secretsDir: secrets,
    clientFile: posix.join(secrets, 'instagram-client.json'),
    tokenFile: posix.join(secrets, 'instagram-oauth.json'),
    unifiedTokenFile: posix.join(secrets, 'instagram-token.txt'),
  };
}

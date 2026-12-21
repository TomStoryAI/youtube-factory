// Channel registry + config resolution for the Wissens-Walter studio.
//
// One channel = one folder under channels/<slug>/ with a channel.json:
//   - YouTube: brand channel on the shared Google account (existing Chrome profile, port 9222)
//   - Instagram / TikTok: account logged into the channel's own Chrome profile + CDP port (9230+)
//
// Env overrides stay compatible with the upload tools:
//   YT_CDP_PORT / YT_CDP_PROFILE, IG_CDP_PORT / IG_CDP_PROFILE / IG_ACCOUNT,
//   TT_CDP_PORT / TT_CDP_PROFILE / TT_ACCOUNT, CHROME_PATH.
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

function findRepoRoot() {
  let dir = resolve(import.meta.dirname);
  while (true) {
    const pkg = join(dir, 'package.json');
    if (existsSync(pkg)) {
      try {
        if (JSON.parse(readFileSync(pkg, 'utf8')).workspaces) return dir;
      } catch {
        // keep walking
      }
    }
    const parent = resolve(dir, '..');
    if (parent === dir) break;
    dir = parent;
  }
  return resolve(import.meta.dirname, '../../../..');
}

export const REPO_ROOT = process.env.YOUTUBE_FACTORY_ROOT
  ? resolve(process.env.YOUTUBE_FACTORY_ROOT)
  : findRepoRoot();
export const CHANNELS_DIR = resolve(REPO_ROOT, 'channels');
export const DEFAULT_CHANNEL = process.env.CHANNEL ?? 'wissens-walter';

/** Chrome profiles for channel sessions live at the repo root (outside any channel). */
export function profileRoot() {
  return process.env.CHANNEL_PROFILES_DIR ?? resolve(REPO_ROOT, '.chrome-profiles');
}

export function channelDir(slug) {
  return join(CHANNELS_DIR, slug);
}

export function channelFile(slug) {
  return join(channelDir(slug), 'channel.json');
}

export function listChannelSlugs() {
  if (!existsSync(CHANNELS_DIR)) return [];
  return readdirSync(CHANNELS_DIR, { withFileTypes: true })
    .filter(
      (entry) => entry.isDirectory() && existsSync(join(CHANNELS_DIR, entry.name, 'channel.json')),
    )
    .map((entry) => entry.name)
    .sort();
}

export function loadChannel(slug = process.env.CHANNEL ?? DEFAULT_CHANNEL) {
  const file = channelFile(slug);
  if (!existsSync(file)) {
    throw new Error(
      `channel config not found: ${file} (run: npm run channel:new -- ${slug} "<Name>")`,
    );
  }
  return JSON.parse(readFileSync(file, 'utf8'));
}

export function saveChannel(slug, channel) {
  mkdirSync(channelDir(slug), { recursive: true });
  writeFileSync(channelFile(slug), `${JSON.stringify(channel, null, 2)}\n`);
  return channel;
}

/** Shallow-merges a patch into the channel's platform block and saves. */
export function updatePlatform(slug, platform, patch) {
  const channel = loadChannel(slug);
  channel[platform] = { ...(channel[platform] ?? {}), ...patch };
  return saveChannel(slug, channel);
}

export function newChannelTemplate({ slug, name, handle, port, bio = '', description = '' }) {
  const safeHandle = (handle || slug)
    .replace(/^@/, '')
    .replace(/[^a-zA-Z0-9_]/g, '')
    .toLowerCase();
  return {
    slug,
    name,
    handle: `@${safeHandle}`,
    bio,
    description,
    cdpPort: port,
    profileDir: join(profileRoot(), slug),
    youtube: {
      channelId: '',
      handle: `@${safeHandle}`,
      useSharedGoogleProfile: true,
      cdpPort: 9222,
      profileDir: join(tmpdir(), 'gemini-cdp-profile'),
    },
    instagram: { account: safeHandle, status: 'todo' },
    tiktok: { account: safeHandle, status: 'todo' },
    assets: {
      avatar: `channels/${slug}/assets/avatar.png`,
      banner: `channels/${slug}/assets/banner.png`,
    },
  };
}

/** First free port from 9230 upward (9222–9229 is the Gemini CDP scan range). */
export function nextFreePort() {
  const used = new Set();
  for (const slug of listChannelSlugs()) {
    try {
      const channel = loadChannel(slug);
      if (channel.cdpPort) used.add(Number(channel.cdpPort));
    } catch {
      // ignore broken configs
    }
  }
  let port = 9230;
  while (used.has(port)) port += 1;
  return port;
}

/** CDP port + profile dir for a platform, with env overrides winning. */
export function platformSession(channel, platform, env = process.env) {
  const prefix = { youtube: 'YT', instagram: 'IG', tiktok: 'TT' }[platform];
  if (!prefix) throw new Error(`unknown platform: ${platform}`);
  const block = channel[platform] ?? {};
  const isYoutubeShared = platform === 'youtube' && block.useSharedGoogleProfile !== false;
  const port = Number(
    env[`${prefix}_CDP_PORT`] ??
      (isYoutubeShared ? (channel.youtube?.cdpPort ?? 9222) : undefined) ??
      block.cdpPort ??
      channel.cdpPort ??
      9222,
  );
  const profileDir =
    env[`${prefix}_CDP_PROFILE`] ??
    (isYoutubeShared
      ? (channel.youtube?.profileDir ?? join(tmpdir(), 'gemini-cdp-profile'))
      : undefined) ??
    block.profileDir ??
    channel.profileDir ??
    join(profileRoot(), channel.slug);
  const account =
    platform === 'instagram'
      ? (env.IG_ACCOUNT ?? block.account ?? channel.handle ?? '').replace(/^@/, '')
      : platform === 'tiktok'
        ? (env.TT_ACCOUNT ?? block.account ?? channel.handle ?? '').replace(/^@/, '')
        : (block.channelId ?? '');
  return { port, profileDir, account };
}

export function findChrome() {
  const candidates = [
    process.env.CHROME_PATH,
    'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
  ].filter(Boolean);
  return candidates.find((candidate) => existsSync(candidate));
}

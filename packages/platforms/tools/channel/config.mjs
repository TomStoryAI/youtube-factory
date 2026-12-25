// Channel registry + config resolution for the YouTube Factory channels.
//
// One channel = one folder under channels/<slug>/ with a channel.json:
//   - YouTube: brand channel on the shared Google account (existing Chrome profile, port 9222)
//   - Instagram / TikTok: account logged into the channel's own Chrome profile + CDP port (9230+)
//
// Env overrides stay compatible with the upload tools:
//   YT_CDP_PORT / YT_CDP_PROFILE, IG_CDP_PORT / IG_CDP_PROFILE / IG_ACCOUNT,
//   TT_CDP_PORT / TT_CDP_PROFILE / TT_ACCOUNT, CHROME_PATH.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { isAbsolute, join, relative, resolve, sep } from 'node:path';
import {
  channelsDir,
  listChannelLocations,
  repoRoot,
  listChannelSlugs as sharedListChannelSlugs,
} from '../../workspace.mjs';

export const REPO_ROOT = repoRoot(import.meta.dirname, process.env);
export const CHANNELS_DIR = channelsDir(REPO_ROOT);

/** Chrome profiles for channel sessions live at the repo root (outside any channel). */
export function profileRoot() {
  return process.env.CHANNEL_PROFILES_DIR ?? resolve(REPO_ROOT, '.chrome-profiles');
}

function channelLocation(slug) {
  return listChannelLocations(CHANNELS_DIR).find((location) => location.slug === slug);
}

export function channelDir(slug) {
  return channelLocation(slug)?.projectRoot ?? join(CHANNELS_DIR, slug);
}

export function channelFile(slug) {
  return channelLocation(slug)?.configPath ?? join(channelDir(slug), 'channel.json');
}

export function listChannelSlugs() {
  return sharedListChannelSlugs(CHANNELS_DIR);
}

/** Slug of the `channels/<slug>` folder that contains `cwd`, or '' if none does. */
export function channelSlugFromCwd(cwd = process.cwd()) {
  const target = resolve(cwd);
  for (const location of listChannelLocations(CHANNELS_DIR)) {
    const dirs = new Set([location.projectRoot, location.configDir]);
    for (const dir of dirs) {
      const rel = relative(dir, target);
      if (rel === '' || (rel !== '..' && !rel.startsWith(`..${sep}`) && !isAbsolute(rel))) {
        return location.slug;
      }
    }
  }
  return '';
}

/**
 * Resolves the channel slug: explicit slug, then `CHANNEL`, then the channel
 * folder containing `cwd`. Throws with the valid slugs if none applies.
 */
export function resolveChannelSlug({ slug, env = process.env, cwd = process.cwd() } = {}) {
  if (slug && String(slug).trim()) return String(slug).trim();
  const fromEnv = (env.CHANNEL ?? '').trim();
  if (fromEnv) return fromEnv;
  const fromCwd = channelSlugFromCwd(cwd);
  if (fromCwd) return fromCwd;
  const valid = listChannelSlugs();
  throw new Error(
    `cannot resolve channel from ${resolve(cwd)} — run inside channels/<slug> or set CHANNEL. ` +
      `Valid channels: ${valid.length ? valid.join(', ') : '(none)'}`,
  );
}

export function loadChannel(slug = resolveChannelSlug({ env: process.env, cwd: process.cwd() })) {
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
    youtube: {
      channelId: '',
      handle: `@${safeHandle}`,
      useSharedGoogleProfile: true,
      cdpPort: 9222,
      status: 'todo',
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

/** Expands `%NAME%` placeholders in a Chrome profile path. */
export function expandProfileDir(value, { env = process.env, platform = process.platform } = {}) {
  const raw = String(value ?? '');
  const template = platform === 'win32' ? raw : raw.replace(/\\/g, '/');
  return template.replace(/%([^%]+)%/g, (_match, name) => {
    if (platform !== 'win32' && name.toUpperCase() === 'TEMP') return tmpdir();
    let resolved = env[name];
    if (resolved === undefined) {
      const key = Object.keys(env).find(
        (candidate) => candidate.toLowerCase() === name.toLowerCase(),
      );
      if (key !== undefined) resolved = env[key];
    }
    if (resolved === undefined || resolved === '') {
      throw new Error(`profileDir "${raw}" references missing environment variable %${name}%`);
    }
    return resolved;
  });
}

/** CDP port + profile dir for a platform, with env overrides winning. */
export function platformSession(channel, platform, env = process.env) {
  const prefix = { youtube: 'YT', instagram: 'IG', tiktok: 'TT' }[platform];
  if (!prefix) throw new Error(`unknown platform: ${platform}`);
  const block = channel[platform] ?? {};
  // `profileOf`: this channel hangs on a Google account that is already signed
  // in elsewhere, so it borrows that channel's Chrome profile and port.
  if (block.profileOf) {
    const { port, profileDir } = platformSession(loadChannel(block.profileOf), platform, env);
    return { port, profileDir, account: block.channelId ?? block.account ?? '' };
  }
  // `chromeOf`: only this platform's login lives in the Chrome window of another
  // channel. Not followed further, so two channels can swap windows.
  const home = block.chromeOf ? loadChannel(block.chromeOf) : channel;
  const isYoutubeShared = platform === 'youtube' && block.useSharedGoogleProfile !== false;
  const port = Number(
    env[`${prefix}_CDP_PORT`] ??
      (isYoutubeShared ? (channel.youtube?.cdpPort ?? 9222) : undefined) ??
      block.cdpPort ??
      home.cdpPort ??
      9222,
  );
  const rawProfileDir =
    env[`${prefix}_CDP_PROFILE`] ??
    (isYoutubeShared
      ? (channel.youtube?.profileDir ?? join(tmpdir(), 'gemini-cdp-profile'))
      : undefined) ??
    block.profileDir ??
    home.profileDir ??
    join(profileRoot(), home.slug);
  const profileDir = expandProfileDir(rawProfileDir, { env });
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

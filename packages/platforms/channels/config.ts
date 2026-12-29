import { existsSync } from 'node:fs';
import { basename, join, resolve } from 'node:path';
import type { ChannelInfo, RawChannelConfig } from './types';

export const FACTORY_ROOT: string = resolve(import.meta.dirname, '..');
export const DEFAULT_SHARED_SECRETS_DIR: string = join(FACTORY_ROOT, '.secrets');
export const LEGACY_SHARED_SECRETS_DIR: string = resolve(FACTORY_ROOT, '..', 'factory', '.secrets');
const SHARED_SECRET_FILES = ['youtube-oauth.json', 'youtube-client.json'] as const;

/**
 * After the factory → platforms rename, local shared tokens may still live in
 * `packages/factory/.secrets`. Returns an error naming both paths when a file
 * is missing in the new location but present in the old one.
 */
export function sharedSecretsMigrationError(
  currentDir: string = DEFAULT_SHARED_SECRETS_DIR,
  legacyDir: string = LEGACY_SHARED_SECRETS_DIR,
): string | null {
  const stranded = SHARED_SECRET_FILES.filter(
    (file) => !existsSync(join(currentDir, file)) && existsSync(join(legacyDir, file)),
  );
  if (stranded.length === 0) return null;
  const missing = stranded.map((file) => join(currentDir, file)).join(', ');
  const present = stranded.map((file) => join(legacyDir, file)).join(', ');
  return (
    `Shared YouTube secrets are missing from ${missing} but present at ${present}. ` +
    `Move .secrets manually from ${legacyDir} to ${currentDir}.`
  );
}

export function assertSharedSecretsMigrated(
  currentDir: string = DEFAULT_SHARED_SECRETS_DIR,
  legacyDir: string = LEGACY_SHARED_SECRETS_DIR,
): void {
  const message = sharedSecretsMigrationError(currentDir, legacyDir);
  if (message) throw new Error(message);
}

function nonEmpty(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

export function resolveChannel(input: {
  projectRoot: string;
  config: RawChannelConfig;
  configDir?: string;
}): ChannelInfo {
  const projectRoot = resolve(input.projectRoot);
  const configDir = resolve(input.configDir ?? input.projectRoot);
  const config = input.config;
  const slug = nonEmpty(config.slug) ? config.slug : basename(projectRoot);
  const name = nonEmpty(config.name) ? config.name : slug;
  const handle = typeof config.handle === 'string' ? config.handle : '';

  const youtube = nonEmpty(config.youtube?.channelId) && config.youtube?.status !== 'todo';
  const youtubeReplies = youtube && existsSync(join(projectRoot, '.secrets', 'youtube-oauth.json'));
  const instagram = nonEmpty(config.instagram?.account) && config.instagram?.status !== 'todo';
  const tiktok = nonEmpty(config.tiktok?.account) && config.tiktok?.status !== 'todo';
  const promo = existsSync(join(projectRoot, 'content', 'promo', 'config.json'));

  return {
    slug,
    name,
    handle,
    projectRoot,
    configDir,
    config,
    capabilities: { youtube, youtubeReplies, instagram, tiktok, promo },
  };
}

/** The Chrome window in which this channel is signed in to Instagram, if it has one. */
export function instagramCdpPort(channel: ChannelInfo): string | undefined {
  const port = channel.config.instagram?.cdpPort ?? channel.config.cdpPort;
  return port === undefined ? undefined : String(port);
}

/** Links a reply may contain, letter for letter: `replyLinks` in channel.json. */
export function replyLinks(channel: ChannelInfo): string[] {
  const links = channel.config.replyLinks;
  return Array.isArray(links)
    ? links.filter((link): link is string => typeof link === 'string' && link.length > 3)
    : [];
}

/** `tiktok.chromeOf` names the channel whose Chrome window holds this TikTok login. */
export function tiktokCdpPort(
  channel: ChannelInfo,
  env: NodeJS.ProcessEnv = process.env,
  channels: ChannelInfo[] = [],
): string {
  const envPort = env.TT_CDP_PORT?.trim();
  if (envPort) return envPort;
  const { chromeOf, cdpPort } = channel.config.tiktok ?? {};
  const home = chromeOf ? channels.find((other) => other.slug === chromeOf) : channel;
  if (!home)
    throw new Error(`${channel.slug}: tiktok.chromeOf names unknown channel "${chromeOf}"`);
  return String(cdpPort ?? home.config.cdpPort ?? '9222');
}

import { existsSync } from 'node:fs';
import { basename, join, resolve } from 'node:path';
import type { ChannelInfo, RawChannelConfig } from './types';

export const FACTORY_ROOT: string = resolve(import.meta.dirname, '..');
export const DEFAULT_SHARED_SECRETS_DIR: string = join(FACTORY_ROOT, '.secrets');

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
  const youtubeReplies =
    youtube && existsSync(join(projectRoot, '.secrets', 'youtube-oauth.json'));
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

export function tiktokCdpPort(channel: ChannelInfo, env: NodeJS.ProcessEnv = process.env): string {
  const envPort = env.TT_CDP_PORT?.trim();
  return envPort || String(channel.config.tiktok?.cdpPort ?? channel.config.cdpPort ?? '9222');
}

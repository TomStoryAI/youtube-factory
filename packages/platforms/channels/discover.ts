import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { channelsDir, listChannelLocations, repoRoot } from '../workspace.mjs';
import { resolveChannel } from './config';
import type { ChannelInfo, RawChannelConfig } from './types';

export interface DiscoverOptions {
  channelsDir?: string;
  factoryRoot?: string;
}

export interface DiscoverResult {
  channels: ChannelInfo[];
  errors: string[];
}

function parseConfigFile(path: string, errors: string[]): RawChannelConfig | null {
  let raw: unknown;
  try {
    raw = JSON.parse(readFileSync(path, 'utf8'));
  } catch (error) {
    errors.push(`${path}: ${error instanceof Error ? error.message : String(error)}`);
    return null;
  }
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    errors.push(`${path}: channel.json is not a JSON object`);
    return null;
  }
  return raw as RawChannelConfig;
}

function listDirectories(dir: string): string[] {
  try {
    return readdirSync(dir, { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => entry.name)
      .sort();
  } catch {
    return [];
  }
}

export function discoverChannels(options: DiscoverOptions = {}): DiscoverResult {
  const dir = options.channelsDir
    ? resolve(options.channelsDir)
    : channelsDir(repoRoot(options.factoryRoot));
  const channels: ChannelInfo[] = [];
  const errors: string[] = [];
  const bySlug = new Map<string, ChannelInfo>();

  const add = (path: string, projectRoot: string, configDir: string) => {
    const config = parseConfigFile(path, errors);
    if (!config) return;
    let channel: ChannelInfo;
    try {
      channel = resolveChannel({ projectRoot, config, configDir });
    } catch (error) {
      errors.push(`${path}: ${error instanceof Error ? error.message : String(error)}`);
      return;
    }
    const existing = bySlug.get(channel.slug);
    if (existing) {
      errors.push(
        `duplicate slug "${channel.slug}" in ${configDir} (already ${existing.configDir}), skipped`,
      );
      return;
    }
    bySlug.set(channel.slug, channel);
    channels.push(channel);
  };

  for (const location of listChannelLocations(dir)) {
    add(location.configPath, location.projectRoot, location.configDir);
  }

  const orderOf = (channel: ChannelInfo): number => {
    const value = channel.config.order;
    return typeof value === 'number' && Number.isFinite(value) ? value : Number.POSITIVE_INFINITY;
  };
  channels.sort((a, b) => {
    const byOrder = orderOf(a) - orderOf(b);
    if (byOrder !== 0 && !Number.isNaN(byOrder)) return byOrder;
    return a.name.localeCompare(b.name, 'de');
  });
  return { channels, errors };
}

export type ChannelAccountPlatform = 'instagram' | 'tiktok' | 'youtube';

/** Reads the platform account (or handle) from `<root>/channel.json`; '' if unavailable. */
export function channelAccount(root: string, platform: ChannelAccountPlatform): string {
  try {
    const channel = loadProjectChannel(root || '.');
    const raw: unknown =
      platform === 'instagram'
        ? channel.config.instagram?.account
        : platform === 'tiktok'
          ? channel.config.tiktok?.account
          : channel.config.youtube?.handle;
    return String(raw ?? channel.handle ?? '')
      .trim()
      .replace(/^@/, '');
  } catch {
    return '';
  }
}

export function loadProjectChannel(projectRoot: string): ChannelInfo {
  const root = resolve(projectRoot);
  const rootConfig = join(root, 'channel.json');
  const errors: string[] = [];
  if (existsSync(rootConfig)) {
    const config = parseConfigFile(rootConfig, errors);
    if (!config) throw new Error(errors[0]);
    return resolveChannel({ projectRoot: root, config, configDir: root });
  }

  const nestedRoot = join(root, 'channels');
  const configs = listDirectories(nestedRoot)
    .map((name) => join(nestedRoot, name, 'channel.json'))
    .filter((path) => existsSync(path));

  if (configs.length === 0) throw new Error(`no channel.json found in ${root}`);
  if (configs.length > 1) {
    throw new Error(`multiple channel.json files found under ${nestedRoot}`);
  }
  const config = parseConfigFile(configs[0], errors);
  if (!config) throw new Error(errors[0]);
  return resolveChannel({ projectRoot: root, config, configDir: dirname(configs[0]) });
}

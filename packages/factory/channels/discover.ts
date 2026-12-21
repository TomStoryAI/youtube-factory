import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { FACTORY_ROOT, resolveChannel } from './config';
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
  const factoryRoot = resolve(options.factoryRoot ?? FACTORY_ROOT);
  const channelsDir = resolve(options.channelsDir ?? resolve(factoryRoot, '..', '..', 'channels'));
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

  for (const name of listDirectories(channelsDir)) {
    if (name === 'node_modules' || name.startsWith('.')) continue;
    const projectDir = join(channelsDir, name);
    if (resolve(projectDir) === factoryRoot) continue;

    const rootConfig = join(projectDir, 'channel.json');
    if (existsSync(rootConfig)) {
      add(rootConfig, projectDir, projectDir);
      continue;
    }

    const nestedRoot = join(projectDir, 'channels');
    if (!existsSync(nestedRoot)) continue;
    for (const nestedName of listDirectories(nestedRoot)) {
      const configDir = join(nestedRoot, nestedName);
      const nestedConfig = join(configDir, 'channel.json');
      if (existsSync(nestedConfig)) add(nestedConfig, projectDir, configDir);
    }
  }

  channels.sort((a, b) => a.name.localeCompare(b.name, 'de'));
  return { channels, errors };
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

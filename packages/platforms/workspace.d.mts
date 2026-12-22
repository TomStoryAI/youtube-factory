export interface ChannelLocation {
  slug: string;
  projectRoot: string;
  configDir: string;
  configPath: string;
}

export function repoRoot(startDir?: string, env?: NodeJS.ProcessEnv): string;
export function channelsDir(root: string): string;
export function listChannelLocations(dir: string): ChannelLocation[];
export function listChannelSlugs(dir: string): string[];

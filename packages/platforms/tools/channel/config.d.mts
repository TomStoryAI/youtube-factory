export interface ChannelFile {
  slug: string;
  [key: string]: unknown;
}
export function loadChannel(slug: string): ChannelFile;
export function platformSession(
  channel: ChannelFile,
  platform: 'youtube' | 'instagram' | 'tiktok',
  env?: NodeJS.ProcessEnv,
): { port: number; profileDir: string; account: string };

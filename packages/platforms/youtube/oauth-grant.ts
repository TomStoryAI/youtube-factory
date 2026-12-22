import { existsSync } from 'node:fs';
import { join } from 'node:path';
import type { ChannelInfo } from '../channels/types';
import type { FetchLike } from './client';

export interface GrantedChannel {
  id: string;
  title: string;
}

export function findYouTubeClientFile(channel: ChannelInfo, sharedSecretsDir: string): string {
  const shared = join(sharedSecretsDir, 'youtube-client.json');
  if (existsSync(shared)) return shared;
  const own = join(channel.projectRoot, '.secrets', 'youtube-client.json');
  if (existsSync(own)) return own;
  throw new Error(`OAuth client file not found: ${shared} (or ${own})`);
}

export function channelYouTubeTokenFile(channel: ChannelInfo): string {
  return join(channel.projectRoot, '.secrets', 'youtube-oauth.json');
}

export async function verifyGrantedChannel(
  fetchImpl: FetchLike,
  accessToken: string,
  expectedChannelId: string,
): Promise<GrantedChannel> {
  const response = await fetchImpl(
    'https://www.googleapis.com/youtube/v3/channels?part=snippet&mine=true',
    { headers: { Authorization: `Bearer ${accessToken}` } },
  );
  if (!response.ok) {
    let message = 'request failed';
    try {
      const body = (await response.json()) as { error?: { message?: string } };
      message = body.error?.message ?? message;
    } catch {
      // non-JSON body
    }
    throw new Error(`YouTube API ${response.status}: ${message}`);
  }
  const body = (await response.json()) as {
    items?: Array<{ id?: string; snippet?: { title?: string } }>;
  };
  const item = body.items?.[0];
  if (!item?.id) throw new Error('authorized token has no YouTube channel');
  const title = item.snippet?.title ?? '';
  if (item.id !== expectedChannelId) {
    throw new Error(
      `authorized channel ${title} (${item.id}) does not match channel.json youtube.channelId (${expectedChannelId})`,
    );
  }
  return { id: item.id, title };
}

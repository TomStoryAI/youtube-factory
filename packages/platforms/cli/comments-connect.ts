/**
 * npm run comments:connect              shows where each channel can post replies
 * npm run comments:connect -- <slug>    opens the channel's Chrome window with every sign-in that is missing
 * Passwords and permissions are entered by the owner in that window; this script never sees them.
 */
import { existsSync } from 'node:fs';
import { discoverChannels } from '../channels/discover';
import type { ChannelInfo } from '../channels/types';
import { youtubeOwnTokenFile } from '../paths';
import { cdpAlive, connect, hasCookie, launchChrome, openTab } from '../tools/channel/browser.mjs';
import { loadChannel, platformSession } from '../tools/channel/config.mjs';
import { connectYouTube } from './youtube-auth';

const LOGIN = {
  instagram: 'https://www.instagram.com/accounts/login/',
  tiktok: 'https://www.tiktok.com/login',
} as const;
type Social = keyof typeof LOGIN;
const SOCIALS = Object.keys(LOGIN) as Social[];

const wanted = (channel: ChannelInfo): Social[] =>
  SOCIALS.filter((platform) => channel.capabilities[platform]);

async function signedIn(platform: Social, port: number): Promise<boolean> {
  const { browser, context } = await connect(port);
  try {
    return await hasCookie(context, 'sessionid', platform);
  } finally {
    await browser.close();
  }
}

async function overview(channels: ChannelInfo[]): Promise<void> {
  for (const channel of channels) {
    const parts: string[] = [];
    if (channel.capabilities.youtube)
      parts.push(
        `YouTube ${existsSync(youtubeOwnTokenFile(channel.projectRoot)) ? 'ready' : 'MISSING'}`,
      );
    for (const platform of wanted(channel)) {
      const { port } = platformSession(loadChannel(channel.slug), platform);
      const state = !(await cdpAlive(port))
        ? 'Chrome closed'
        : (await signedIn(platform, port))
          ? 'ready'
          : 'MISSING';
      parts.push(`${platform === 'tiktok' ? 'TikTok' : 'Instagram'} ${state}`);
    }
    console.log(`${channel.slug.padEnd(16)} ${parts.join(' | ') || 'no platform yet'}`);
  }
  console.log('\nConnect one: npm run comments:connect -- <channel>');
}

async function connectChannel(channel: ChannelInfo): Promise<void> {
  for (const platform of wanted(channel)) {
    const session = platformSession(loadChannel(channel.slug), platform);
    await launchChrome(session);
    if (await signedIn(platform, session.port)) {
      console.log(`${platform}: ready`);
      continue;
    }
    const { browser, context } = await connect(session.port);
    await openTab(context, LOGIN[platform]);
    await browser.close();
    console.log(
      `${platform}: please sign in as ${session.account} in the Chrome window that just opened`,
    );
  }
  if (!channel.capabilities.youtube) return;
  if (existsSync(youtubeOwnTokenFile(channel.projectRoot))) {
    console.log('youtube: ready');
    return;
  }
  const session = platformSession(loadChannel(channel.slug), 'youtube');
  const granted = await connectYouTube(channel, async (url) => {
    await launchChrome(session);
    const { browser, context } = await connect(session.port);
    await openTab(context, url);
    await browser.close();
    console.log(
      `youtube: please choose ${channel.name} in the Chrome window and allow the access (5 minutes)`,
    );
  });
  console.log(`youtube: ready, ${granted}`);
}

async function main(): Promise<void> {
  const slug = process.argv[2];
  const { channels } = discoverChannels();
  if (!slug) return overview(channels);
  const channel = channels.find((candidate) => candidate.slug === slug);
  if (!channel)
    throw new Error(`unknown channel "${slug}": ${channels.map((c) => c.slug).join(', ')}`);
  return connectChannel(channel);
}

main().then(
  () => process.exit(0),
  (error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  },
);

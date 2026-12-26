import { collectAllAnalytics } from '../analytics/all';
import type { ChannelAnalytics } from '../analytics/collect';
import { discoverChannels } from '../channels/discover';
import { redactSecrets } from '../security/redact';

const percent = (value: number | null | undefined): string =>
  value === null || value === undefined ? '-' : `${Math.round(value)}%`;

function print(channel: ChannelAnalytics): void {
  console.log(`\n## ${channel.title} (${channel.subscribers} subscribers)`);
  for (const video of channel.videos.filter((v) => v.privacy === 'public')) {
    const m = video.metrics;
    console.log(
      `${video.liveViews} views | engaged ${percent(video.engagedShare)} | watched ${percent(m?.averageViewPercentage)} of ${video.durationSec}s | at 3s ${percent(video.watchedAt3s)} | rank at 5s ${video.rank5s ?? '-'} | ${m?.shares ?? '-'} shares | ${video.title}`,
    );
    const engaged = m?.engagedViews ?? 0;
    if (video.drops.length > 0 && engaged < 100) {
      console.log(`    only ${engaged} engaged views: a hint, not proof`);
    }
    for (const drop of video.drops) {
      console.log(
        `    -${Math.round(drop.lost)} points at ${drop.fromSec}-${drop.toSec}s ${drop.said ? `"${drop.said}"` : ''}`,
      );
    }
  }
  if (channel.curvesSkipped > 0) console.log(`! ${channel.curvesSkipped} videos without a curve`);
  for (const error of channel.errors) console.log(`! ${redactSecrets(error)}`);
}

const LEGEND = `rank at 5s: audience kept after 5 seconds compared with similar-length videos on YouTube, 50 is the middle.
engaged: engaged views / views. Values above 100% are replays. "-" means YouTube has no number yet, never zero.`;

async function main(): Promise<void> {
  const data = await collectAllAnalytics({ channels: discoverChannels().channels });
  console.log(LEGEND);
  for (const channel of data.channels) print(channel);
  for (const failure of data.failed) console.log(`! ${failure}`);
  for (const name of data.notConnected) console.log(`! not connected: ${name}`);
  console.log(`\n## Reviews due: ${data.reviewsDue.length}`);
  for (const item of data.reviewsDue) {
    console.log(`${item.hours} h | ${item.title} | write ${item.file}`);
  }
  if (data.channels.length > 0) console.log(`\nSaved: ${data.file}`);
  if (data.failed.length > 0) process.exitCode = 1;
}

main().catch((error) => {
  console.error(redactSecrets(error instanceof Error ? error.message : String(error)));
  process.exit(1);
});

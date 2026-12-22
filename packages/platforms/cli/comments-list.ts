import { loadConfig } from '../promo/config';
import { promoPaths } from '../promo/paths';
import { ensureToken } from '../youtube/auth';
import { createYouTubeClient } from '../youtube/client';

async function main(): Promise<void> {
  const asJson = process.argv.includes('--json');
  const config = loadConfig();
  const paths = promoPaths();
  const token = await ensureToken(paths.tokenFile);
  const client = createYouTubeClient();

  const videoIds = await client.getUploadsVideoIds(token, config.ownChannelId);
  const videos = await client.getVideos(token, videoIds);

  const rows = [];
  for (const video of videos) {
    const result = await client.listVideoComments(token, video.videoId);
    const threads = result.threads.map((thread) => {
      const own = thread.authorChannelId === config.ownChannelId;
      const repliedByOwner = thread.replies.some(
        (reply) => reply.authorChannelId === config.ownChannelId,
      );
      return { ...thread, own, open: !own && !repliedByOwner };
    });
    rows.push({ video, commentsDisabled: result.disabled, threads });
  }

  if (asJson) {
    console.log(JSON.stringify(rows, null, 2));
    return;
  }

  for (const row of rows) {
    const { video, commentsDisabled, threads } = row;
    console.log(
      `\n${video.videoId} | ${video.title} | ${video.viewCount} views | ${threads.length} thread(s)`,
    );
    if (commentsDisabled) console.log('  comments disabled');
    for (const thread of threads) {
      const label = thread.own ? 'OWN' : thread.open ? 'OPEN' : 'ANSWERED';
      const text = thread.text.replace(/\s+/g, ' ').trim();
      console.log(
        `  [${label}] ${thread.commentId} | ${thread.author} (${thread.likeCount} likes, ${thread.publishedAt}): ${text}`,
      );
      for (const reply of thread.replies) {
        console.log(
          `      ↳ ${reply.commentId} | ${reply.author}: ${reply.text.replace(/\s+/g, ' ').trim()}`,
        );
      }
    }
  }

  const open = rows.flatMap((row) => row.threads.filter((thread) => thread.open));
  console.log(`\n${open.length} open comment(s) waiting for a reply`);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});

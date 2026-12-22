import { promoPaths } from '../promo/paths';
import { extractVideoId } from '../promo/video-url';
import { ensureToken } from '../youtube/auth';
import { createYouTubeClient } from '../youtube/client';

async function main(): Promise<void> {
  const raw = process.argv[2] ?? '';
  const videoId = /^[A-Za-z0-9_-]{11}$/.test(raw) ? raw : extractVideoId(raw);
  if (!videoId) {
    console.error('usage: npm run promo:context -- <youtube-url-or-video-id>');
    process.exit(1);
  }

  const token = await ensureToken(promoPaths().tokenFile);
  const client = createYouTubeClient();
  const [video] = await client.getVideos(token, [videoId]);
  if (!video) {
    console.error(`video not found: ${videoId}`);
    process.exit(1);
  }

  console.log(`title: ${video.title}`);
  console.log(`channel: ${video.channelTitle} (${video.channelId})`);
  console.log(`views: ${video.viewCount}`);
  console.log(`published: ${video.publishedAt}`);
  console.log(`url: https://www.youtube.com/shorts/${video.videoId}`);
  console.log(`description:\n${video.description}`);

  const top = await client.getTopComments(token, videoId);
  console.log('\ncomments:');
  if (top.disabled) {
    console.log('comments disabled');
    return;
  }
  if (top.comments.length === 0) {
    console.log('(no comments)');
    return;
  }
  for (const comment of top.comments) {
    console.log(`- [${comment.likeCount}] ${comment.author}: ${comment.text}`);
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});

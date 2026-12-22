import { loadConfig } from '../promo/config';
import { promoPaths } from '../promo/paths';
import { ensureToken } from '../youtube/auth';
import { createYouTubeClient } from '../youtube/client';

async function main(): Promise<void> {
  const rawArgs = process.argv.slice(2);
  const dryRun = rawArgs.includes('--dry-run');
  const args = rawArgs.filter((arg) => arg !== '--dry-run');
  const [commentId, ...textParts] = args;
  const text = textParts.join(' ').trim();

  if (!commentId || !text) {
    console.error('usage: npm run comments:reply -- <commentId> "<reply text>" [--dry-run]');
    process.exit(1);
  }
  if (text.length > 10_000) {
    throw new Error(`reply text is ${text.length} chars (YouTube max 10000)`);
  }

  const config = loadConfig();
  const paths = promoPaths();
  const token = await ensureToken(paths.tokenFile);
  const client = createYouTubeClient();

  const channelId = await client.getCommentChannelId(token, commentId);
  if (channelId !== config.ownChannelId) {
    throw new Error(
      `refusing to reply: comment ${commentId} belongs to channel ${channelId}, not ${config.ownChannelId}`,
    );
  }

  console.log(`channel: ${channelId}`);
  console.log(`reply to ${commentId}: ${text}`);
  if (dryRun) {
    console.log('dry run - nothing was posted');
    return;
  }

  const replyId = await client.replyToComment(token, commentId, text);
  console.log(`posted reply: ${replyId}`);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});

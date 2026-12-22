import { appendHistory, readHistory } from '../promo/history';
import { promoPaths } from '../promo/paths';
import { collectStats } from '../promo/stats';
import { ensureToken } from '../youtube/auth';
import { createYouTubeClient } from '../youtube/client';

async function main(): Promise<void> {
  const paths = promoPaths();
  const history = readHistory(paths.history);
  const token = await ensureToken(paths.tokenFile);
  const client = createYouTubeClient();
  const records = await collectStats(history, client, token, new Date());
  appendHistory(paths.history, records);

  if (records.length === 0) {
    console.log('no posted comments');
    return;
  }
  console.log('commentId\tlikes\treplies');
  for (const record of records) {
    if (record.kind === 'stats') {
      console.log(`${record.commentId}\t${record.likeCount}\t${record.replyCount}`);
    }
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});

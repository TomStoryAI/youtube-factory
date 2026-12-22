import { accessSync, constants, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { loadConfig } from '../promo/config';
import { appendHistory, readHistory } from '../promo/history';
import { promoPaths } from '../promo/paths';
import { previewQueue, processQueue, type QueuePreview } from '../promo/post';
import { parseQueue, renderQueue } from '../promo/queue';
import { ensureToken } from '../youtube/auth';
import { createYouTubeClient } from '../youtube/client';

function printReport(report: QueuePreview, withPost: boolean): void {
  for (const item of report.toPost) {
    const label = withPost ? 'posting' : 'would post';
    console.log(
      `${label}: ${item.entryId} https://www.youtube.com/shorts/${item.videoId} — ${item.text}`,
    );
  }
  for (const entryId of report.rejected) console.log(`reject: ${entryId}`);
  for (const item of report.blocked)
    console.log(`BLOCKED ${item.entryId}: ${item.reasons.join('; ')}`);
  if (report.deferredByRate.length > 0) {
    console.log(`deferred (rate/one-per-run): ${report.deferredByRate.join(', ')}`);
  }
  console.log(`pending: ${report.pending}`);
}

async function main(): Promise<void> {
  const send = process.argv.includes('--send');
  const paths = promoPaths();
  const config = loadConfig();

  if (!existsSync(paths.queue)) {
    console.error(`queue file missing: ${paths.queue}`);
    process.exit(1);
  }

  const entries = parseQueue(readFileSync(paths.queue, 'utf8'));
  const history = readHistory(paths.history);

  if (!send) {
    const preview = previewQueue(entries, history, config, new Date());
    printReport(preview, false);
    process.exit(preview.blocked.length > 0 ? 1 : 0);
  }

  accessSync(paths.queue, constants.W_OK);
  accessSync(dirname(paths.history), constants.W_OK);
  const token = await ensureToken(paths.tokenFile);
  const client = createYouTubeClient();
  const result = await processQueue({
    entries,
    history,
    config,
    now: new Date(),
    postComment: (videoId, text) => client.insertComment(token, videoId, text),
    checkTarget: async (videoId) => {
      const [video] = await client.getVideos(token, [videoId]);
      if (!video) return ['target video not found'];
      const reasons: string[] = [];
      if (video.channelId === config.ownChannelId) reasons.push('target is own channel');
      const top = await client.getTopComments(token, videoId);
      if (top.disabled) reasons.push('comments disabled on target');
      return reasons;
    },
  });

  // History first: if the queue write fails afterwards, the next run reconciles
  // the still-pending entry from history instead of posting a duplicate.
  appendHistory(paths.history, result.records);
  writeFileSync(paths.queue, renderQueue(result.entries));

  for (const item of result.posted) {
    const entry = result.entries.find((candidate) => candidate.id === item.entryId);
    console.log(
      `posted: ${item.entryId} comment ${item.commentId} on https://www.youtube.com/shorts/${entry?.videoId ?? ''}`,
    );
  }
  printReport(result.report, true);
  process.exit(result.report.blocked.length > 0 ? 1 : 0);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});

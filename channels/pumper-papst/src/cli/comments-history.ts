import { readReplyHistory, totalCostUsd } from '../../../../packages/platforms/comments/history';
import { commentsPaths } from '../../../../packages/platforms/comments/paths';

function main(): void {
  const paths = commentsPaths();
  const records = readReplyHistory(paths.history);
  if (records.length === 0) {
    console.log('No comment replies recorded yet');
    return;
  }
  for (const record of records) {
    console.log(
      `${record.ts} | ${record.action} | ${record.platform}:${record.commentId} | @${record.author} | suggestion: ${record.suggestion} | final: ${record.finalText ?? '—'} | replyId: ${record.replyId ?? '—'}`,
    );
  }
  console.log(`\n${records.length} reply record(s)`);
  console.log(`Total suggestion cost: $${totalCostUsd(paths.cost).toFixed(4)}`);
}

main();

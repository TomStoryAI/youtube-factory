/** npm run boss: which channel earns more films, which one stops, and how far the money is. */
import { parseArgs } from 'node:util';
import { savedAnalytics } from '../analytics/all';
import { discoverChannels } from '../channels/discover';
import { goals, NEW_RULES, report, UPLOADS_PER_DAY, uploadsToday } from '../manager/plan';

const count = (value: number): string => Math.round(value).toLocaleString('en-US');

function main(): void {
  const { values } = parseArgs({ options: { skip: { type: 'string', default: '' } } });
  /** Channels the human runs alone. */
  const skip = new Set(values.skip.split(',').filter(Boolean));
  const data = savedAnalytics();
  if (!data) throw new Error('no numbers yet, run: npm run analytics');
  const now = Date.now();
  const configs = new Map(discoverChannels().channels.map((c) => [c.slug, c.config]));
  const hours = (now - Date.parse(data.checkedAt)) / 3_600_000;
  console.log(
    `Numbers from ${data.checkedAt} (${hours.toFixed(0)} h old; refresh: npm run analytics)\n`,
  );
  const rows = data.channels
    .filter((c) => c.slug && !skip.has(c.slug))
    .map((c) => report(c, Date.parse(data.checkedAt)))
    .sort((a, b) => (b.best?.views ?? 0) - (a.best?.views ?? 0));
  for (const r of rows) {
    const retired = configs.get(r.slug ?? '')?.youtube?.status === 'retired';
    const verdict = retired ? 'RETIRED' : r.verdict.toUpperCase();
    console.log(
      `${verdict.padEnd(8)}${r.title.padEnd(18)} best ${count(r.best?.views ?? 0)} | median ${count(r.median)} of ${r.judged} | ${count(r.shortsViews)} Shorts views | ${r.watchHours.toFixed(1)} long hours | ${r.subscribers} subs | ${(r.progress * 100).toFixed(2)}% | ${retired ? 'no new films' : r.why}`,
    );
  }
  const shown = new Set(data.channels.map((c) => c.slug));
  for (const slug of configs.keys())
    if (!shown.has(slug) && !skip.has(slug))
      console.log(`BLIND   ${slug}: npm run analytics:connect`);
  console.log('\nMoney');
  for (const g of goals(now))
    console.log(
      `  ${g.name}: ${count(g.subscribers)} subs and ${count(g.watchHours)} long hours (1 year) or ${count(g.shortsViews)} Shorts views (90 days)`,
    );
  const days = Math.ceil((NEW_RULES - now) / 86_400_000);
  if (days > 0)
    console.log(`  in ${days} days ad money needs 8,000 hours or 20,000,000 Shorts views`);
  const used = uploadsToday(data.channels, now);
  console.log(`\nUploads in 24 h: ${used} of about ${UPLOADS_PER_DAY} (all channels together)`);
}

try {
  main();
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
}

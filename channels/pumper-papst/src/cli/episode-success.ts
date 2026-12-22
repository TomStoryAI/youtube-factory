import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { resolveEpisodeFolder } from '@youtube-factory/pipeline/episodes/paths';
import { collectForProject } from '../../../../packages/platforms/stats/collect';
import { evaluateSuccess, type SuccessConfig } from '../stats/success';

const id = process.argv[2];

if (!id) {
  console.error('usage: npm run episode:success -- <id>');
  process.exit(1);
}

try {
  const folder = resolveEpisodeFolder(id);
  const configPath = join('episodes', folder, 'work', 'success.json');
  const config = JSON.parse(readFileSync(configPath, 'utf8')) as SuccessConfig;
  if (config.episodeId !== id) {
    throw new Error(`success.json episodeId ${config.episodeId} does not match ${id}`);
  }

  const data = await collectForProject(process.cwd());
  const report = evaluateSuccess(data, config);

  if (report.status === 'not-published') {
    console.log(
      `Predigt ${id}: noch nicht auf allen erwarteten Plattformen veröffentlicht — kein Urteil.`,
    );
    process.exit(2);
  }

  console.log(
    `Predigt ${id}: ${report.hoursSincePublished ?? '?'} h seit Veröffentlichung` +
      `${report.withinWindow ? '' : ` (Messfenster ${config.successWindowHours ?? 72} h überschritten)`}`,
  );
  for (const metric of report.metrics) {
    const actual = metric.actual === null ? '—' : String(metric.actual);
    console.log(
      `${metric.pass ? 'PASS' : 'FAIL'}  ${metric.platform.padEnd(9)} ${metric.metric.padEnd(12)} ${actual.padStart(8)}  (Ziel ≥ ${metric.target})`,
    );
  }
  console.log(
    report.pass
      ? `ERFOLG: Predigt ${id} trifft alle vorab festgelegten Ziele.`
      : `NICHT ERFOLGT: mindestens ein Ziel verfehlt.`,
  );
  process.exit(report.pass ? 0 : 1);
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
}

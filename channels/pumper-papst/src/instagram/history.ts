import { appendFileSync, existsSync, mkdirSync, readFileSync } from 'node:fs';
import { dirname } from 'node:path';

export interface PublishIntentRecord {
  kind: 'publish-intent';
  at: string;
  episodeId: string;
  slug: string;
  containerId: string;
}

export interface PublishRecord {
  kind: 'publish';
  at: string;
  episodeId: string;
  slug: string;
  containerId: string;
  mediaId: string;
  permalink: string;
  username: string;
  caption: string;
  mediaProductType: string;
  isAiGenerated: boolean;
}

export type InstagramHistoryRecord = PublishIntentRecord | PublishRecord;

export function readInstagramHistory(path: string): InstagramHistoryRecord[] {
  if (!existsSync(path)) return [];
  const lines = readFileSync(path, 'utf8').split('\n');
  const records: InstagramHistoryRecord[] = [];
  lines.forEach((line, index) => {
    if (line.trim() === '') return;
    try {
      records.push(JSON.parse(line) as InstagramHistoryRecord);
    } catch (error) {
      throw new Error(
        `history line ${index + 1}: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  });
  return records;
}

export function appendInstagramHistory(path: string, records: InstagramHistoryRecord[]): void {
  if (records.length === 0) return;
  mkdirSync(dirname(path), { recursive: true });
  appendFileSync(path, `${records.map((record) => JSON.stringify(record)).join('\n')}\n`);
}

export function episodeHistoryStatus(
  records: InstagramHistoryRecord[],
  episodeId: string,
): { published?: PublishRecord; unresolvedIntent?: PublishIntentRecord } {
  const forEpisode = records.filter((record) => record.episodeId === episodeId);
  const publishes = forEpisode.filter(
    (record): record is PublishRecord => record.kind === 'publish',
  );
  const published = publishes[publishes.length - 1];
  const publishedContainers = new Set(publishes.map((record) => record.containerId));
  const unresolved = forEpisode.filter(
    (record): record is PublishIntentRecord =>
      record.kind === 'publish-intent' && !publishedContainers.has(record.containerId),
  );
  const unresolvedIntent = unresolved[unresolved.length - 1];
  return { published, unresolvedIntent };
}

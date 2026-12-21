import { appendFileSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  appendInstagramHistory,
  episodeHistoryStatus,
  readInstagramHistory,
  type PublishIntentRecord,
  type PublishRecord,
} from './history';

function tempPath(name = 'history.jsonl'): string {
  return join(mkdtempSync(join(tmpdir(), 'ig-history-')), name);
}

function intent(overrides: Partial<PublishIntentRecord> = {}): PublishIntentRecord {
  return {
    kind: 'publish-intent',
    at: '2026-12-16T10:00:00.000Z',
    episodeId: '001',
    slug: 'die-arche-des-bizeps',
    containerId: 'CONTAINER1',
    ...overrides,
  };
}

function publish(overrides: Partial<PublishRecord> = {}): PublishRecord {
  return {
    kind: 'publish',
    at: '2026-12-16T10:01:00.000Z',
    episodeId: '001',
    slug: 'die-arche-des-bizeps',
    containerId: 'CONTAINER1',
    mediaId: 'MEDIA1',
    permalink: 'https://www.instagram.com/reel/MEDIA1/',
    username: 'pumperpapst',
    caption: 'Gott sprach: Noah.',
    mediaProductType: 'REELS',
    isAiGenerated: true,
    ...overrides,
  };
}

describe('readInstagramHistory / appendInstagramHistory', () => {
  it('returns an empty array when the history file does not exist', () => {
    expect(readInstagramHistory(tempPath('missing.jsonl'))).toEqual([]);
  });

  it('round-trips intent and publish records', () => {
    const path = tempPath();
    appendInstagramHistory(path, [intent(), publish()]);
    expect(readInstagramHistory(path)).toEqual([intent(), publish()]);
  });

  it('ignores blank lines', () => {
    const path = tempPath();
    writeFileSync(path, `${JSON.stringify(intent())}\n\n  \n`);
    expect(readInstagramHistory(path)).toEqual([intent()]);
  });

  it('throws with the line number on malformed JSON', () => {
    const path = tempPath();
    writeFileSync(path, `${JSON.stringify(intent())}\nnot json\n`);
    expect(() => readInstagramHistory(path)).toThrow(/line 2/);
  });

  it('does nothing for an empty append list', () => {
    const path = tempPath();
    appendInstagramHistory(path, []);
    expect(readInstagramHistory(path)).toEqual([]);
  });
});

describe('episodeHistoryStatus', () => {
  it('reports an unresolved intent when only an intent exists', () => {
    const status = episodeHistoryStatus([intent()], '001');
    expect(status.published).toBeUndefined();
    expect(status.unresolvedIntent).toEqual(intent());
  });

  it('clears the unresolved intent once a publish with the same container exists', () => {
    const status = episodeHistoryStatus([intent(), publish()], '001');
    expect(status.published).toEqual(publish());
    expect(status.unresolvedIntent).toBeUndefined();
  });

  it('keeps an intent unresolved when the publish has a different containerId', () => {
    const status = episodeHistoryStatus([intent(), publish({ containerId: 'OTHER' })], '001');
    expect(status.published?.containerId).toBe('OTHER');
    expect(status.unresolvedIntent).toEqual(intent());
  });

  it('ignores records for other episodes', () => {
    const status = episodeHistoryStatus(
      [
        intent({ episodeId: '002', containerId: 'C2' }),
        publish({ episodeId: '002', containerId: 'C2', mediaId: 'M2' }),
      ],
      '001',
    );
    expect(status).toEqual({});
  });

  it('returns the latest publish and latest unresolved intent', () => {
    const records = [
      intent({ containerId: 'C1', at: '2026-12-16T10:00:00.000Z' }),
      publish({ containerId: 'C1', mediaId: 'M1', at: '2026-12-16T10:01:00.000Z' }),
      intent({ containerId: 'C2', at: '2026-12-16T11:00:00.000Z' }),
      intent({ containerId: 'C3', at: '2026-12-16T12:00:00.000Z' }),
      publish({ containerId: 'C1', mediaId: 'M1b', at: '2026-12-16T12:01:00.000Z' }),
    ];
    const status = episodeHistoryStatus(records, '001');
    expect(status.published?.mediaId).toBe('M1b');
    expect(status.unresolvedIntent?.containerId).toBe('C3');
  });
});

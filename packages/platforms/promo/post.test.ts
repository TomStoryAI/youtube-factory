import { describe, expect, it } from 'vitest';
import type { PromoConfig } from './config';
import type { DecisionRecord, HistoryRecord } from './history';
import { previewQueue, processQueue } from './post';
import type { QueueEntry } from './queue';

const config: PromoConfig = {
  humanId: 'owner',
  ownChannelId: 'UCown',
  queries: ['q1'],
  lookbackDays: 14,
  minViews: 1000,
  blocklistChannels: [],
  blocklistVideos: [],
  maxCommentsPerDay: 3,
  minMinutesBetweenPosts: 20,
  requireApproval: true,
  bannedPhrases: ['mein kanal'],
  maxLength: 200,
};
const now = new Date('2026-12-15T12:00:00Z');

function entry(overrides: Partial<QueueEntry> = {}): QueueEntry {
  return {
    id: 'c-1',
    targetUrl: 'https://www.youtube.com/shorts/abcDEF12345',
    videoId: 'abcDEF12345',
    title: 'Titel',
    text: 'Iss Rind. Viel Rind.',
    verdict: { kind: 'approve' },
    status: 'pending',
    ...overrides,
  };
}

function posted(overrides: Partial<DecisionRecord> = {}): DecisionRecord {
  return {
    kind: 'decision',
    at: '2026-12-15T09:00:00Z',
    entryId: 'c-old',
    videoId: 'vid00000001',
    verdict: 'approve',
    proposedText: 'Wer Leg Day skippt, wird von Gott geskippt.',
    finalText: 'Wer Leg Day skippt, wird von Gott geskippt.',
    commentId: 'cmt-old',
    ...overrides,
  };
}

describe('previewQueue', () => {
  it('separates pending, rejected, edited and one post candidate', () => {
    const entries = [
      entry({ id: 'c-pending', verdict: { kind: 'pending' } }),
      entry({ id: 'c-approve', verdict: { kind: 'approve' } }),
      entry({ id: 'c-edit', verdict: { kind: 'edit', text: 'Salat schrumpft den Bizeps.' } }),
      entry({ id: 'c-reject', verdict: { kind: 'reject', reason: 'passt nicht' } }),
    ];
    const preview = previewQueue(entries, [], config, now);
    expect(preview.toPost).toEqual([
      {
        entryId: 'c-approve',
        videoId: 'abcDEF12345',
        text: 'Iss Rind. Viel Rind.',
        verdict: 'approve',
      },
    ]);
    expect(preview.deferredByRate).toEqual(['c-edit']);
    expect(preview.rejected).toEqual(['c-reject']);
    expect(preview.blocked).toEqual([]);
    expect(preview.pending).toBe(1);
  });

  it('uses the edited text when an edit is the post candidate', () => {
    const preview = previewQueue(
      [entry({ id: 'c-edit', verdict: { kind: 'edit', text: 'Neuer Text' } })],
      [],
      config,
      now,
    );
    expect(preview.toPost[0]).toEqual({
      entryId: 'c-edit',
      videoId: 'abcDEF12345',
      text: 'Neuer Text',
      verdict: 'edit',
    });
  });

  it('posts only the first valid candidate per run', () => {
    const preview = previewQueue(
      [entry({ id: 'c-1' }), entry({ id: 'c-2', text: 'Salat schrumpft den Bizeps.' })],
      [],
      config,
      now,
    );
    expect(preview.toPost.map((p) => p.entryId)).toEqual(['c-1']);
    expect(preview.deferredByRate).toEqual(['c-2']);
  });

  it('blocks banned phrases, URLs, over-long text and duplicates', () => {
    const history: HistoryRecord[] = [posted()];
    const preview = previewQueue(
      [
        entry({ id: 'c-banned', text: 'Schaut in mein Kanal' }),
        entry({ id: 'c-url', text: 'Mehr: https://example.de/x' }),
        entry({ id: 'c-long', text: 'W'.repeat(201) }),
        entry({ id: 'c-dup', text: 'Wer Leg Day skippt, wird von Gott geskippt.' }),
        entry({ id: 'c-near', text: 'Wer Leg Day skippt, wird von Gott gesprungen.' }),
      ],
      history,
      config,
      now,
    );
    expect(preview.toPost).toEqual([]);
    expect(preview.blocked.find((b) => b.entryId === 'c-banned')!.reasons).toContain(
      'banned phrase "mein kanal"',
    );
    expect(preview.blocked.find((b) => b.entryId === 'c-url')!.reasons).toContain('contains URL');
    expect(preview.blocked.find((b) => b.entryId === 'c-long')!.reasons.join('\n')).toMatch(
      /too long/,
    );
    expect(preview.blocked.find((b) => b.entryId === 'c-dup')!.reasons).toContain(
      'duplicate of c-old',
    );
    expect(preview.blocked.find((b) => b.entryId === 'c-near')!.reasons.join('\n')).toMatch(
      /duplicate of c-old/,
    );
  });

  it('defers by daily cap and by spacing', () => {
    const capped: HistoryRecord[] = [
      posted({ entryId: 'a', at: '2026-12-15T08:00:00Z', commentId: 'c1' }),
      posted({ entryId: 'b', at: '2026-12-15T09:00:00Z', commentId: 'c2' }),
      posted({ entryId: 'c', at: '2026-12-15T10:00:00Z', commentId: 'c3' }),
    ];
    expect(previewQueue([entry()], capped, config, now).deferredByRate).toEqual(['c-1']);
    const recent: HistoryRecord[] = [posted({ at: '2026-12-15T11:45:00Z' })];
    expect(previewQueue([entry()], recent, config, now).deferredByRate).toEqual(['c-1']);
    const spaced: HistoryRecord[] = [posted({ at: '2026-12-15T11:35:00Z' })];
    expect(previewQueue([entry()], spaced, config, now).toPost.map((p) => p.entryId)).toEqual([
      'c-1',
    ]);
  });
});

describe('processQueue', () => {
  it('posts the approved entry, records the reject and leaves pending untouched', async () => {
    const entries = [
      entry({ id: 'c-pending', verdict: { kind: 'pending' } }),
      entry({ id: 'c-approve', verdict: { kind: 'approve' } }),
      entry({ id: 'c-reject', verdict: { kind: 'reject', reason: 'passt nicht' } }),
    ];
    const calls: Array<[string, string]> = [];
    const result = await processQueue({
      entries,
      history: [],
      config,
      now,
      postComment: async (videoId, text) => {
        calls.push([videoId, text]);
        return 'c1';
      },
    });
    expect(calls).toEqual([['abcDEF12345', 'Iss Rind. Viel Rind.']]);
    expect(result.posted).toEqual([
      { entryId: 'c-approve', commentId: 'c1', text: 'Iss Rind. Viel Rind.' },
    ]);
    expect(
      result.entries.map((e) => ({ id: e.id, status: e.status, commentId: e.commentId })),
    ).toEqual([
      { id: 'c-pending', status: 'pending', commentId: undefined },
      { id: 'c-approve', status: 'posted', commentId: 'c1' },
      { id: 'c-reject', status: 'recorded', commentId: undefined },
    ]);
    expect(result.records).toEqual([
      {
        kind: 'decision',
        at: '2026-12-15T12:00:00.000Z',
        entryId: 'c-reject',
        videoId: 'abcDEF12345',
        verdict: 'reject',
        proposedText: 'Iss Rind. Viel Rind.',
        reason: 'passt nicht',
      },
      {
        kind: 'decision',
        at: '2026-12-15T12:00:00.000Z',
        entryId: 'c-approve',
        videoId: 'abcDEF12345',
        verdict: 'approve',
        proposedText: 'Iss Rind. Viel Rind.',
        finalText: 'Iss Rind. Viel Rind.',
        commentId: 'c1',
      },
    ]);
    expect(entries[1].status).toBe('pending');
  });

  it('does not post or record again on a second run', async () => {
    const first = await processQueue({
      entries: [
        entry({ id: 'c-approve' }),
        entry({ id: 'c-reject', verdict: { kind: 'reject', reason: 'nein' } }),
      ],
      history: [],
      config,
      now,
      postComment: async () => 'c1',
    });
    const history: HistoryRecord[] = [...first.records];
    let calls = 0;
    const second = await processQueue({
      entries: first.entries,
      history,
      config,
      now: new Date('2026-12-15T12:30:00Z'),
      postComment: async () => {
        calls += 1;
        return 'c2';
      },
    });
    expect(calls).toBe(0);
    expect(second.posted).toEqual([]);
    expect(second.records).toEqual([]);
    expect(second.entries.map((e) => e.status)).toEqual(['posted', 'recorded']);
  });

  it('does not post blocked entries and leaves them pending', async () => {
    let calls = 0;
    const entries = [entry({ id: 'c-banned', text: 'Schaut in mein Kanal' })];
    const result = await processQueue({
      entries,
      history: [],
      config,
      now,
      postComment: async () => {
        calls += 1;
        return 'c1';
      },
    });
    expect(calls).toBe(0);
    expect(result.records).toEqual([]);
    expect(result.entries[0].status).toBe('pending');
    expect(result.report.blocked[0].entryId).toBe('c-banned');
  });

  it('reconciles queue entries already recorded in history without posting again', async () => {
    const history: HistoryRecord[] = [posted({ entryId: 'c-approve', commentId: 'c-old' })];
    const preview = previewQueue([entry({ id: 'c-approve' })], history, config, now);
    expect(preview.toPost).toEqual([]);
    expect(preview.pending).toBe(0);

    let calls = 0;
    const result = await processQueue({
      entries: [entry({ id: 'c-approve' })],
      history,
      config,
      now,
      postComment: async () => {
        calls += 1;
        return 'c-new';
      },
    });
    expect(calls).toBe(0);
    expect(result.posted).toEqual([]);
    expect(result.records).toEqual([]);
    expect(result.entries[0].status).toBe('posted');
    expect(result.entries[0].commentId).toBe('c-old');
  });

  it('reconciles an already recorded rejection without duplicating history', async () => {
    const history: HistoryRecord[] = [
      {
        kind: 'decision',
        at: '2026-12-15T09:00:00Z',
        entryId: 'c-reject',
        videoId: 'abcDEF12345',
        verdict: 'reject',
        proposedText: 'Iss Rind. Viel Rind.',
        reason: 'passt nicht',
      },
    ];
    const result = await processQueue({
      entries: [entry({ id: 'c-reject', verdict: { kind: 'reject', reason: 'passt nicht' } })],
      history,
      config,
      now,
      postComment: async () => 'c-new',
    });
    expect(result.records).toEqual([]);
    expect(result.entries[0].status).toBe('recorded');
  });

  it('blocks the post when checkTarget reports a problem', async () => {
    let calls = 0;
    const blocked = await processQueue({
      entries: [entry({ id: 'c-1' })],
      history: [],
      config,
      now,
      postComment: async () => {
        calls += 1;
        return 'c1';
      },
      checkTarget: async () => ['comments disabled on target'],
    });
    expect(calls).toBe(0);
    expect(blocked.posted).toEqual([]);
    expect(blocked.entries[0].status).toBe('pending');
    expect(blocked.report.blocked).toEqual([
      { entryId: 'c-1', reasons: ['comments disabled on target'] },
    ]);

    const allowed = await processQueue({
      entries: [entry({ id: 'c-1' })],
      history: [],
      config,
      now,
      postComment: async () => 'c2',
      checkTarget: async () => [],
    });
    expect(allowed.posted).toEqual([
      { entryId: 'c-1', commentId: 'c2', text: 'Iss Rind. Viel Rind.' },
    ]);
    expect(allowed.entries[0].status).toBe('posted');
  });
});

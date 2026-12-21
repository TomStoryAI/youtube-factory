import { describe, expect, it } from 'vitest';
import { parseQueue, parseVerdict, type QueueEntry, renderQueue } from './queue';

const ENTRY = `## c-2026-12-15-01
- target: https://www.youtube.com/shorts/abcDEF12345
- title: Bruder, die Bibel war der Trainingsplan
- text: Wer Leg Day skippt, wird von Gott geskippt.
- verdict:
- status: pending
`;

function section(fields: Record<string, string>, id = 'c-2026-12-15-01'): string {
  return `## ${id}\n${Object.entries(fields)
    .map(([k, v]) => `- ${k}: ${v}`)
    .join('\n')}\n`;
}

const BASE = {
  target: 'https://www.youtube.com/shorts/abcDEF12345',
  title: 'Titel',
  text: 'Iss Rind. Viel Rind.',
  verdict: '',
  status: 'pending',
};

describe('parseQueue', () => {
  it('parses a pending entry', () => {
    expect(parseQueue(`# Promo Queue\n\n${ENTRY}`)).toEqual([
      {
        id: 'c-2026-12-15-01',
        targetUrl: 'https://www.youtube.com/shorts/abcDEF12345',
        videoId: 'abcDEF12345',
        title: 'Bruder, die Bibel war der Trainingsplan',
        text: 'Wer Leg Day skippt, wird von Gott geskippt.',
        verdict: { kind: 'pending' },
        status: 'pending',
      },
    ]);
  });

  it('returns [] for empty or heading-only input', () => {
    expect(parseQueue('')).toEqual([]);
    expect(parseQueue('# Promo Queue\n')).toEqual([]);
  });

  it('parses approve, edit and reject verdicts', () => {
    expect(parseVerdict('approve')).toEqual({ kind: 'approve' });
    expect(parseVerdict('edit: Salat schrumpft den Bizeps.')).toEqual({
      kind: 'edit',
      text: 'Salat schrumpft den Bizeps.',
    });
    expect(parseVerdict('reject: zu frech')).toEqual({ kind: 'reject', reason: 'zu frech' });
    expect(parseVerdict('')).toEqual({ kind: 'pending' });
  });

  it('round-trips through renderQueue', () => {
    const entries: QueueEntry[] = [
      {
        id: 'c-1',
        targetUrl: 'https://www.youtube.com/shorts/abcDEF12345',
        videoId: 'abcDEF12345',
        title: 'Titel: mit Doppelpunkt',
        text: 'Gott sprach: „Iss Rind. Viel Rind."',
        verdict: { kind: 'edit', text: 'Neuer Text: mit Doppelpunkt' },
        status: 'pending',
      },
      {
        id: 'c-2',
        targetUrl: 'https://www.youtube.com/watch?v=xyzXYZ98765',
        videoId: 'xyzXYZ98765',
        title: 'Zweiter',
        text: 'Wheymen.',
        verdict: { kind: 'approve' },
        status: 'posted',
        commentId: 'Ugx123',
      },
      {
        id: 'c-3',
        targetUrl: 'https://youtu.be/qqqQQQ12345',
        videoId: 'qqqQQQ12345',
        title: 'Dritter',
        text: 'Salat? Nein.',
        verdict: { kind: 'reject', reason: 'passt nicht zum Video' },
        status: 'recorded',
      },
    ];
    expect(parseQueue(renderQueue(entries))).toEqual(entries);
  });

  it('throws an error naming the entry id for bad input', () => {
    const noText =
      '## c-bad-1\n- target: https://www.youtube.com/shorts/abcDEF12345\n- title: T\n- verdict:\n- status: pending\n';
    expect(() => parseQueue(noText)).toThrow(/c-bad-1.*text/);
    const badVerdict = section({ ...BASE, verdict: 'maybe' }, 'c-bad-2');
    expect(() => parseQueue(badVerdict)).toThrow(/c-bad-2/);
    const badUrl = section({ ...BASE, target: 'https://example.com/x' }, 'c-bad-3');
    expect(() => parseQueue(badUrl)).toThrow(/c-bad-3/);
    const badStatus = section({ ...BASE, status: 'weird' }, 'c-bad-4');
    expect(() => parseQueue(badStatus)).toThrow(/c-bad-4/);
    const dup = `${section(BASE, 'c-dup')}\n${section(BASE, 'c-dup')}`;
    expect(() => parseQueue(dup)).toThrow(/c-dup/);
  });

  it('rejects edit/reject verdicts without text or reason', () => {
    expect(() => parseQueue(section({ ...BASE, verdict: 'edit:' }))).toThrow(/edit needs text/i);
    expect(() => parseQueue(section({ ...BASE, verdict: 'reject:' }))).toThrow(
      /reject needs reason/i,
    );
  });

  it('fails loudly on malformed headings instead of merging entries', () => {
    const second = section(
      { ...BASE, target: 'https://www.youtube.com/shorts/xyzXYZ98765', text: 'Zweiter Text' },
      'c-2',
    );
    for (const badHeading of ['### c-2', '##c-2', '# c-2']) {
      const md = `${section(BASE, 'c-1')}\n${second.replace('## c-2', badHeading)}`;
      expect(() => parseQueue(md)).toThrow(/c-2|heading/i);
    }
    const indented = `${section(BASE, 'c-1')}\n  ## c-2\n- text: x\n`;
    expect(() => parseQueue(indented)).toThrow(/c-1|c-2/);
  });

  it('fails loudly on wrapped continuations, indented fields and duplicate fields', () => {
    const wrapped = `${section(BASE, 'c-1')}eingewickelte Zeile\n`;
    expect(() => parseQueue(wrapped)).toThrow(/c-1/);
    const indented = section(BASE, 'c-1').replace(
      '- text: Iss Rind. Viel Rind.',
      '  - text: Iss Rind. Viel Rind.',
    );
    expect(() => parseQueue(indented)).toThrow(/c-1/);
    const duplicate = `${section(BASE, 'c-1')}- text: Zweiter Text\n`;
    expect(() => parseQueue(duplicate)).toThrow(/c-1.*duplicate/i);
    const junk = `# Promo Queue\n\nzufälliger Text\n`;
    expect(() => parseQueue(junk)).toThrow(/unexpected|zufälliger/i);
  });
});

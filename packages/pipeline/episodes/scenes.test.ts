import { describe, expect, it } from 'vitest';
import { SCENE_KINDS, parseScene } from './scenes';

const hookProps = {
  eyebrow: '01 · The hook',
  tag: 'Real run',
  terminal: ['$ claude'],
  lines: ['Your CLAUDE.md', 'is eating your context.'],
};

describe('parseScene', () => {
  it('accepts all six scene kinds and rejects unknown/missing props', () => {
    expect(parseScene({ kind: 'hook', props: hookProps }).kind).toBe('hook');
    expect(SCENE_KINDS).toEqual(['hook', 'statement', 'terminal', 'bars', 'file-tree', 'loop']);
    expect(() => parseScene({ kind: 'nope', props: {} })).toThrow(/invalid scene/);
    expect(() =>
      parseScene({ kind: 'hook', props: { eyebrow: 'x', tag: 'y', terminal: [], lines: [] } }),
    ).toThrow(/invalid scene/);
  });

  it('accepts every scene kind with its typed props', () => {
    expect(
      parseScene({
        kind: 'statement',
        props: { eyebrow: 'e', tag: 't', lines: ['a', 'b'], highlightIndex: 1, note: 'n', star: true },
      }).kind,
    ).toBe('statement');
    expect(
      parseScene({
        kind: 'terminal',
        props: {
          eyebrow: 'e',
          tag: 't',
          title: 'claude code',
          badge: 'Real run',
          lines: [{ segments: [{ text: '$ claude', tone: 'gold' }], atMs: 150 }],
          bar: { label: 'context used', valueLabel: '38%', fillPct: 38, atMs: 2050 },
          callout: 'Tax #1',
        },
      }).kind,
    ).toBe('terminal');
    expect(
      parseScene({
        kind: 'bars',
        props: {
          eyebrow: 'e',
          tag: 't',
          title: 'Context is rent.',
          highlightWord: 'rent',
          rows: [{ label: 'Turn 1', fillPct: 68, tone: 'orange', tag: 're-sent', atMs: 350 }],
          legend: ['orange = CLAUDE.md'],
        },
      }).kind,
    ).toBe('bars');
    expect(
      parseScene({
        kind: 'file-tree',
        props: {
          eyebrow: 'e',
          tag: 't',
          fileName: 'CLAUDE.md',
          badge: 'Keep it short',
          lines: [{ segments: [{ text: '## Repo memory' }], atMs: 150 }],
          tree: { root: 'wiki/index.md', leaves: ['hooks.md', 'tokens.md'], pickIndex: 1, note: 'one page', atMs: 1500 },
        },
      }).kind,
    ).toBe('file-tree');
    expect(
      parseScene({
        kind: 'loop',
        props: {
          eyebrow: 'e',
          tag: 't',
          lines: ['A wiki', 'beats a wall of text.'],
          highlightLast: true,
          ringLabel: '0.8s',
          note: 'Last frame = frame 0',
        },
      }).kind,
    ).toBe('loop');
  });

  it('bounds atMs, fillPct, pickIndex and frozenFrame', () => {
    expect(() =>
      parseScene({
        kind: 'bars',
        props: {
          eyebrow: 'x',
          tag: 'y',
          title: 't',
          rows: [{ label: 'a', fillPct: 120, tone: 'orange', tag: 'z', atMs: 0 }],
          legend: [],
        },
      }),
    ).toThrow();
    expect(() =>
      parseScene({
        kind: 'terminal',
        props: { eyebrow: 'x', tag: 'y', title: 't', lines: [{ segments: [{ text: 'a' }], atMs: 70000 }] },
      }),
    ).toThrow();
    expect(() =>
      parseScene({
        kind: 'file-tree',
        props: {
          eyebrow: 'x',
          tag: 'y',
          fileName: 'f',
          lines: [{ segments: [{ text: 'a' }], atMs: 0 }],
          tree: { root: 'r', leaves: ['a'], pickIndex: 2, note: 'n', atMs: 0 },
        },
      }),
    ).toThrow();
    expect(() =>
      parseScene({
        kind: 'loop',
        props: { eyebrow: 'x', tag: 'y', lines: ['a'], ringLabel: '0.8s', note: 'n' },
        frozenFrame: -1,
      }),
    ).toThrow();
    expect(
      parseScene({
        kind: 'loop',
        props: { eyebrow: 'x', tag: 'y', lines: ['a'], ringLabel: '0.8s', note: 'n' },
        frozenFrame: 0,
      }).frozenFrame,
    ).toBe(0);
  });

  it('rejects more than 8 lines and unknown tones', () => {
    expect(() =>
      parseScene({
        kind: 'hook',
        props: { eyebrow: 'x', tag: 'y', terminal: ['$ claude'], lines: Array.from({ length: 9 }, (_, i) => `l${i}`) },
      }),
    ).toThrow(/invalid scene/);
    expect(() =>
      parseScene({
        kind: 'terminal',
        props: {
          eyebrow: 'x',
          tag: 'y',
          title: 't',
          lines: [{ segments: [{ text: 'a', tone: 'neon' }], atMs: 0 }],
        },
      }),
    ).toThrow(/invalid scene/);
  });
});

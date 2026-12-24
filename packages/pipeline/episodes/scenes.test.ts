import { describe, expect, it } from 'vitest';
import { SCENE_KINDS, parseScene } from './scenes';

const hookProps = {
  eyebrow: '01 · The hook',
  tag: 'Real run',
  terminal: ['$ claude'],
  lines: ['Your CLAUDE.md', 'is eating your context.'],
};

describe('parseScene', () => {
  it('accepts all eight scene kinds and rejects unknown/missing props', () => {
    expect(parseScene({ kind: 'hook', props: hookProps }).kind).toBe('hook');
    expect(SCENE_KINDS).toEqual([
      'hook',
      'statement',
      'terminal',
      'bars',
      'file-tree',
      'loop',
      'story',
      'cartoon',
      'walter',
    ]);
    expect(() => parseScene({ kind: 'nope', props: {} })).toThrow(/invalid scene/);
    expect(() =>
      parseScene({ kind: 'hook', props: { eyebrow: 'x', tag: 'y', terminal: [], lines: [] } }),
    ).toThrow(/invalid scene/);
  });

  it('keeps cartoon props as they are; the channel checks them strictly', () => {
    const props = { set: 'kitchen', things: [{ what: 'fridge', at: 'left' }] };
    expect(parseScene({ kind: 'cartoon', props }).props).toEqual(props);
    expect(() => parseScene({ kind: 'cartoon', props: {} })).toThrow(/invalid scene/);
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

  it('validates illustrated story scenes and the data their act needs', () => {
    const story = (props: Record<string, unknown>) =>
      parseScene({ kind: 'story', props: { lines: ['One idea.'], ...props } });

    expect(story({ act: 'dial', level: 4, fromLevel: 1 }).kind).toBe('story');
    expect(story({ act: 'game', checks: { pass: 2, total: 11 } }).kind).toBe('story');
    expect(
      story({ act: 'race', items: [{ label: 'low', value: '71 s', amount: 40 }] }).kind,
    ).toBe('story');
    expect(story({ act: 'route' }).kind).toBe('story');

    expect(() => story({ act: 'nope' })).toThrow(/invalid scene/);
    expect(() => story({ act: 'dial' })).toThrow(/level/);
    expect(() => story({ act: 'dial', level: 5 })).toThrow(/invalid scene/);
    expect(() => story({ act: 'game', checks: { pass: 12, total: 11 } })).toThrow(/checks/);
    expect(() => story({ act: 'race' })).toThrow(/items/);
    expect(() => story({ act: 'command' })).toThrow(/command/);
    expect(() => story({ act: 'route', lines: ['a'], highlightIndex: 1 })).toThrow(/out of range/);
  });

  it('validates the comparison and build acts of story scenes', () => {
    const story = (props: Record<string, unknown>) =>
      parseScene({ kind: 'story', props: { lines: ['One idea.'], ...props } });
    const pair = [
      { label: 'A', value: '93%', amount: 93 },
      { label: 'B', value: '7%', amount: 7 },
    ];

    for (const act of ['balance', 'coins', 'gates']) {
      expect(story({ act, items: pair }).kind).toBe('story');
      expect(() => story({ act })).toThrow(/two items/);
      expect(() => story({ act, items: pair.slice(1) })).toThrow(/two items/);
    }
    expect(story({ act: 'balance', items: pair, previous: pair, unit: 'coins' }).kind).toBe('story');
    expect(() => story({ act: 'balance', items: pair, previous: pair.slice(1) })).toThrow(/previous/);
    expect(() => story({ act: 'balance', items: pair, unit: 'fish' })).toThrow(/invalid scene/);
    expect(story({ act: 'logbook', days: [[3, 0], [5, 1]], firstDay: 7 }).kind).toBe('story');
    expect(() => story({ act: 'logbook' })).toThrow(/days/);
    expect(story({ act: 'repo', repo: 'owner/name', command: 'npm test' }).kind).toBe('story');
    expect(() => story({ act: 'repo', repo: 'owner/name' })).toThrow(/command/);
    expect(() => story({ act: 'repo', repo: 'no-slash', command: 'x' })).toThrow(/invalid scene/);
    expect(story({ act: 'blueprint' }).kind).toBe('story');
  });

  it('validates the cargo, review and terminal acts of story scenes', () => {
    const story = (props: Record<string, unknown>) =>
      parseScene({ kind: 'story', props: { lines: ['One idea.'], ...props } });
    const pair = [
      { label: 'A', value: 'build this', amount: 50, highlight: true },
      { label: 'B', value: 'done', amount: 50 },
    ];

    expect(story({ act: 'cargo', items: pair, opening: true }).kind).toBe('story');
    expect(() => story({ act: 'cargo' })).toThrow(/items/);
    expect(story({ act: 'reviews', counts: [0, 0, 2] }).kind).toBe('story');
    expect(() => story({ act: 'reviews' })).toThrow(/counts/);
    expect(() => story({ act: 'reviews', counts: [-1] })).toThrow(/invalid scene/);
    expect(story({ act: 'terminals', items: pair }).kind).toBe('story');
    expect(() => story({ act: 'terminals', items: pair.slice(1) })).toThrow(/two items/);
  });


  it('validates walter scenes: all acts accepted, required props enforced', () => {
    const walter = (props: Record<string, unknown>) =>
      parseScene({ kind: 'walter', props: { lines: ['Kitzel dich selbst.'], ...props } });
    const pair = [
      { label: 'Fremde Finger', value: 'sofort', amount: 100 },
      { label: 'Eigene Hand', value: 'fast nichts', amount: 12 },
    ];

    expect(walter({ act: 'tickle' }).kind).toBe('walter');
    expect(walter({ act: 'tickle', payoff: true, highlightIndex: 0 }).kind).toBe('walter');
    expect(walter({ act: 'tickleCompare', items: pair }).kind).toBe('walter');
    expect(walter({ act: 'gentleStroke', items: pair }).kind).toBe('walter');
    expect(
      walter({ act: 'brainCopy', command: 'Bewegung', copy: 'Kopie', target: 'Kleinhirn' }).kind,
    ).toBe('walter');
    expect(
      walter({ act: 'cerebellumDesk', when: 'wann?', where: 'wo?', prediction: 'Vorhersage' }).kind,
    ).toBe('walter');
    expect(walter({ act: 'volumeKnob', from: 85, to: 20, knowLabel: 'Das bin ich' }).kind).toBe(
      'walter',
    );
    expect(walter({ act: 'studyScans', year: '1998', items: pair }).kind).toBe('walter');
    expect(walter({ act: 'cableLink', strength: 85, touch: 'Tastzentrum' }).kind).toBe('walter');
    expect(walter({ act: 'delayArc', delayMs: 200, items: pair }).kind).toBe('walter');

    for (const act of [
      'rainHook',
      'geosminSource',
      'streptoSpores',
      'noseSpoon',
      'rainDrop',
      'bubbleBurst',
      'dryOils',
      'petrichorCard',
      'scentMix',
      'spinHook',
      'canals',
      'fluidLag',
      'hairSignal',
      'stillSpinning',
      'brainBelieves',
      'eyeJerk',
      'settleDial',
      'fixPoint',
    ]) {
      expect(walter({ act, labels: ['a', 'b'] }).kind).toBe('walter');
    }
    expect(() => walter({ act: 'rainHook', labels: [] })).toThrow(/invalid scene/);
    expect(() =>
      walter({ act: 'rainHook', labels: Array.from({ length: 9 }, (_, i) => `l${i}`) }),
    ).toThrow(/invalid scene/);

    expect(() => walter({ act: 'nope' })).toThrow(/invalid scene/);
    expect(() => walter({ act: 'tickle', lines: [] })).toThrow(/invalid scene/);
    expect(() => walter({ act: 'tickle', lines: ['a', 'b', 'c', 'd', 'e'] })).toThrow(
      /invalid scene/,
    );
    expect(() => walter({ act: 'tickle', highlightIndex: 1 })).toThrow(/out of range/);
    expect(() => walter({ act: 'tickleCompare', items: pair.slice(1) })).toThrow(/two items/);
    expect(() => walter({ act: 'brainCopy', command: 'x', copy: 'y' })).toThrow(/target/);
    expect(() => walter({ act: 'studyScans', items: pair })).toThrow(/year/);
    expect(() => walter({ act: 'delayArc', delayMs: 20, items: pair })).toThrow(/invalid scene/);
    expect(() => walter({ act: 'volumeKnob', from: 120, to: 20, knowLabel: 'x' })).toThrow(
      /invalid scene/,
    );
  });
});

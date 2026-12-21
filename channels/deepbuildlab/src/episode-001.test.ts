import { parseEpisode } from '@youtube-factory/pipeline/episodes/schema';
import { expect, it } from 'vitest';
import config from '../pipeline.config';

const scene = (kind: string, props: Record<string, unknown>, frozenFrame?: number) => ({
  kind,
  props,
  ...(frozenFrame === undefined ? {} : { frozenFrame }),
});

it('a 30 s, 12-shot mix with scene loop-back validates and tiles 0..30', () => {
  const at = (n: number) => Number(n.toFixed(3));
  const step = 29.2 / 12;
  const kinds = [
    'hook',
    'terminal',
    'terminal',
    'statement',
    'bars',
    'statement',
    'bars',
    'file-tree',
    'statement',
    'file-tree',
    'statement',
    'loop',
  ];
  const shots: unknown[] = kinds.map((kind, i) => {
    const id = String(i + 1).padStart(2, '0');
    const props =
      kind === 'hook'
        ? {
            eyebrow: '01 · The hook',
            tag: 'Real run',
            terminal: ['$ claude'],
            lines: ['Your CLAUDE.md', 'is eating your context.'],
          }
        : kind === 'loop'
          ? {
              eyebrow: '12 · Loop',
              tag: '0.8 s',
              lines: ['A wiki beats', 'a wall of text.'],
              ringLabel: '0.8s',
              note: 'last frame = frame 0',
            }
          : kind === 'terminal'
            ? {
                eyebrow: 'e',
                tag: 'Real run',
                title: 'claude',
                lines: [{ segments: [{ text: '$ claude' }], atMs: 0 }],
              }
            : kind === 'bars'
              ? {
                  eyebrow: 'e',
                  tag: 'Animated',
                  title: 't',
                  rows: [{ label: 'Turn 1', fillPct: 50, tone: 'orange', tag: 're-sent', atMs: 0 }],
                  legend: [],
                }
              : kind === 'file-tree'
                ? {
                    eyebrow: 'e',
                    tag: 'Real file',
                    fileName: 'CLAUDE.md',
                    lines: [{ segments: [{ text: '## Repo memory' }], atMs: 0 }],
                    tree: {
                      root: 'wiki/index.md',
                      leaves: ['hooks.md'],
                      pickIndex: 0,
                      note: 'n',
                      atMs: 0,
                    },
                  }
                : { eyebrow: 'e', tag: 'Animated', lines: ['One idea.'] };
    return {
      id,
      start: at(i * step),
      end: at((i + 1) * step),
      scene: scene(kind, props),
      motion: { type: 'static' },
    };
  });
  shots.push({
    id: '12-loop',
    start: 29.2,
    end: 30,
    scene: scene(
      'loop',
      {
        eyebrow: '12 · Loop',
        tag: '0.8 s',
        lines: ['A wiki beats', 'a wall of text.'],
        ringLabel: '0.8s',
        note: 'last frame = frame 0',
      },
      0,
    ),
    loopBack: true,
    motion: { type: 'static' },
  });
  const episode = parseEpisode(
    {
      id: '001',
      title: 'Your CLAUDE.md is eating your context',
      width: 1080,
      height: 1920,
      fps: 30,
      vo: 'public/episodes/001-x/work/audio/vo/vo.mp3',
      shots,
    },
    config,
  );
  expect(episode.shots).toHaveLength(13);
  expect(episode.shots[0].start).toBe(0);
  expect(episode.shots.at(-1)!.end).toBe(30);
  for (let i = 1; i < episode.shots.length; i++) {
    expect(episode.shots[i].start).toBe(episode.shots[i - 1].end);
  }
});

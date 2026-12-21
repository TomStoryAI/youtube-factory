import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, it } from 'vitest';
import { buildAgyPrompt, findNewestImage, generateWithAgy, resolveImageProvider } from './agy';

const shot = { id: '01', prompt: 'Ein Bild.', refs: ['bible/broses/01-front.png'] } as any;

it('resolves the provider from flags and env', () => {
  expect(resolveImageProvider(['--manual'], {})).toBe('manual');
  expect(resolveImageProvider([], { FACTORY_IMAGE_PROVIDER: 'manual' })).toBe('manual');
  expect(resolveImageProvider([], {})).toBe('agy');
});

it('puts the exact save path and refs in the prompt', () => {
  const p = buildAgyPrompt(shot, ['bible/broses/01-front.png'], 'C:/p/shots/002/raw/01a.png');
  expect(p).toContain('C:/p/shots/002/raw/01a.png');
  expect(p).toContain('bible/broses/01-front.png');
  expect(p).toContain('9:16');
});

it('falls back to the newest brain image when agy does not save', async () => {
  const root = mkdtempSync(join(tmpdir(), 'agy-'));
  try {
    const brain = join(root, 'brain/conv');
    mkdirSync(brain, { recursive: true });
    const newest = join(brain, 'out.png');
    writeFileSync(newest, 'img');
    const out = join(root, 'shots/002/raw/01a.png');
    mkdirSync(join(root, 'shots/002/raw'), { recursive: true });
    await generateWithAgy({
      label: '01a',
      prompt: 'x',
      refs: [],
      outputPath: out,
      brainRoot: join(root, 'brain'),
      run: async () => {
        writeFileSync(newest, 'img');
        return { stdout: '', stderr: '' };
      },
      now: () => Date.now() - 10_000,
    });
    expect(findNewestImage(join(root, 'brain'), 0)).toBe(newest);
    expect(findNewestImage(join(root, 'brain'), Date.now() + 60_000)).toBeUndefined();
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

it('fails with the shot id and output tail', async () => {
  await expect(
    generateWithAgy({
      label: '01a',
      prompt: 'x',
      refs: [],
      outputPath: 'C:/nope/01a.png',
      brainRoot: 'C:/nope/brain',
      run: async () => ({ stdout: '', stderr: 'boom' }),
      now: () => 0,
    }),
  ).rejects.toThrow(/01a|boom/);
});

it('finds an image written during the run, not only before it', async () => {
  const root = mkdtempSync(join(tmpdir(), 'agy-live-'));
  try {
    const brain = join(root, 'brain/conv');
    mkdirSync(brain, { recursive: true });
    const out = join(root, 'shots/002/raw/01a.png');
    mkdirSync(join(root, 'shots/002/raw'), { recursive: true });

    await generateWithAgy({
      label: '01a',
      prompt: 'x',
      refs: [],
      outputPath: out,
      brainRoot: join(root, 'brain'),
      run: async () => {
        await new Promise((resolve) => setTimeout(resolve, 40));
        writeFileSync(join(brain, 'out.png'), 'img');
        return { stdout: '', stderr: '' };
      },
      now: () => Date.now(),
    });

    expect(existsSync(out)).toBe(true);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

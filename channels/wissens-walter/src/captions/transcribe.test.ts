import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, it } from 'vitest';
import { transcribeEpisode } from './transcribe';

it('uses the script text and Whisper timing', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'captions-'));
  try {
    const script = join(dir, 'script.md');
    writeFileSync(script, 'Der Bizeps wächst');
    const out = join(dir, 'captions.json');
    const result = await transcribeEpisode({
      episodeId: '002',
      voPath: 'vo.mp3',
      scriptPath: script,
      outPath: out,
      force: true,
      deps: {
        prepare: async () => {},
        toWav: async () => 'x.wav',
        transcribe: async () => [
          { text: ' Der', offsets: { from: 0, to: 200 } },
          { text: ' Bezeps', offsets: { from: 200, to: 500 } },
          { text: ' wächst', offsets: { from: 500, to: 900 } },
        ],
      },
    });
    expect(result.captions[0].text).toBe('Der Bizeps wächst');
    expect(result.captions[0].tokens[1]).toMatchObject({
      text: 'Bizeps',
      startMs: 200,
      endMs: 500,
    });
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

it('falls back to raw Whisper text when no script is supplied', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'captions-raw-'));
  try {
    const out = join(dir, 'captions.json');
    const result = await transcribeEpisode({
      episodeId: '002',
      voPath: 'vo.mp3',
      outPath: out,
      force: true,
      deps: {
        prepare: async () => {},
        toWav: async () => 'x.wav',
        transcribe: async () => [{ text: ' Bezeps', offsets: { from: 0, to: 400 } }],
      },
    });
    expect(result.captions[0].text).toBe('Bezeps');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

it('ignores headings and comments in the spoken script', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'captions-clean-'));
  try {
    const script = join(dir, 'script.md');
    writeFileSync(
      script,
      '# Titel — Sprechtext\n\n<!--\nProduction note, not narration.\n-->\n\nDer Bizeps wächst',
    );
    const out = join(dir, 'captions.json');
    const result = await transcribeEpisode({
      episodeId: '002',
      voPath: 'vo.mp3',
      scriptPath: script,
      outPath: out,
      force: true,
      deps: {
        prepare: async () => {},
        toWav: async () => 'x.wav',
        transcribe: async () => [
          { text: ' Der', offsets: { from: 0, to: 200 } },
          { text: ' Bizeps', offsets: { from: 200, to: 500 } },
          { text: ' wächst', offsets: { from: 500, to: 900 } },
        ],
      },
    });
    expect(result.captions[0].text).toBe('Der Bizeps wächst');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

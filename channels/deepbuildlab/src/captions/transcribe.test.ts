import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, it } from 'vitest';
import { transcribeEpisode } from './transcribe';

it('uses the script text and Whisper timing, with English as the default language', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'captions-'));
  try {
    const script = join(dir, 'script.md');
    writeFileSync(script, 'Your CLAUDE.md is eating your context');
    const out = join(dir, 'captions.json');
    let seenLanguage: string | undefined;
    const result = await transcribeEpisode({
      episodeId: '001',
      voPath: 'vo.mp3',
      scriptPath: script,
      outPath: out,
      force: true,
      deps: {
        prepare: async () => {},
        toWav: async () => 'x.wav',
        transcribe: async (_wav, language) => {
          seenLanguage = language;
          return [
            { text: ' Your', offsets: { from: 0, to: 200 } },
            { text: ' clod', offsets: { from: 200, to: 500 } },
            { text: ' md', offsets: { from: 500, to: 650 } },
            { text: ' is', offsets: { from: 650, to: 800 } },
            { text: ' eating', offsets: { from: 800, to: 1100 } },
            { text: ' your', offsets: { from: 1100, to: 1300 } },
            { text: ' context', offsets: { from: 1300, to: 1700 } },
          ];
        },
      },
    });
    expect(seenLanguage).toBe('en');
    expect(result.captions.map((page) => page.text).join(' ')).toBe(
      'Your CLAUDE.md is eating your context',
    );
    expect(result.captions[0].tokens[1]).toMatchObject({
      text: 'CLAUDE.md',
      startMs: 200,
      endMs: 650,
    });
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

it('lets the caller override the language', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'captions-lang-'));
  try {
    const out = join(dir, 'captions.json');
    let seenLanguage: string | undefined;
    await transcribeEpisode({
      episodeId: '001',
      voPath: 'vo.mp3',
      outPath: out,
      force: true,
      language: 'de',
      deps: {
        prepare: async () => {},
        toWav: async () => 'x.wav',
        transcribe: async (_wav, language) => {
          seenLanguage = language;
          return [{ text: ' Hallo', offsets: { from: 0, to: 400 } }];
        },
      },
    });
    expect(seenLanguage).toBe('de');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

it('falls back to raw Whisper text when no script is supplied', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'captions-raw-'));
  try {
    const out = join(dir, 'captions.json');
    const result = await transcribeEpisode({
      episodeId: '001',
      voPath: 'vo.mp3',
      outPath: out,
      force: true,
      deps: {
        prepare: async () => {},
        toWav: async () => 'x.wav',
        transcribe: async () => [{ text: ' Context', offsets: { from: 0, to: 400 } }],
      },
    });
    expect(result.captions[0].text).toBe('Context');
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
      '# Title — Spoken Script\n\n<!--\nProduction note, not narration.\n-->\n\nOne real run.',
    );
    const out = join(dir, 'captions.json');
    const result = await transcribeEpisode({
      episodeId: '001',
      voPath: 'vo.mp3',
      scriptPath: script,
      outPath: out,
      force: true,
      deps: {
        prepare: async () => {},
        toWav: async () => 'x.wav',
        transcribe: async () => [
          { text: ' One', offsets: { from: 0, to: 200 } },
          { text: ' real', offsets: { from: 200, to: 500 } },
          { text: ' run', offsets: { from: 500, to: 900 } },
        ],
      },
    });
    expect(result.captions[0].text).toBe('One real run.');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

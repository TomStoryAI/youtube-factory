import { describe, expect, it } from 'vitest';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { checkPlanFiles, formatPlanTable, parsePlan, type EpisodePlan } from './plan';

const suffix = 'vertical 9:16, classical biblical oil painting, no text, no watermark';
const shot = (id: string) => ({
  id, beat: 'Hook', scriptLine: `Zeile ${id}`, keywords: [`wort${id}`],
  prompt: `Szene ${id}. ${suffix}`, refs: [], motion: 'zoomIn' as const, durationHint: 3,
});
const plan = (count = 14): EpisodePlan => ({
  id: '002', title: 'Test', slug: 'test',
  sourceScript: 'episodes/002-test/script.md',
  script: 'episodes/002-test/spoken.md', targetDuration: 40, imageOptions: 2,
  styleSuffix: suffix, refs: {}, shots: Array.from({ length: count }, (_, i) => shot(String(i + 1).padStart(2, '0'))),
  audio: {
    vo: 'episodes/002-test/work/audio/vo/raw.mp3',
    music: 'episodes/002-test/work/audio/music/organ.mp3',
    sfxDir: 'episodes/002-test/work/audio/sfx',
  },
});

describe('parsePlan', () => {
  it('accepts 14 shots and rejects 7', () => {
    expect(parsePlan(plan()).shots).toHaveLength(14);
    expect(() => parsePlan(plan(7))).toThrow(/8/);
  });
  it('rejects duplicate shot ids', () => {
    const p = plan(); p.shots[1].id = '01';
    expect(() => parsePlan(p)).toThrow(/unique/i);
  });
  it('rejects a prompt without the style suffix', () => {
    const p = plan(); p.shots[0].prompt = 'no style here';
    expect(() => parsePlan(p)).toThrow(/style suffix/i);
  });
  it('rejects a target outside 25–55 seconds', () => {
    expect(() => parsePlan({ ...plan(), targetDuration: 56 })).toThrow(/25–55/);
    expect(() => parsePlan({ ...plan(), targetDuration: 24 })).toThrow(/25–55/);
  });
  it('accepts a target up to the 55 second hard cap', () => {
    expect(parsePlan({ ...plan(), targetDuration: 55 }).targetDuration).toBe(55);
  });
});

describe('checkPlanFiles', () => {
  it('names missing ref files and unknown shot ref keys', () => {
    const root = mkdtempSync(join(tmpdir(), 'plan-'));
    try {
      mkdirSync(join(root, 'episodes/002-test/work/audio/vo'), { recursive: true });
      writeFileSync(join(root, 'episodes/002-test/script.md'), '# Test');
      writeFileSync(join(root, 'episodes/002-test/spoken.md'), 'Hallo');
      writeFileSync(join(root, 'episodes/002-test/work/audio/vo/raw.mp3'), '');
      const p = plan();
      p.refs = { broses: ['content/bible/broses/01-front.png'] };
      p.shots[0].refs = ['missing/key'];
      const failures = checkPlanFiles(p, root);
      expect(failures.join('\n')).toMatch(/content\/bible\/broses\/01-front\.png/);
      expect(failures.join('\n')).toMatch(/missing\/key/);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  it('treats the raw VO and music as pending until media is required', () => {
    const root = mkdtempSync(join(tmpdir(), 'plan-media-'));
    try {
      mkdirSync(join(root, 'episodes/002-test/work/audio/vo'), { recursive: true });
      writeFileSync(join(root, 'episodes/002-test/script.md'), '# Test');
      writeFileSync(join(root, 'episodes/002-test/spoken.md'), 'Hallo');
      const p = plan();

      expect(checkPlanFiles(p, root).join('\n')).not.toMatch(/raw VO|music bed/);
      expect(checkPlanFiles(p, root, { requireMedia: true }).join('\n')).toMatch(/raw VO/);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});

describe('formatPlanTable', () => {
  it('prints one table row per shot', () => {
    const table = formatPlanTable(plan());
    expect(table.split('\n')).toHaveLength(15); // header + 14 shots
    expect(table).toContain('01');
    expect(table).toContain('Hook');
  });
});

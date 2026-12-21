import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { episodePaths } from './paths';
import { nextAction } from './status';

const SCENE_SHOT = {
  id: '01',
  source: 'scene',
  scene: { kind: 'statement', props: { eyebrow: 'e', tag: 't', lines: ['Hi'] } },
};

describe('nextAction', () => {
  it('walks an episode from script to final through the gates', () => {
    const root = mkdtempSync(join(tmpdir(), 'status-'));
    try {
      const paths = episodePaths('001', 'test', root);
      expect(nextAction('001', paths)).toBe('Stage 1 — write script.md');

      mkdirSync(paths.workDir, { recursive: true });
      writeFileSync(paths.script, '# script');
      writeFileSync(paths.spokenScript, 'Hello world.');
      writeFileSync(
        paths.plan,
        JSON.stringify({ id: '001', shots: [SCENE_SHOT, { id: '02', source: 'capture' }] }),
      );
      expect(nextAction('001', paths)).toBe('Stage 2 — npm run episode:prompts -- 001');

      writeFileSync(paths.prompts, '# prompts');
      expect(nextAction('001', paths)).toBe('G2 — add redacted captures, review contact');

      mkdirSync(paths.pickedShots, { recursive: true });
      writeFileSync(`${paths.pickedShots}/02.png`, 'png');
      expect(nextAction('001', paths)).toBe('G3 — generate + approve voice');

      mkdirSync(paths.voDir, { recursive: true });
      writeFileSync(paths.vo, 'mp3');
      expect(nextAction('001', paths)).toBe('captions');

      writeFileSync(paths.captions, '[]');
      expect(nextAction('001', paths)).toBe('timeline: npm run episode:timeline -- 001');

      writeFileSync(paths.manifest, '{}');
      expect(nextAction('001', paths)).toBe('build: npm run episode:build -- 001');

      writeFileSync(paths.final, 'mp4');
      expect(nextAction('001', paths)).toBe('G4/G5 — review final.mp4, finish upload.md');
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  it('skips the capture step when the plan has only scenes', () => {
    const root = mkdtempSync(join(tmpdir(), 'status-scenes-'));
    try {
      const paths = episodePaths('001', 'test', root);
      mkdirSync(paths.workDir, { recursive: true });
      writeFileSync(paths.script, '# script');
      writeFileSync(paths.spokenScript, 'Hello world.');
      writeFileSync(paths.plan, JSON.stringify({ id: '001', shots: [SCENE_SHOT] }));
      writeFileSync(paths.prompts, '# prompts');
      expect(nextAction('001', paths)).toBe('G3 — generate + approve voice');
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});

import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { scaffoldEpisode } from '@youtube-factory/pipeline/episodes/scaffold';
import { expect, it } from 'vitest';
import config from '../pipeline.config';

it('scaffolds a pumper-papst episode with its German templates', () => {
  const root = mkdtempSync(join(tmpdir(), 'pp-scaffold-'));
  try {
    mkdirSync(join(root, 'content/bible'), { recursive: true });
    writeFileSync(join(root, 'content/bible/look.md'), '```\nvertical 9:16, oil painting\n```\n');
    const { paths } = scaffoldEpisode({ id: '010', title: 'Test Predigt', root, config });
    expect(paths.slug).toBe('test-predigt');
    expect(readFileSync(join(root, paths.script), 'utf8')).toContain('Predigt 010');
    expect(readFileSync(join(root, paths.plan), 'utf8')).toContain('"targetDuration": 58');
    expect(readFileSync(join(root, paths.plan), 'utf8')).toContain('vertical 9:16, oil painting');
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

import { describe, expect, it } from 'vitest';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { episodePaths } from '../episodes/paths';
import type { EpisodePlan } from '../episodes/plan';
import { applyPromptSheet, parsePromptSheet, renderPromptSheet } from './prompts';
import { ensurePromptSheet, refreshPromptSheet, syncPromptsFromSheet } from './prompt-source';

const suffix = 'vertical 9:16, no text';
const makePlan = (): EpisodePlan => ({
  id: '002',
  title: 'Test',
  slug: 'test',
  sourceScript: 'episodes/002-test/script.md',
  script: 'episodes/002-test/spoken.md',
  targetDuration: 58,
  imageOptions: 1,
  styleSuffix: suffix,
  refs: {},
  shots: [
    {
      id: '01',
      beat: 'Hook',
      scriptLine: 'Gott sprach',
      keywords: ['Gott'],
      prompt: `Alt. ${suffix}`,
      refs: [],
      motion: 'zoomIn',
    },
  ],
  audio: {
    vo: 'episodes/002-test/work/audio/vo/raw.mp3',
    sfxDir: 'episodes/002-test/work/audio/sfx',
  },
});

it('parses prompts from a rendered sheet', () => {
  const paths = episodePaths('002', 'test');
  const plan = makePlan();
  const sheet = renderPromptSheet(plan, paths);
  expect(parsePromptSheet(sheet).get('01')).toBe(`Alt. ${suffix}`);
});

it('merges edited prompt text back into the plan only', () => {
  const paths = episodePaths('002', 'test');
  const plan = makePlan();
  const sheet = renderPromptSheet(plan, paths).replace(
    `Alt. ${suffix}`,
    `Neu und lustig. ${suffix}`,
  );
  const result = applyPromptSheet(plan, sheet);
  expect(result.changed).toEqual(['01']);
  expect(result.plan.shots[0].prompt).toBe(`Neu und lustig. ${suffix}`);
  expect(result.plan.shots[0].keywords).toEqual(['Gott']);
});

it('rejects a sheet prompt missing the style suffix or with an unknown shot', () => {
  const paths = episodePaths('002', 'test');
  const plan = makePlan();
  const sheet = renderPromptSheet(plan, paths);
  expect(() => applyPromptSheet(plan, sheet.replace(suffix, ''))).toThrow(/01.*style suffix/);
  expect(() => applyPromptSheet(plan, `${sheet}\n## 99 — Extra\n\nText ${suffix}\n`)).toThrow(
    /unknown shot 99/,
  );
});

it('syncs sheet edits into plan.json and refresh keeps the edited text', () => {
  const root = mkdtempSync(join(tmpdir(), 'prompt-src-'));
  try {
    const paths = episodePaths('002', 'test');
    mkdirSync(join(root, paths.workDir), { recursive: true });
    const plan = makePlan();
    writeFileSync(join(root, paths.plan), JSON.stringify(plan, null, 2));

    const created = ensurePromptSheet(plan, paths, undefined, root);
    expect(created.created).toBe(true);

    const sheetPath = join(root, paths.prompts);
    writeFileSync(
      sheetPath,
      readFileSync(sheetPath, 'utf8').replace(`Alt. ${suffix}`, `Edited. ${suffix}`),
    );

    const synced = syncPromptsFromSheet(plan, paths, root);
    expect(synced.changed).toEqual(['01']);
    const saved = JSON.parse(readFileSync(join(root, paths.plan), 'utf8')) as EpisodePlan;
    expect(saved.shots[0].prompt).toBe(`Edited. ${suffix}`);

    const refreshed = refreshPromptSheet(saved, paths, undefined, root);
    expect(refreshed.changed).toEqual([]);
    expect(readFileSync(sheetPath, 'utf8')).toContain(`Edited. ${suffix}`);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

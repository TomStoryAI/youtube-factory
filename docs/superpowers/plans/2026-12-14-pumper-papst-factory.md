# Pumper Papst — Episode Factory Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Turn the one-off episode-1 pipeline into a repeatable `/pumper-papst-factory` workflow: scaffold, plan, images, voice, captions, timeline, build, and upload sheet for any episode id, with human gates and no code edits per episode.

**Architecture:** A small path/plan layer (`src/episodes/`) is the single source of per-episode names and validation. Every deterministic step becomes an idempotent `npm run episode:*` CLI built from tested functions; the skill only orchestrates and makes creative calls. Existing commands (`transcribe`, `mix`, `qa`, `render`, `dry-run`) keep working and episode 001 keeps its exact output paths.

**Tech Stack:** Node 22, TypeScript 7, tsx, Remotion 4, Zod, Vitest 5, FFmpeg/FFprobe, Whisper.cpp, Windows 11.

**Spec:** `docs/superpowers/specs/2026-12-10-pumper-papst-factory-design.md`

## Global Constraints

- Windows 11; commands run from the repo root with PowerShell or Git Bash; use forward-slash paths in code.
- Episode ids are three digits (`001`, `002`); titles are German.
- Render spec: 1080×1920, 30 fps, H.264, AAC 48 kHz, ≤ 60 s, −14 LUFS ±1, true peak ≤ −1 dBTP.
- No text of any kind inside generated images; all text comes from Remotion.
- No episode-specific id, slug, or filename may be hardcoded in code; derive from `plan.json` or `episode.json`.
- Every CLI is idempotent and refuses to overwrite an existing output without `--force`.
- Manual image mode is first-class; the Antigravity adapter is optional and must never be required to finish an episode.
- Human gates are mandatory: script/look, images, voice, cut, upload. A CLI never advances a gate itself.
- Episode 001 must still validate, render, mix, and pass QA with exactly `renders/001/die-arche-des-bizeps_v1.mp4`.
- Every commit message ends with `Co-Authored-By: Claude Code <noreply@anthropic.com>`.

## File Structure

Create:

- `src/episodes/paths.ts` — slug rules and every per-episode path.
- `src/episodes/plan.ts` — plan types, Zod validation, plan file checks, plan table.
- `src/episodes/scaffold.ts` — `episode:new` logic (dirs, templates, audio-library copy).
- `src/episodes/timeline.ts` — keyword/proportional timing from plan + captions; manifest builder.
- `src/episodes/build.ts` — Remotion argument construction and build stage labels.
- `src/upload/sheet.ts` — upload-sheet skeleton.
- `src/images/prompts.ts` — prompt sheet, expected option paths, verification.
- `src/images/agy.ts` — optional Antigravity adapter with injectable runner.
- `src/captions/align.ts` — script-aware word alignment.
- `src/captions/transcribe.ts` — Whisper orchestration with injected deps.
- `src/audio/voice.ts` — VO normalization and duration guard.
- `src/qa/run.ts` — shared ffprobe + loudnorm measurement.
- `src/cli/episode-new.ts`, `episode-check.ts`, `episode-images.ts`, `episode-voice.ts`, `episode-captions.ts`, `episode-timeline.ts`, `episode-build.ts`, `episode-upload.ts` — thin CLIs.
- `.claude/skills/pumper-papst-factory/SKILL.md` — the orchestration skill.

Modify:

- `src/cli/mix.ts`, `src/cli/qa.ts` — derive paths from id/slug instead of the hardcoded episode-1 filename.
- `src/cli/transcribe.ts` — use `transcribeEpisode` and script-aware alignment.
- `src/captions/words.ts` and `src/captions/words.test.ts` — remove hardcoded corrections.
- `src/render/Root.tsx` — only if the default props import needs to stay; no behavioral change.
- `package.json` — add the eight `episode:*` scripts.
- `audio/library/` — copy the CC0 cue pack and the public-domain organ bed for `episode:new`.
- `docs/superpowers/specs/2026-12-10-pumper-papst-factory-design.md` — mark approved.

## Review Focus

1. **Cross-episode leakage:** `episode:build 002` must read only `episodes/002`, `shots/002`, `audio/002`, `public/002` paths. Tested in Task 1.
2. **Scaffold data loss:** `episode:new 002` on an existing episode must fail before writing; `--force` must add missing files without deleting any existing asset. Tested in Task 4.
3. **Timeline monotonicity:** a keyword that repeats must be matched only after the previous shot's start, and no shot may get zero or negative duration. Tested in Task 12.
4. **Caption truthfulness:** captions must never display a heard word that is absent from the script; missing script words get interpolated timing, never invented text. Tested in Task 9.
5. **Voice length:** a VO longer than `targetDuration` must fail with the measured duration and an `--atempo` suggestion, never silently truncate. Tested in Task 10.

---

### Task 0: Commit the approved design and this plan

**Files:**
- Modify: `docs/superpowers/specs/2026-12-10-pumper-papst-factory-design.md:4`
- Create: `docs/superpowers/plans/2026-12-14-pumper-papst-factory.md`

- [ ] **Step 1: Change the spec status line to `**Status:** Approved 2026-12-14`**
- [ ] **Step 2: Commit both documents**

```bash
git add docs/superpowers/specs/2026-12-10-pumper-papst-factory-design.md docs/superpowers/plans/2026-12-14-pumper-papst-factory.md
git commit -m "docs: approve pumper-papst-factory design and implementation plan

Co-Authored-By: Claude Code <noreply@anthropic.com>"
```

---

### Task 1: Episode paths and slug resolution

**Files:**
- Create: `src/episodes/paths.ts`
- Test: `src/episodes/paths.test.ts`
- Modify: `src/cli/mix.ts`, `src/cli/qa.ts`

**Interfaces:**
- Produces:
  - `slugify(title: string): string` — lowercase, `ä→ae ö→oe ü→ue ß→ss`, other non-`[a-z0-9]` runs to `-`, trimmed.
  - `interface EpisodePaths { id, slug, script, spokenScript, rawVo, vo, plan, manifest, captions, shortlist, shotsDir, rawShots, pickedShots, contact, musicDir, sfxDir, outVisual, renderDir, final, upload: string }`
  - `episodePaths(id: string, slug: string, root?: string): EpisodePaths`
  - `resolveEpisodeSlug(id: string, root?: string): string` — `plan.slug`, else `slugify(episode.title)`, else throw.

- [ ] **Step 1: Write the failing test**

```ts
import { describe, expect, it } from 'vitest';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { episodePaths, resolveEpisodeSlug, slugify } from './paths';

describe('slugify', () => {
  it('keeps German titles readable in filenames', () => {
    expect(slugify('Die Arche des Bizeps')).toBe('die-arche-des-bizeps');
    expect(slugify('Broses und die Kreatinisierung der Muskeln'))
      .toBe('broses-und-die-kreatinisierung-der-muskeln');
    expect(slugify('Ärger & Öl: 100% Bizeps!')).toBe('aerger-oel-100-bizeps');
  });
});

describe('episodePaths', () => {
  it('keeps episode 001 output names exactly as before', () => {
    const p = episodePaths('001', 'die-arche-des-bizeps');
    expect(p.final).toBe('renders/001/die-arche-des-bizeps_v1.mp4');
    expect(p.outVisual).toBe('out/001-visual.mp4');
    expect(p.plan).toBe('episodes/001/plan.json');
    expect(p.rawShots).toBe('shots/001/raw');
    expect(p.vo).toBe('audio/001/vo/vo.mp3');
  });
});

describe('resolveEpisodeSlug', () => {
  it('prefers plan.slug, then the manifest title, then fails', () => {
    const root = mkdtempSync(join(tmpdir(), 'paths-'));
    try {
      mkdirSync(join(root, 'episodes/002'), { recursive: true });
      writeFileSync(join(root, 'episodes/002/plan.json'), JSON.stringify({ slug: 'from-plan' }));
      expect(resolveEpisodeSlug('002', root)).toBe('from-plan');

      mkdirSync(join(root, 'episodes/001'), { recursive: true });
      writeFileSync(join(root, 'episodes/001/episode.json'), JSON.stringify({ title: 'Die Arche des Bizeps' }));
      expect(resolveEpisodeSlug('001', root)).toBe('die-arche-des-bizeps');

      expect(() => resolveEpisodeSlug('003', root)).toThrow(/no plan\.json or episode\.json/);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});
```

- [ ] **Step 2: Run it and confirm it fails**

Run: `npx vitest run src/episodes/paths.test.ts`
Expected: FAIL — `paths.ts` cannot be resolved.

- [ ] **Step 3: Implement `src/episodes/paths.ts`**

Use `path.posix.join` so returned paths always use `/`, including when `root` is set in tests. Fields: `script = scripts/<id>-<slug>.md`; `spokenScript = audio/<id>/vo/script.md`; `rawVo = audio/<id>/vo/raw.mp3`; `vo = audio/<id>/vo/vo.mp3`; `plan/manifest/captions/shortlist = episodes/<id>/*.json`; `shotsDir/rawShots/pickedShots/contact = shots/<id>...`; `musicDir/sfxDir = audio/<id>...`; `outVisual = out/<id>-visual.mp4`; `renderDir = renders/<id>`; `final = renders/<id>/<slug>_v1.mp4`; `upload = upload/<id>.md`.

- [ ] **Step 4: Run the test and confirm it passes**

Run: `npx vitest run src/episodes/paths.test.ts`
Expected: PASS.

- [ ] **Step 5: Parameterize `mix` and `qa`**

In `src/cli/mix.ts`, replace the hardcoded slug with `resolveEpisodeSlug(episodeId)` and `episodePaths(episodeId, slug)`. Use `paths.outVisual`, `paths.final`. In `src/cli/qa.ts`, default the file to `episodePaths(episode, resolveEpisodeSlug(episode)).final`. Keep `--file` as the third argument so ad-hoc QA still works.

- [ ] **Step 6: Verify episode 001 still resolves to the same names**

Run: `npx tsx -e "import {episodePaths,resolveEpisodeSlug} from './src/episodes/paths.ts'; const p=episodePaths('001',resolveEpisodeSlug('001')); console.log(p.final,p.outVisual)"`
Expected: `renders/001/die-arche-des-bizeps_v1.mp4 out/001-visual.mp4`.

- [ ] **Step 7: Commit**

```bash
git add src/episodes/paths.ts src/episodes/paths.test.ts src/cli/mix.ts src/cli/qa.ts
git commit -m "feat: per-episode paths and slug resolution"
```

---

### Task 2: Plan schema and file checks

**Files:**
- Create: `src/episodes/plan.ts`
- Test: `src/episodes/plan.test.ts`

**Interfaces:**
- Produces:
  - `interface PlanShot { id: string; beat: string; scriptLine: string; keywords: string[]; prompt: string; refs: string[]; motion: MotionType; sfx?: { cue: string; at: string | number; gainDb?: number }[]; durationHint?: number }`
  - `interface EpisodePlan { id; title; slug; sourceScript; script; targetDuration; imageOptions; styleSuffix; refs: Record<string, string[]>; shots: PlanShot[]; audio: { vo: string; music?: string; sfxDir: string } }`
  - `parsePlan(input: unknown): EpisodePlan` — 14–18 shots, unique ids, motion enum, `targetDuration` 55–60, `imageOptions` 1–4, every prompt contains `styleSuffix` verbatim, `scriptLine` non-empty.
  - `checkPlanFiles(plan: EpisodePlan, root?: string): string[]` — returns human-readable failures for missing `sourceScript`, `script`, `audio.vo`, ref files, and shot ref keys absent from `refs`.
  - `formatPlanTable(plan: EpisodePlan): string`
  - `loadPlan(id: string, root?: string): EpisodePlan`

- [ ] **Step 1: Write the failing test**

```ts
import { describe, expect, it } from 'vitest';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { checkPlanFiles, parsePlan, type EpisodePlan } from './plan';

const suffix = 'vertical 9:16, classical biblical oil painting, no text, no watermark';
const shot = (id: string) => ({
  id, beat: 'Hook', scriptLine: `Zeile ${id}`, keywords: [`wort${id}`],
  prompt: `Szene ${id}. ${suffix}`, refs: [], motion: 'zoomIn' as const, durationHint: 3,
});
const plan = (count = 14): EpisodePlan => ({
  id: '002', title: 'Test', slug: 'test', sourceScript: 'scripts/002-test.md',
  script: 'audio/002/vo/script.md', targetDuration: 58, imageOptions: 2,
  styleSuffix: suffix, refs: {}, shots: Array.from({ length: count }, (_, i) => shot(String(i + 1).padStart(2, '0'))),
  audio: { vo: 'audio/002/vo/raw.mp3', music: 'audio/002/music/organ.mp3', sfxDir: 'audio/002/sfx' },
});

describe('parsePlan', () => {
  it('accepts 14 shots and rejects 13', () => {
    expect(parsePlan(plan()).shots).toHaveLength(14);
    expect(() => parsePlan(plan(13))).toThrow(/14/);
  });
  it('rejects duplicate shot ids', () => {
    const p = plan(); p.shots[1].id = '01';
    expect(() => parsePlan(p)).toThrow(/unique/i);
  });
  it('rejects a prompt without the style suffix', () => {
    const p = plan(); p.shots[0].prompt = 'no style here';
    expect(() => parsePlan(p)).toThrow(/style suffix/i);
  });
  it('rejects a target outside 55–60 seconds', () => {
    expect(() => parsePlan({ ...plan(), targetDuration: 61 })).toThrow(/55/);
  });
});

describe('checkPlanFiles', () => {
  it('names missing ref files and unknown shot ref keys', () => {
    const root = mkdtempSync(join(tmpdir(), 'plan-'));
    try {
      mkdirSync(join(root, 'scripts'), { recursive: true });
      mkdirSync(join(root, 'audio/002/vo'), { recursive: true });
      writeFileSync(join(root, 'scripts/002-test.md'), '# Test');
      writeFileSync(join(root, 'audio/002/vo/script.md'), 'Hallo');
      writeFileSync(join(root, 'audio/002/vo/raw.mp3'), '');
      const p = plan();
      p.refs = { broses: ['bible/broses/01-front.png'] };
      p.shots[0].refs = ['missing/key'];
      const failures = checkPlanFiles(p, root);
      expect(failures.join('\n')).toMatch(/bible\/broses\/01-front\.png/);
      expect(failures.join('\n')).toMatch(/missing\/key/);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});
```

- [ ] **Step 2: Run it and confirm it fails**

Run: `npx vitest run src/episodes/plan.test.ts`
Expected: FAIL — `plan.ts` cannot be resolved.

- [ ] **Step 3: Implement `src/episodes/plan.ts`**

Use Zod for types and structural rules; do the file existence checks in `checkPlanFiles` with `existsSync(join(root, p))`. `formatPlanTable` prints one line per shot: id, beat (truncated to 12), `durationHint`, ref count, image options. `loadPlan` reads `episodes/<id>/plan.json`, parses, and asserts `plan.id === id`.

- [ ] **Step 4: Run the test and confirm it passes**

Run: `npx vitest run src/episodes/plan.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/episodes/plan.ts src/episodes/plan.test.ts
git commit -m "feat: episode plan schema and file checks"
```

---

### Task 3: Upload sheet skeleton and CLI

**Files:**
- Create: `src/upload/sheet.ts`, `src/cli/episode-upload.ts`
- Test: `src/upload/sheet.test.ts`
- Modify: `package.json`

**Interfaces:**
- Produces: `buildUploadSheet(plan: EpisodePlan): string` — German-aware skeleton with `## Title (pick one, <=100 chars)`, `## Description`, hashtags, `## Settings`, `## Cover`, and `## Checklist before upload`; includes the plan title and id, and leaves creative copy as `<!-- Claude: ... -->` comments.
- CLI: `npm run episode:upload -- <id> [--force]` writes `upload/<id>.md`.

- [ ] **Step 1: Write the failing test**

```ts
import { describe, expect, it } from 'vitest';
import { buildUploadSheet } from './sheet';
import type { EpisodePlan } from '../episodes/plan';

const plan = {
  id: '002', title: 'Broses und die Kreatinisierung der Muskeln', slug: 'broses',
} as EpisodePlan;

it('builds a complete upload skeleton', () => {
  const md = buildUploadSheet(plan);
  expect(md).toContain('# Broses und die Kreatinisierung der Muskeln — Upload Sheet');
  expect(md).toContain('## Title (pick one, <=100 chars)');
  expect(md).toContain('## Settings');
  expect(md).toContain('- [ ] Final render passes');
  expect(md).toContain('Predigt 002');
  expect(md).not.toContain('die-arche-des-bizeps');
});
```

- [ ] **Step 2: Run it and confirm it fails**

Run: `npx vitest run src/upload/sheet.test.ts`
Expected: FAIL.

- [ ] **Step 3: Implement `buildUploadSheet` and the CLI**

Reuse the structure of `upload/001.md`. The checklist must include QA, captions non-empty and checked, no text artifacts, character consistency, first-frame hook, AI disclosure, and licensing. The CLI loads the plan with `loadPlan`, writes `episodePaths(id, plan.slug).upload`, refuses if the file exists without `--force`, and prints the path.

- [ ] **Step 4: Add the package script**

```json
"episode:upload": "tsx src/cli/episode-upload.ts"
```

- [ ] **Step 5: Run the test and the CLI against a temp plan**

Run: `npx vitest run src/upload/sheet.test.ts`
Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add src/upload/sheet.ts src/upload/sheet.test.ts src/cli/episode-upload.ts package.json
git commit -m "feat: upload sheet builder and episode:upload"
```

---

### Task 4: Audio library, scaffold, and `episode:new`

**Files:**
- Create: `src/episodes/scaffold.ts`, `src/cli/episode-new.ts`
- Test: `src/episodes/scaffold.test.ts`
- Create assets: `audio/library/sfx/*.mp3`, `audio/library/sfx/SOURCES.md`, `audio/library/music/organ.mp3`, `audio/library/music/SOURCES.md`
- Modify: `package.json`

**Interfaces:**
- Produces:
  - `readStyleSuffix(lookPath: string): string` — last fenced block in `bible/look.md`, trimmed; throws if absent.
  - `scaffoldEpisode(opts: { id: string; title: string; root?: string; force?: boolean; music?: string }): { paths: EpisodePaths; created: string[] }`
  - Refuses when `episodes/<id>` or `scripts/<id>-*.md` exists, unless `force`; `force` creates only missing files and never overwrites or deletes an existing file.
  - Copies every `audio/library/sfx/*.mp3` plus `SOURCES.md`; copies one bed from `audio/library/music/` chosen by least-used basename across `audio/*/music/` (ties alphabetical), or `opts.music`.

- [ ] **Step 1: Write the failing test**

```ts
import { describe, expect, it } from 'vitest';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { scaffoldEpisode } from './scaffold';

function fixture() {
  const root = mkdtempSync(join(tmpdir(), 'scaffold-'));
  mkdirSync(join(root, 'bible'), { recursive: true });
  mkdirSync(join(root, 'audio/library/sfx'), { recursive: true });
  mkdirSync(join(root, 'audio/library/music'), { recursive: true });
  writeFileSync(join(root, 'bible/look.md'), '```\nvertical 9:16, no text\n```\n');
  writeFileSync(join(root, 'audio/library/sfx/slap.mp3'), 'x');
  writeFileSync(join(root, 'audio/library/sfx/SOURCES.md'), 'sources');
  writeFileSync(join(root, 'audio/library/music/organ.mp3'), 'y');
  return root;
}

describe('scaffoldEpisode', () => {
  it('creates the episode tree, templates, and library copies', () => {
    const root = fixture();
    try {
      const { paths, created } = scaffoldEpisode({ id: '002', title: 'Neue Predigt', root });
      expect(paths.slug).toBe('neue-predigt');
      for (const file of [paths.script, paths.spokenScript, paths.plan, paths.upload, 'audio/002/sfx/slap.mp3', 'audio/002/music/organ.mp3']) {
        expect(existsSync(join(root, file))).toBe(true);
      }
      expect(created.length).toBeGreaterThan(0);
      expect(readFileSync(join(root, paths.plan), 'utf8')).toContain('vertical 9:16, no text');
      expect(readFileSync(join(root, paths.script), 'utf8')).toContain('Neue Predigt');
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  it('refuses an existing episode and force never deletes', () => {
    const root = fixture();
    try {
      scaffoldEpisode({ id: '002', title: 'Neue Predigt', root });
      writeFileSync(join(root, 'audio/002/sfx/keep.mp3'), 'keep');
      expect(() => scaffoldEpisode({ id: '002', title: 'Neue Predigt', root })).toThrow(/exists/i);
      scaffoldEpisode({ id: '002', title: 'Neue Predigt', root, force: true });
      expect(existsSync(join(root, 'audio/002/sfx/keep.mp3'))).toBe(true);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  it('copies the least-used music bed', () => {
    const root = fixture();
    try {
      writeFileSync(join(root, 'audio/library/music/piano.mp3'), 'z');
      mkdirSync(join(root, 'audio/005/music'), { recursive: true });
      writeFileSync(join(root, 'audio/005/music/organ.mp3'), 'used');
      const { paths } = scaffoldEpisode({ id: '002', title: 'Neue Predigt', root });
      const plan = JSON.parse(readFileSync(join(root, paths.plan), 'utf8'));
      expect(plan.audio.music).toBe('audio/002/music/piano.mp3');
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});
```

- [ ] **Step 2: Run it and confirm it fails**

Run: `npx vitest run src/episodes/scaffold.test.ts`
Expected: FAIL.

- [ ] **Step 3: Create the audio library**

```bash
mkdir -p audio/library/sfx audio/library/music
cp audio/001/sfx/*.mp3 audio/library/sfx/
cp audio/001/sfx/SOURCES.md audio/library/sfx/SOURCES.md
cp audio/001/music/organ.mp3 audio/library/music/organ.mp3
```

Write `audio/library/music/SOURCES.md` with the Mendelssohn public-domain provenance from `audio/001/music/SOURCES.md`, generalized to “default bed”.

- [ ] **Step 4: Implement the scaffold**

Templates: `scripts/<id>-<slug>.md` with headings `# <title>`, `**Predigt <id>**`, `## Titel`, `## Script`, `### 0:00–0:03 — Hook` with `**Bild:**`, `**Text:**`, `**VO:**`, `**Ton:**`, `## Notizen`, and a final line naming `bible/look.md` plus the style suffix. `audio/<id>/vo/script.md` contains `# <title> — Sprechtext` and a comment saying one line per spoken sentence, no stage directions. `episodes/<id>/plan.json` shell has the spec fields, `shots: []`, `styleSuffix` from `readStyleSuffix`, `audio.vo = audio/<id>/vo/raw.mp3`, `audio.music = audio/<id>/music/<bed>`, `audio.sfxDir = audio/<id>/sfx`, `imageOptions: 2`, `targetDuration: 58`.

- [ ] **Step 5: Implement the CLI and package script**

CLI args: `<id> <title> [--force] [--music <file>]`. Validate id `/^\d{3}$/`. Add `"episode:new": "tsx src/cli/episode-new.ts"`.

- [ ] **Step 6: Run the test and confirm it passes**

Run: `npx vitest run src/episodes/scaffold.test.ts`
Expected: PASS.

- [ ] **Step 7: Commit**

```bash
git add src/episodes/scaffold.ts src/episodes/scaffold.test.ts src/cli/episode-new.ts package.json audio/library
git commit -m "feat: episode scaffold, audio library, and episode:new"
```

---

### Task 5: `episode:check` CLI

**Files:**
- Create: `src/cli/episode-check.ts`
- Test: `src/episodes/plan.test.ts` (extend with a table test)
- Modify: `package.json`

**Interfaces:**
- CLI: `npm run episode:check -- <id>` loads `episodes/<id>/plan.json`, prints `parsePlan` + `checkPlanFiles` failures, validates `episode.json` if present with `parseEpisode`, then prints `formatPlanTable(plan)`.

- [ ] **Step 1: Add the failing table test**

```ts
import { formatPlanTable } from './plan';
it('prints one table row per shot', () => {
  const table = formatPlanTable(plan());
  expect(table.split('\n')).toHaveLength(15); // header + 14 shots
  expect(table).toContain('01');
  expect(table).toContain('Hook');
});
```

- [ ] **Step 2: Run it and confirm it fails**

Run: `npx vitest run src/episodes/plan.test.ts`
Expected: FAIL — `formatPlanTable` is not exported.

- [ ] **Step 3: Implement `formatPlanTable` and the CLI**

Header: `shot  beat  hint  refs  options`. Every failure line is prefixed `- `. Exit 1 if there are any failures; print `plan ok: <id> (<n> shots)` otherwise.

- [ ] **Step 4: Add the package script**

```json
"episode:check": "tsx src/cli/episode-check.ts"
```

- [ ] **Step 5: Run the tests**

Run: `npx vitest run src/episodes/plan.test.ts`
Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add src/episodes/plan.test.ts src/cli/episode-check.ts package.json
git commit -m "feat: episode:check validates plans and manifests"
```

---

### Task 6: Image prompt sheet and expected paths

**Files:**
- Create: `src/images/prompts.ts`
- Test: `src/images/prompts.test.ts`

**Interfaces:**
- Produces:
  - `expectedImages(plan: EpisodePlan, paths: EpisodePaths, options?: number): { shotId: string; option: string; path: string }[]` — `shots/<id>/raw/<shot><a..>.png`.
  - `renderPromptSheet(plan: EpisodePlan, paths: EpisodePaths, options?: number): string` — header, one section per shot with beat, script line, refs, prompt, motion, and exact save paths.
  - `verifyImages(plan, paths, options?): { missing: string[]; present: number }` — accepts `.png`, `.jpg`, `.jpeg` for each expected base.

- [ ] **Step 1: Write the failing test**

```ts
import { describe, expect, it } from 'vitest';
import { episodePaths } from '../episodes/paths';
import { expectedImages, renderPromptSheet } from './prompts';
import type { EpisodePlan } from '../episodes/plan';

const suffix = 'vertical 9:16, no text';
const plan = {
  id: '002', title: 'Test', slug: 'test', imageOptions: 2, styleSuffix: suffix,
  shots: [{ id: '01', beat: 'Hook', scriptLine: 'Gott sprach', keywords: ['Gott'], prompt: `Szene. ${suffix}`, refs: [], motion: 'zoomIn' }],
} as EpisodePlan;

it('lists both options per shot with exact save paths', () => {
  const paths = episodePaths('002', 'test');
  expect(expectedImages(plan, paths).map((x) => x.path)).toEqual([
    'shots/002/raw/01a.png', 'shots/002/raw/01b.png',
  ]);
  const sheet = renderPromptSheet(plan, paths);
  expect(sheet).toContain('shots/002/raw/01a.png');
  expect(sheet).toContain('Gott sprach');
  expect(sheet).toContain('vertical 9:16, no text');
});
```

- [ ] **Step 2: Run it and confirm it fails**

Run: `npx vitest run src/images/prompts.test.ts`
Expected: FAIL.

- [ ] **Step 3: Implement the functions**

Letters from `a` to `d`. `verifyImages` stats each expected base with the three extensions.

- [ ] **Step 4: Run the test and confirm it passes**

Run: `npx vitest run src/images/prompts.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/images/prompts.ts src/images/prompts.test.ts
git commit -m "feat: image prompt sheet and expected option paths"
```

---

### Task 7: `episode:images` manual mode

**Files:**
- Create: `src/cli/episode-images.ts`
- Test: `src/images/prompts.test.ts` (extend with `verifyImages`)
- Modify: `package.json`

**Interfaces:**
- CLI: `npm run episode:images -- <id> [--manual] [--force] [--options N]`
  - Always writes `shots/<id>/prompts.md`.
  - `--manual` or `FACTORY_IMAGE_PROVIDER=manual` only writes prompts and prints the missing shot ids.
  - Without `--manual`, delegates to Task 8; if `agy` is unavailable, fail with a one-line instruction to rerun with `--manual`.

- [ ] **Step 1: Add the failing verification test**

```ts
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { verifyImages } from './prompts';

it('accepts jpg variants and reports missing shots', () => {
  const root = mkdtempSync(join(tmpdir(), 'imgs-'));
  try {
    mkdirSync(join(root, 'shots/002/raw'), { recursive: true });
    writeFileSync(join(root, 'shots/002/raw/01a.jpg'), 'x');
    const paths = episodePaths('002', 'test', root);
    expect(verifyImages(plan, paths, 2)).toEqual({ present: 1, missing: ['01b'] });
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
```

- [ ] **Step 2: Run it and confirm it fails**

Run: `npx vitest run src/images/prompts.test.ts`
Expected: FAIL — `verifyImages` is not exported.

- [ ] **Step 3: Implement `verifyImages`, the CLI, and the package script**

Print `shots/002/prompts.md written` and either `missing: 01b 02a` or `all 28 options present`. Exit 0 in manual mode even when options are missing; the build stage is the hard gate.

- [ ] **Step 4: Add the package script**

```json
"episode:images": "tsx src/cli/episode-images.ts"
```

- [ ] **Step 5: Run the tests**

Run: `npx vitest run src/images/prompts.test.ts`
Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add src/images/prompts.test.ts src/cli/episode-images.ts package.json
git commit -m "feat: episode:images manual provider and verification"
```

---

### Task 8: Antigravity image adapter (optional)

**Files:**
- Create: `src/images/agy.ts`
- Test: `src/images/agy.test.ts`

**Interfaces:**
- Produces:
  - `resolveImageProvider(argv: string[], env: NodeJS.ProcessEnv): 'manual' | 'agy'`
  - `buildAgyPrompt(shot: PlanShot, refs: string[], outputPath: string): string` — appends the absolute save path, 9:16 instruction, refs, and “no text”.
  - `generateWithAgy(opts: { label: string; prompt: string; refs: string[]; outputPath: string; brainRoot: string; timeoutMs?: number; run: (args: string[], timeoutMs: number) => Promise<{ stdout: string; stderr: string }>; now: () => number }): Promise<void>` — runs `agy -p <prompt>`; if `outputPath` is missing, copies the newest image under `brainRoot` modified since `now()`; otherwise throws including `label` and the output tail.
  - `findNewestImage(root: string, sinceMs: number): string | undefined`

- [ ] **Step 1: Write the failing test**

```ts
import { describe, expect, it } from 'vitest';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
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
      label: '01a', prompt: 'x', refs: [], outputPath: out, brainRoot: join(root, 'brain'),
      run: async () => { writeFileSync(newest, 'img'); return { stdout: '', stderr: '' }; },
      now: () => Date.now() - 10_000,
    });
    expect(findNewestImage(join(root, 'brain'), 0)).toBe(newest);
    expect(findNewestImage(join(root, 'brain'), Date.now() + 60_000)).toBeUndefined();
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

it('fails with the shot id and output tail', async () => {
  await expect(generateWithAgy({
    label: '01a', prompt: 'x', refs: [], outputPath: 'C:/nope/01a.png', brainRoot: 'C:/nope/brain',
    run: async () => ({ stdout: '', stderr: 'boom' }), now: () => 0,
  })).rejects.toThrow(/01a|boom/);
});
```

- [ ] **Step 2: Run it and confirm it fails**

Run: `npx vitest run src/images/agy.test.ts`
Expected: FAIL.

- [ ] **Step 3: Implement the adapter**

Default invocation constant: `const AGY_ARGS = ['-p'];`. This is the value the spike may change. Brain root default: `join(homedir(), '.gemini', 'antigravity', 'brain')`, overridable with `FACTORY_AGY_BRAIN`. Recursive image search with extensions `.png .jpg .jpeg .webp`.

- [ ] **Step 4: Wire `episode:images` auto mode**

For each `expectedImages` entry, call `generateWithAgy`; skip existing files unless `--force`; on the first failure, print `shot <id> option <letter>: <message>` and exit 1.

- [ ] **Step 5: Run the tests**

Run: `npx vitest run src/images/agy.test.ts`
Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add src/images/agy.ts src/images/agy.test.ts src/cli/episode-images.ts
git commit -m "feat: optional Antigravity image adapter"
```

- [ ] **HUMAN GATE (spike):** sign in to `agy`, run one prompt with one reference, and confirm the non-interactive invocation, output location, aspect ratio, reference use, and quota. Record the exact command in `docs/superpowers/specs/2026-12-10-pumper-papst-factory-design.md` under “Open decisions”. If it differs, change only `AGY_ARGS` and the prompt tail. If it cannot be verified, keep manual mode; this task's code stays tested by fakes and unused.

---

### Task 9: Script-aware caption alignment

**Files:**
- Create: `src/captions/align.ts`
- Test: `src/captions/align.test.ts`
- Modify: `src/captions/words.ts`, `src/captions/words.test.ts`

**Interfaces:**
- Produces:
  - `normalizeWord(text: string): string` — lowercase, keep `[a-z0-9äöüß]`.
  - `splitScript(text: string): { text: string; key: string }[]` — whitespace split; display text keeps punctuation, strips surrounding `„“"'`.
  - `alignWords(script: { text: string; key: string }[], heard: Word[], durationMs: number): Word[]` — exact LCS matches use heard timing; equal-length unmatched runs pair by position (script text wins); unequal runs interpolate all script words across the heard run's span; extras in heard are dropped; no matches spread all script words across `0..durationMs`. Output is in script order and monotonic.

- [ ] **Step 1: Write the failing test**

```ts
import { describe, expect, it } from 'vitest';
import { alignWords, splitScript } from './align';
import type { Word } from './group';

const w = (text: string, startMs: number, endMs: number): Word => ({ text, startMs, endMs });

it('keeps script text and heard timing', () => {
  const out = alignWords(splitScript('Gott sprach zu Noah'), [
    w('Gott', 0, 300), w('sprach', 300, 800), w('zu', 800, 950), w('Noah', 950, 1400),
  ], 1400);
  expect(out.map((x) => x.text)).toEqual(['Gott', 'sprach', 'zu', 'Noah']);
  expect(out[3]).toMatchObject({ startMs: 950, endMs: 1400 });
});

it('lets the script win a one-word mishearing', () => {
  const out = alignWords(splitScript('Salat schrumpft den Bizeps'), [
    w('Salat', 0, 400), w('schrumpft', 400, 900), w('den', 900, 1100), w('Bezeps', 1100, 1600),
  ], 1600);
  expect(out.map((x) => x.text)).toEqual(['Salat', 'schrumpft', 'den', 'Bizeps']);
  expect(out[3]).toMatchObject({ startMs: 1100, endMs: 1600 });
});

it('drops extra heard words and interpolates missing ones', () => {
  const extra = alignWords(splitScript('Gott sprach zu Noah'), [
    w('Gott', 0, 300), w('äh', 300, 400), w('sprach', 400, 800), w('zu', 800, 950), w('Noah', 950, 1400),
  ], 1400);
  expect(extra.map((x) => x.text)).not.toContain('äh');
  expect(extra).toHaveLength(4);

  const missing = alignWords(splitScript('Gott sprach zu Noah'), [
    w('Gott', 0, 300), w('sprach', 300, 800), w('Noah', 950, 1400),
  ], 1400);
  expect(missing).toHaveLength(4);
  for (let i = 1; i < missing.length; i++) {
    expect(missing[i].startMs).toBeGreaterThanOrEqual(missing[i - 1].startMs);
    expect(missing[i].endMs).toBeGreaterThanOrEqual(missing[i].startMs);
  }
});

it('spreads everything when nothing matches', () => {
  const out = alignWords(splitScript('eins zwei drei'), [w('völlig', 0, 100)], 3000);
  expect(out.map((x) => x.text)).toEqual(['eins', 'zwei', 'drei']);
  expect(out[0].startMs).toBe(0);
  expect(out[2].endMs).toBe(3000);
});
```

- [ ] **Step 2: Run it and confirm it fails**

Run: `npx vitest run src/captions/align.test.ts`
Expected: FAIL.

- [ ] **Step 3: Implement the LCS alignment**

Build the match table over `key`s. For unmatched gaps, use the rules in the interface. Guard every interpolation with at least 1 ms per word; if an anchor span is zero, use 1 ms steps and never move backwards.

- [ ] **Step 4: Remove the hardcoded corrections**

Delete `CORRECTIONS` and its loop from `src/captions/words.ts`. Replace the “corrects known German mishearings” test with:

```ts
it('leaves misheard words unchanged for script alignment to fix', () => {
  const words = tokensToWords([tok(' legday', 0, 100), tok(' skipt,', 200, 300), tok(' pumpt', 400, 500)]);
  expect(words.map((word) => word.text)).toEqual(['legday', 'skipt,', 'pumpt']);
});
```

- [ ] **Step 5: Run both test files**

Run: `npx vitest run src/captions/align.test.ts src/captions/words.test.ts`
Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add src/captions/align.ts src/captions/align.test.ts src/captions/words.ts src/captions/words.test.ts
git commit -m "feat: script-aware caption alignment"
```

---

### Task 10: Voice normalization and duration guard

**Files:**
- Create: `src/audio/voice.ts`, `src/cli/episode-voice.ts`
- Test: `src/audio/voice.test.ts`
- Modify: `package.json`

**Interfaces:**
- Produces:
  - `buildVoiceFilter(maxPauseSec?: number): string` — leading-silence trim plus `silenceremove=stop_periods=-1:stop_duration=<maxPauseSec>:stop_threshold=-40dB:stop_silence=<maxPauseSec>`, optional `atempo=<factor>`.
  - `interface VoiceDeps { run(args: string[]): Promise<{ stdout: string; stderr: string }>; probe(file: string): Promise<number> }`
  - `normalizeVoice(opts: { input: string; output: string; targetDurationSec: number; maxPauseSec?: number; atempo?: number; force?: boolean }, deps?: VoiceDeps): Promise<{ before: number; after: number }>` — encodes MP3 48 kHz stereo; throws when `after > targetDurationSec + 0.05` with the measured value and `--atempo <after/target>` suggestion; refuses an existing output without `force`.
  - CLI: `npm run episode:voice -- <id> [--force] [--max-pause 0.2] [--atempo X]`; loads `plan.json`, uses `plan.audio.vo` as input and `episodePaths(id, plan.slug).vo` as output, prints before/after and the first/last non-empty line of `audio/<id>/vo/script.md`.

- [ ] **Step 1: Write the failing test**

```ts
import { describe, expect, it } from 'vitest';
import { buildVoiceFilter, normalizeVoice } from './voice';

it('trims leading silence and tightens every pause', () => {
  const filter = buildVoiceFilter(0.2);
  expect(filter).toContain('start_periods=1');
  expect(filter).toContain('stop_duration=0.2');
  expect(filter).toContain('stop_silence=0.2');
});

it('fails a VO that is still too long and suggests atempo', async () => {
  const probes = [70, 70];
  await expect(normalizeVoice(
    { input: 'raw.mp3', output: 'vo.mp3', targetDurationSec: 58, force: true },
    { run: async () => ({ stdout: '', stderr: '' }), probe: async () => probes.shift()! },
  )).rejects.toThrow(/70\.00.*--atempo 1\.21/);
});

it('returns before and after durations', async () => {
  const probes = [62, 57.4];
  const result = await normalizeVoice(
    { input: 'raw.mp3', output: 'vo.mp3', targetDurationSec: 58, force: true },
    { run: async () => ({ stdout: '', stderr: '' }), probe: async () => probes.shift()! },
  );
  expect(result).toEqual({ before: 62, after: 57.4 });
});
```

- [ ] **Step 2: Run it and confirm it fails**

Run: `npx vitest run src/audio/voice.test.ts`
Expected: FAIL.

- [ ] **Step 3: Implement the module and CLI**

Default deps use `execFile('ffmpeg', ...)` and `ffprobe`. Command: `-hide_banner -loglevel error -y -i <input> -af <filter> -ar 48000 -ac 2 -c:a libmp3lame -b:a 192k <output>`. Add `"episode:voice": "tsx src/cli/episode-voice.ts"`.

- [ ] **Step 4: Run the test and confirm it passes**

Run: `npx vitest run src/audio/voice.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/audio/voice.ts src/audio/voice.test.ts src/cli/episode-voice.ts package.json
git commit -m "feat: voice normalization and duration guard"
```

---

### Task 11: `episode:captions` with script alignment

**Files:**
- Create: `src/captions/transcribe.ts`, `src/cli/episode-captions.ts`
- Test: `src/captions/transcribe.test.ts`
- Modify: `src/cli/transcribe.ts`, `package.json`

**Interfaces:**
- Produces:
  - `resolveScriptPath(id: string, explicit?: string, root?: string): string | undefined` — explicit, else valid `plan.script`, else `audio/<id>/vo/script.md`, else `undefined`.
  - `interface TranscribeDeps { prepare(): Promise<void>; toWav(input: string, output: string): Promise<string>; transcribe(wavPath: string): Promise<RawToken[]> }`
  - `transcribeEpisode(opts: { episodeId: string; voPath: string; scriptPath?: string; outPath: string; force?: boolean; deps?: TranscribeDeps }): Promise<{ words: number; pages: number; captions: CaptionPage[] }>` — with a script: read, align, group with `{ maxGapMs: 150 }`; without one: group the raw Whisper words (the spec's fallback). Writes JSON.
- CLI: `npm run episode:captions -- <id> [--script <path>] [--force]`; `npm run transcribe -- <id>` remains as a thin wrapper.

- [ ] **Step 1: Write the failing test**

```ts
import { describe, expect, it } from 'vitest';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { transcribeEpisode } from './transcribe';

it('uses the script text and Whisper timing', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'captions-'));
  try {
    const script = join(dir, 'script.md');
    writeFileSync(script, 'Der Bizeps wächst');
    const out = join(dir, 'captions.json');
    const result = await transcribeEpisode({
      episodeId: '002', voPath: 'vo.mp3', scriptPath: script, outPath: out, force: true,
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
    expect(result.captions[0].tokens[1]).toMatchObject({ text: 'Bizeps', startMs: 200, endMs: 500 });
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

it('falls back to raw Whisper text when no script is supplied', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'captions-raw-'));
  try {
    const out = join(dir, 'captions.json');
    const result = await transcribeEpisode({
      episodeId: '002', voPath: 'vo.mp3', outPath: out, force: true,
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
```

- [ ] **Step 2: Run it and confirm it fails**

Run: `npx vitest run src/captions/transcribe.test.ts`
Expected: FAIL.

- [ ] **Step 3: Implement the module and CLIs**

Move the Whisper install/model/transcribe code from `src/cli/transcribe.ts` into the default deps. Keep the absolute-path rule (`resolve`) and `.whisper/vo-<id>.wav`. The CLI refuses an existing captions file without `--force`. Add `"episode:captions": "tsx src/cli/episode-captions.ts"`.

- [ ] **Step 4: Run the tests**

Run: `npx vitest run src/captions/transcribe.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/captions/transcribe.ts src/captions/transcribe.test.ts src/cli/episode-captions.ts src/cli/transcribe.ts package.json
git commit -m "feat: episode:captions with script alignment"
```

---

### Task 12: Timeline from plan and captions

**Files:**
- Create: `src/episodes/timeline.ts`, `src/cli/episode-timeline.ts`
- Test: `src/episodes/timeline.test.ts`
- Modify: `package.json`

**Interfaces:**
- Produces:
  - `buildTimeline(plan: EpisodePlan, captions: CaptionPage[]): Shot[]` — starts at 0; boundary `i` is the first normalized keyword/`scriptLine` match in the flattened caption tokens at or after boundary `i-1`; unmatched shots interpolate by `durationHint` between anchors; duplicate keywords match the next occurrence; every shot gets ≥ 0.4 s; last end is `plan.targetDuration`.
  - `buildManifest(plan, captions, paths): Episode` — `vo: public/<paths.vo>`, `music: { file: public/<plan.audio.music>, gainDb: -18 }`, `captionsFile: episodes/<id>/captions.json`, `image: public/shots/<id>/picked/<shot>.png`, motion, SFX resolved to `public/audio/<id>/sfx/<cue>.mp3` with `at` from `+n` (shot start + n) or absolute seconds and `gainDb` default `-8`.
  - Throws when the last caption token ends after `targetDuration + 0.05` with the measured end and target.
- CLI: `npm run episode:timeline -- <id> [--force]` writes `episodes/<id>/episode.json` and prints the table.

- [ ] **Step 1: Write the failing test**

```ts
import { describe, expect, it } from 'vitest';
import { parseEpisode } from './schema';
import { episodePaths } from './paths';
import { buildManifest, buildTimeline } from './timeline';
import type { EpisodePlan } from './plan';
import type { CaptionPage } from '../captions/group';

const suffix = 'vertical 9:16, no text';
const mkPlan = (hints: number[]): EpisodePlan => ({
  id: '002', title: 'Test', slug: 'test', sourceScript: 's', script: 'v',
  targetDuration: 12, imageOptions: 2, styleSuffix: suffix, refs: {},
  shots: hints.map((durationHint, i) => ({
    id: String(i + 1).padStart(2, '0'), beat: 'Beat', scriptLine: `zeile${i + 1}`,
    keywords: [`wort${i + 1}`], prompt: `p. ${suffix}`, refs: [], motion: 'zoomIn', durationHint,
  })),
  audio: { vo: 'audio/002/vo/raw.mp3', music: 'audio/002/music/organ.mp3', sfxDir: 'audio/002/sfx' },
});

const page = (tokens: [string, number, number][]): CaptionPage => ({
  text: tokens.map((t) => t[0]).join(' '),
  startMs: tokens[0][1], endMs: tokens.at(-1)![2],
  tokens: tokens.map(([text, startMs, endMs]) => ({ text, startMs, endMs })),
});

it('matches keywords and searches after the previous shot', () => {
  const plan = mkPlan(Array(5).fill(2.4));
  const caps = [page([['wort1', 0, 500], ['wort2', 2000, 2400], ['wort2', 5000, 5400], ['wort3', 7000, 7400]])];
  const shots = buildTimeline(plan, caps);
  expect(shots[1].start).toBe(2);
  expect(shots[2].start).toBe(5);
  expect(shots[3].start).toBe(7);
  for (let i = 1; i < shots.length; i++) expect(shots[i].start).toBe(shots[i - 1].end);
});

it('interpolates unmatched shots by durationHint', () => {
  const plan = mkPlan([1, 1, 2, 2, 2]);
  const caps = [page([['wort1', 0, 500], ['wort3', 6000, 6400]])];
  const shots = buildTimeline(plan, caps);
  expect(shots[1].start).toBe(3); // 1/(1+1) of the 6 s gap
  expect(shots[2].start).toBe(6);
});

it('fails when the VO overruns the target', () => {
  const plan = mkPlan(Array(5).fill(2));
  const caps = [page([['wort1', 0, 500], ['wort5', 13000, 13600]])];
  expect(() => buildTimeline(plan, caps)).toThrow(/13\.60.*12/);
});

it('builds a manifest that passes the episode schema', () => {
  const plan = mkPlan(Array(5).fill(2.4));
  const caps = [page([['wort1', 0, 500], ['wort2', 2400, 2800], ['wort3', 4800, 5200], ['wort4', 7200, 7600], ['wort5', 9600, 10000]])];
  const manifest = buildManifest(plan, caps, episodePaths('002', 'test'));
  expect(() => parseEpisode(manifest)).not.toThrow();
  expect(manifest.shots[0].image).toBe('public/shots/002/picked/01.png');
  expect(manifest.vo).toBe('public/audio/002/vo/vo.mp3');
});
```

- [ ] **Step 2: Run it and confirm it fails**

Run: `npx vitest run src/episodes/timeline.test.ts`
Expected: FAIL.

- [ ] **Step 3: Implement the timeline**

Flatten `captions.flatMap((p) => p.tokens)`. `matchPhrase` tries each keyword, then the full `scriptLine`, then its first 5 and first 3 normalized words. Anchors are `{index, time}` with index 0 at 0; keep only anchors strictly after the previous anchor time. Interpolate each anchor-free run by `durationHint` (missing hint = 1). Round to 3 decimals. Enforce `targetDuration` 55–60 already in the schema, but this test uses 12 to stay small, so `buildTimeline` itself must only enforce `lastCaptionEnd <= targetDuration`; the 55–60 rule stays in `parsePlan`.

- [ ] **Step 4: Implement the CLI and package script**

CLI loads plan, validates, reads captions, refuses existing manifest without `--force`, writes JSON with 2-space indent, prints `shot start end motion sfx`. Add `"episode:timeline": "tsx src/cli/episode-timeline.ts"`.

- [ ] **Step 5: Run the tests**

Run: `npx vitest run src/episodes/timeline.test.ts`
Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add src/episodes/timeline.ts src/episodes/timeline.test.ts src/cli/episode-timeline.ts package.json
git commit -m "feat: episode timeline from keywords and captions"
```

---

### Task 13: Shared QA runner and `episode:build`

**Files:**
- Create: `src/qa/run.ts`, `src/episodes/build.ts`, `src/cli/episode-build.ts`
- Test: `src/episodes/build.test.ts`
- Modify: `src/cli/qa.ts`, `package.json`

**Interfaces:**
- Produces:
  - `qaFile(file: string, expectedDurationSec?: number): Promise<{ ok: boolean; failures: string[] }>` — ffprobe + loudnorm measurement, reusing `checkProbe`.
  - `remotionRenderArgs(manifestPath: string, outPath: string): string[]` — `[REMOTION_CLI, 'render', 'src/render/index.ts', 'Episode', outPath, '--props=<manifestPath>']` for `node`.
  - CLI: `npm run episode:build -- <id> [--force]` runs prepare → render → mix → QA; stops at the first failing stage and prints `[stage] failed` plus the last 20 lines of the error.

- [ ] **Step 1: Write the failing test**

```ts
import { describe, expect, it } from 'vitest';
import { remotionRenderArgs } from './build';

it('passes the manifest explicitly to Remotion', () => {
  expect(remotionRenderArgs('episodes/002/episode.json', 'out/002-visual.mp4')).toEqual([
    'node_modules/@remotion/cli/remotion-cli.js',
    'render', 'src/render/index.ts', 'Episode', 'out/002-visual.mp4',
    '--props=episodes/002/episode.json',
  ]);
});
```

- [ ] **Step 2: Run it and confirm it fails**

Run: `npx vitest run src/episodes/build.test.ts`
Expected: FAIL.

- [ ] **Step 3: Implement `qaFile`, `remotionRenderArgs`, and the CLI**

Move the probe/loudnorm code from `src/cli/qa.ts` into `src/qa/run.ts`; make `qa.ts` a thin wrapper. Build flow: `loadPlan` → `parseEpisode(JSON.parse(readFileSync(paths.manifest)))` → fail with “run npm run episode:timeline -- <id>” if the manifest is missing → `assertProductionCaptions` → `prepareAssets` → `execFile(process.execPath, remotionRenderArgs(paths.manifest, paths.outVisual), { maxBuffer: 64 * 1024 * 1024 })` → `mixAudio` with `paths.final` and the manifest duration → `qaFile` → print `built <final>`. Add `"episode:build": "tsx src/cli/episode-build.ts"`.

- [ ] **Step 4: Run the tests**

Run: `npx vitest run src/episodes/build.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/qa/run.ts src/episodes/build.ts src/episodes/build.test.ts src/cli/episode-build.ts src/cli/qa.ts package.json
git commit -m "feat: one-command episode build with QA"
```

---

### Task 14: The `/pumper-papst-factory` skill

**Files:**
- Create: `.claude/skills/pumper-papst-factory/SKILL.md`

**Interfaces:**
- Skill name: `pumper-papst-factory`. Description: “Use when producing a Pumper Papst episode from script to a QA-passing MP4.”

- [ ] **Step 1: Write the skill**

Frontmatter:

```markdown
---
name: pumper-papst-factory
description: Use when producing a Pumper Papst YouTube Short from script to a QA-passing MP4. Runs scaffold, plan, images, voice, captions, timeline, build, and upload with mandatory human gates.
---
```

Body sections:
- **Before starting:** read `bible/look.md`, the episode script, and `docs/superpowers/specs/2026-12-10-pumper-papst-factory-design.md`. Run from the repo root.
- **Stage 0 — Scaffold:** `npm run episode:new -- <id> "<Titel>"`; show the created paths.
- **Stage 1 — Script/look (G1):** fill `scripts/<id>-<slug>.md` and `audio/<id>/vo/script.md`; spoken script is one line per read line, no stage directions; stop and ask for `script ok`.
- **Stage 2 — Plan:** write `episodes/<id>/plan.json` with 14–18 shots from the script and look bible; every prompt ends with `styleSuffix`; run `npm run episode:check -- <id>` until clean.
- **Stage 3 — Images (G2):** `npm run episode:images -- <id> --manual` (default while `agy` is unverified); open `shots/<id>/prompts.md`; after the human saves files, rerun to verify; `npm run contact -- <id>`; inspect the contact sheet and write `episodes/<id>/shortlist.json` as `{ shot, pick, reason }[]`; show the shortlist; after picks run `npm run pick -- <id> 01b 02a ...`.
- **Stage 4 — Voice (G3):** human saves the ElevenLabs download to `audio/<id>/vo/raw.mp3`; run `npm run episode:voice -- <id>`; show duration and the spoken script's first/last line; stop for approval.
- **Stage 5 — Captions:** `npm run episode:captions -- <id>`.
- **Stage 6 — Timeline:** `npm run episode:timeline -- <id>`; show the table; the human may edit `episode.json`.
- **Stage 7 — Build:** `npm run episode:build -- <id>`.
- **Stage 8 — Cut (G4):** show the MP4 and QA result; stop for approval or a change list.
- **Stage 9 — Upload (G5):** `npm run episode:upload -- <id>`; fill title options, description, hashtags, cover timestamps; the human uploads manually.
- **Rules:** never skip a gate, never spend image quota before G1, never claim success without the command output, and on failure show the failing stage and error tail. Use `--force` only to regenerate an artifact the human asked to regenerate; `episode:new --force` never deletes.

- [ ] **Step 2: Verify the skill file is discoverable**

Run: `node -e "console.log(require('fs').existsSync('.claude/skills/pumper-papst-factory/SKILL.md'))"`
Expected: `true`.

- [ ] **Step 3: Commit**

```bash
git add .claude/skills/pumper-papst-factory/SKILL.md
git commit -m "feat: pumper-papst-factory orchestration skill"
```

---

### Task 15: End-to-end verification

**Files:** none.

- [ ] **Step 1: Run the full unit suite**

Run: `npm test`
Expected: every test file passes, including the existing episode-001 validation.

- [ ] **Step 2: Type-check**

Run: `npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 3: Run the existing dry run**

Run: `npm run dry-run`
Expected: `dry-run: QA ok -> renders/dry-run/dry-run.mp4`.

- [ ] **Step 4: Re-render episode 001 through the parameterized path**

Run: `npm run render`
Then: `npm run mix -- 001`
Then: `npm run qa -- 001`
Expected: `mixed renders/001/die-arche-des-bizeps_v1.mp4` and `QA ok: renders/001/die-arche-des-bizeps_v1.mp4`. The render takes a few minutes; do not skip the QA line.

- [ ] **Step 5: Exercise the scaffold CLI with a scratch id**

Run:

```bash
npx tsx src/cli/episode-new.ts 999 "Scratch Test"
npx tsx src/cli/episode-check.ts 999
```

Expected: the scaffold creates `scripts/999-scratch-test.md`, `audio/999/...`, `episodes/999/plan.json`, `shots/999/...`; `episode:check` fails with “expected at least 14 shots” (the shell is intentionally incomplete). Delete the `999` folders and `scripts/999-scratch-test.md` afterward; they are scratch only.

- [ ] **Step 6: Report the evidence**

Post the exact output lines from `npm test`, `npx tsc --noEmit`, `npm run dry-run`, and `npm run qa -- 001`. Do not claim the factory works without those four results.

- [ ] **Step 7: Commit any formatting fixes and report**

```bash
git status --short
git add -A
git commit -m "chore: verify factory end to end"
```

If `git status` is clean, skip the commit and report the verification output.

## Self-Review

- **Spec coverage:** paths/scaffold/plan/images/voice/captions/timeline/build/upload each have a task; the skill covers gates; the Antigravity spike is explicit and optional; episode 001 compatibility is verified in Task 15. The synthetic full-episode acceptance from the spec is deliberately deferred to the first real episode (Broses): the existing `dry-run` already exercises prepare → render → mix → QA, and Tasks 9–13 test the new pieces in isolation.
- **Type consistency:** `EpisodePaths`, `EpisodePlan`, `PlanShot`, `TranscribeDeps`, and `VoiceDeps` are defined once and reused by the CLIs; `episodePaths` is the only path constructor.
- **Review Focus tests:** Task 1 (cross-episode paths), Task 4 (scaffold safety), Task 12 (monotonic timeline), Task 9 (caption truthfulness), Task 10 (VO length) each contain the named failing test.

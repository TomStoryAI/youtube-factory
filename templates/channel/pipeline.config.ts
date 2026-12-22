import { definePipelineConfig, type PipelineConfig } from '@youtube-factory/pipeline/config';
import type { EpisodePlan } from '@youtube-factory/pipeline/episodes/plan';

/** Brand and format configuration for __NAME__ (`__SLUG__`). */
const config: PipelineConfig = definePipelineConfig({
  slug: '__SLUG__',
  format: {
    maxEpisodeSec: 55,
    targetDuration: { min: 5, max: 55 },
    planShots: { min: 1, max: 26 },
    allowedMotions: ['zoomIn', 'zoomOut', 'panLeft', 'panRight', 'panUp', 'panDown', 'static'],
    loopBackSeconds: 0.8,
    scenes: false,
    promptBased: true,
    defaultTargetDuration: 30,
    defaultImageOptions: 1,
    defaultMusicGainDb: -18,
    whisperLanguage: '__LANGUAGE__',
    stripDotsInSlug: false,
    loopSeamQa: false,
    syncPromptsFromSheet: true,
    promptsMode: 'sheet',
    styleSuffixFromLook: true,
    renderEntry: 'src/render/index.ts',
    compositionId: 'Episode',
  },
  brand: {
    name: '__NAME_TS__',
    language: '__LANGUAGE__',
    episodeLabel: 'Episode',
    scaffold: ({ id, title, styleSuffix }) => ({
      script: `# ${title}

**Episode ${id}** · 9:16 · ${styleSuffix}

## Script

### 0:00–0:03 — Hook

**Visual:**
**On screen:**
**Voice:**
**Sound:**

## Notes

- Look: \`content/bible/look.md\` — ${styleSuffix}
- Voice: \`content/voice.md\`
`,
      spokenScript: `# ${title} — Spoken Script

<!-- One line per spoken sentence. No stage directions, no speaker labels. -->
`,
    }),
    uploadSheet: (plan: EpisodePlan) => `# ${plan.title} — Upload Sheet

## Title

1. ${plan.title}

## Description

Write a short description for Episode ${plan.id}.

## Instagram Reel

**Caption:**
>

## TikTok

**Caption:**
>

## Settings

| Field | Value |
|---|---|
| Audience | Not made for kids |
| Altered / synthetic content disclosure | Yes |
| Visibility | Private / unlisted until checked |
`,
  },
});

export default config;

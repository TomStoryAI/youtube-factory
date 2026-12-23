import { definePipelineConfig, type PipelineConfig } from '@youtube-factory/pipeline/config';
import type { EpisodePlan } from '@youtube-factory/pipeline/episodes/plan';

/** Brand and format configuration for Clanker Studio (`renderbots`). */
const config: PipelineConfig = definePipelineConfig({
  slug: 'renderbots',
  format: {
    maxEpisodeSec: 45,
    targetDuration: { min: 4, max: 45 },
    planShots: { min: 1, max: 26 },
    allowedMotions: ['zoomIn', 'zoomOut', 'panLeft', 'panRight', 'panUp', 'panDown', 'static'],
    // The renderer closes the loop itself: the last shot runs into the first.
    loopBackSeconds: 0,
    scenes: true,
    promptBased: false,
    defaultTargetDuration: 30,
    defaultImageOptions: 1,
    defaultMusicGainDb: -18,
    whisperLanguage: 'en',
    stripDotsInSlug: false,
    loopSeamQa: false,
    syncPromptsFromSheet: false,
    promptsMode: 'shot-sheet',
    styleSuffixFromLook: false,
    renderEntry: 'src/render/index.ts',
    compositionId: 'Episode',
  },
  brand: {
    name: 'Clanker Studio',
    language: 'en',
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

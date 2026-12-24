import { definePipelineConfig, type PipelineConfig } from '@youtube-factory/pipeline/config';
import type { EpisodePlan } from '@youtube-factory/pipeline/episodes/plan';

/** Brand and format configuration for Stupid What If. */
const config: PipelineConfig = definePipelineConfig({
  slug: 'stupidwhatif',
  format: {
    maxEpisodeSec: 50,
    targetDuration: { min: 25, max: 50 },
    planShots: { min: 8, max: 16 },
    allowedMotions: ['static', 'zoomIn'],
    loopBackSeconds: 0.8,
    scenes: true,
    promptBased: false,
    defaultTargetDuration: 40,
    defaultImageOptions: 1,
    defaultMusicGainDb: -20,
    whisperLanguage: 'en',
    stripDotsInSlug: true,
    loopSeamQa: true,
    syncPromptsFromSheet: false,
    promptsMode: 'shot-sheet',
    styleSuffixFromLook: false,
    renderEntry: 'src/render/index.ts',
    compositionId: 'Episode',
  },
  brand: {
    name: 'Stupid What If',
    language: 'en',
    episodeLabel: 'Question',
    scaffold: ({ id, title }) => ({
      script: `# ${title}

**Question ${id}** · drawn in Remotion · follow \`.claude/skills/stupid-what-if-episode/SKILL.md\`

| # | Voice | Joke in the picture |
|---|---|---|
| 01 | What if ...? | |
`,
      spokenScript: `# ${title}: spoken script

<!-- One line per shot, exactly the scriptLine texts of work/plan.json. -->
`,
    }),
    uploadSheet: (plan: EpisodePlan) => `# ${plan.title}: upload sheet

## Title

${plan.title}

## Description

<!-- Two deadpan sentences. No spoiler of the last joke. -->

Everything here is drawn and made up. Do not copy Dave. Voice and drawings are AI-generated.

#shorts #whatif #cartoon

## Instagram Reel

**Caption:**
>

## TikTok

**Caption:**
>

## Settings

| Field | Value |
|---|---|
| Category | Comedy |
| Language | English |
| Audience | Not made for kids |
| Altered / synthetic content disclosure | Yes |
| Visibility | Private until checked |
`,
  },
});

export default config;

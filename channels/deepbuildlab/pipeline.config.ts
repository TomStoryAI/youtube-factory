import { definePipelineConfig, type PipelineConfig } from '@youtube-factory/pipeline/config';
import type { EpisodePlan } from '@youtube-factory/pipeline/episodes/plan';

/** Brand and format configuration for the Deep Build Lab channel pipeline. */
const config: PipelineConfig = definePipelineConfig({
  slug: 'deepbuildlab',
  format: {
    maxEpisodeSec: 40,
    targetDuration: { min: 25, max: 40 },
    planShots: { min: 8, max: 18 },
    allowedMotions: ['zoomIn', 'zoomOut', 'panLeft', 'panRight', 'panUp', 'panDown', 'static'],
    loopBackSeconds: 0.8,
    scenes: true,
    promptBased: false,
    defaultTargetDuration: 30,
    defaultImageOptions: 1,
    defaultMusicGainDb: -18,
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
    name: 'Deep Build Lab',
    language: 'en',
    episodeLabel: 'Episode',
    scaffold: ({ id, title }) => ({
      script: `# ${title}

**Episode ${id}** · 9:16 · 25–40 s · English · Deep Build Lab · burned-in captions

## Title

1. ${title}

## Script

### 0:00–0:03 — Hook (<= 8 words, on-screen text = spoken line)

**Visual:**
**On screen:**
**VO:**
**Sound:**

## Notes

- Look: \`content/bible/look.md\` — Deep Dive; scene kind \`story\` with acts dial, game, race, bars, route, swarm, command
- Hybrid rule: >= 50% real evidence (real runs, logs, code, redacted captures); no invented numbers
- Format: 25–40 s (target 30), 8–18 plan shots, 0.8 s loop-back, frame 0 caption-free
- Evidence lives in \`work/evidence/\`; numbers in the script must point at it
`,
      spokenScript: `# ${title} — Spoken Script

<!-- One line per spoken sentence. No stage directions, no speaker labels. This is what goes into ElevenLabs and what the captions align to. -->
`,
    }),
    uploadSheet: (plan: EpisodePlan) => `# ${plan.title} — Deep Build Lab Upload Sheet (v1)

## Title (pick one, <=100 chars)

1. ${plan.title} | Deep Build Lab #${plan.id}
2. <!-- Claude: result-first variant, <=100 chars -->
3. <!-- Claude: contrarian claim variant, <=100 chars -->

**Recommended:** <!-- Claude: pick one and say why -->

## Description

<!-- Claude: 3-4 sentences in English, sharp friendly developer voice, no hype. State the real run / measurement behind the numbers, include "Unofficial. Not affiliated with DeepSeek or Anthropic." and the AI-generated content disclosure, list sources, end with the loop line. -->

Unofficial. Not affiliated with DeepSeek or Anthropic.

Source / evidence: <!-- Claude: work/evidence/ file + method + date -->

#DeepBuildLab #AgenticCoding #Shorts

## Instagram Reel

**Caption:**
> <!-- Claude: 2-3 English sentences in the Deep Build Lab voice + max. 5 hashtags; same original MP4; AI label enabled -->

## TikTok

**Caption:**
> <!-- Claude: 2-3 English sentences in the Deep Build Lab voice + 3-5 keyword hashtags (no #fyp/#viral); same original MP4, max. 2200 chars; AI label enabled -->

## Settings

| Field | Value |
|---|---|
| Category | Science & Technology |
| Language | English |
| Audience | Not made for kids |
| Altered / synthetic content disclosure | Yes |
| Visibility | Schedule (pick a slot) |
| Cover | 2160×3840 9:16, set in the YouTube mobile app |
| Cover frame | <!-- Claude: timestamp that reads without sound --> |

## Checklist before upload

- [ ] Final render passes (1080×1920, 30 fps, <=40 s, -14 LUFS, true peak <= -1 dBTP)
- [ ] \`work/captions.json\` is non-empty and checked by eye against the audio
- [ ] Frame 0 is caption-free and identical to the last frame (true loop)
- [ ] Loop seam QA passed (frame SSIM >= 0.99, last 100 ms not silent)
- [ ] Captures redacted (no secrets, tokens, private paths/names, Chrome profiles); \`work/captures-notes.md\` filled
- [ ] Numbers match \`work/evidence/\`; no invented benchmarks or demo data
- [ ] No text artifacts inside images; all scene text comes from Remotion
- [ ] First frame reads as a hook without sound
- [ ] Description contains "Unofficial. Not affiliated with DeepSeek or Anthropic." and lists sources
- [ ] No DeepSeek, Claude or Anthropic logo; the only figure is our diver
- [ ] AI disclosure enabled on YouTube, Instagram and TikTok
- [ ] Instagram Reel caption filled in under \`## Instagram Reel\` (max. 5 hashtags)
- [ ] TikTok caption filled in under \`## TikTok\`
- [ ] Licensing checked for every asset (\`content/library/audio/SOURCES.md\`)
`,
  },
});

export default config;

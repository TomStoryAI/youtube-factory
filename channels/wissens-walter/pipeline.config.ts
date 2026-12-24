import { definePipelineConfig, type PipelineConfig } from '@youtube-factory/pipeline/config';
import type { EpisodePlan } from '@youtube-factory/pipeline/episodes/plan';

/** Brand and format configuration for the Wissens-Walter channel pipeline. */
const config: PipelineConfig = definePipelineConfig({
  slug: 'wissens-walter',
  format: {
    maxEpisodeSec: 55,
    targetDuration: { min: 25, max: 55 },
    planShots: { min: 8, max: 26 },
    allowedMotions: ['zoomIn', 'zoomOut', 'panLeft', 'panRight', 'panUp', 'panDown', 'static'],
    loopBackSeconds: 0.8,
    scenes: true,
    promptBased: false,
    defaultTargetDuration: 40,
    defaultImageOptions: 1,
    defaultMusicGainDb: -40,
    whisperLanguage: 'de',
    stripDotsInSlug: false,
    loopSeamQa: true,
    syncPromptsFromSheet: false,
    promptsMode: 'shot-sheet',
    styleSuffixFromLook: false,
    renderEntry: 'src/render/index.ts',
    compositionId: 'Episode',
  },
  brand: {
    name: 'Wissens-Walter',
    language: 'de',
    episodeLabel: 'Folge',
    scaffold: ({ id, title }) => ({
      script: `# ${title}

**Folge ${id}** · 9:16 · ~40 Sek. (max. 55 s) · Deutsch · Wissens-Walter · eingebrannte Untertitel

## Titel

1. ${title}

## Script

### 0:00–0:03 — Hook (Claim, max. 10 Wörter, Bildtext = Sprechtext)

**Bild:**
**Text:**
**VO:**
**Ton:**

## Notizen

- Look: \`content/bible/look.md\` — Mid-Century Motion: animated Remotion/SVG scenes (\`kind: "walter"\`), Walter the walrus as main character, no generated images
- Format: „Der wahre Grund" / Mythos-Check → Claim → Alltag → Studie → Metapher → Name + Trick → Payoff/Loop
`,
      spokenScript: `# ${title} — Sprechtext

<!-- One line per spoken sentence. No stage directions, no speaker labels. This is what goes into ElevenLabs and what the captions align to. -->
`,
    }),
    uploadSheet: (plan: EpisodePlan) => `# ${plan.title} — Upload Sheet (v1)

## Title (pick one, <=100 chars)

1. ${plan.title} | Wissens-Walter #${plan.id}
2. <!-- Claude: hook line, <=100 chars -->
3. <!-- Claude: punchline, <=100 chars -->

**Recommended:** <!-- Claude: pick one and say why -->

## Description

<!-- Claude: 3-4 sentences in German, dry-knowing Walter voice, ending with source lines and "Wissens-Walter – der wahre Grund hinter deinem Alltag." -->

Quelle: <!-- Claude: study / source -->

#WissensWalter #Wissen #Shorts

## Instagram Reel

**Caption:**
> <!-- Claude: 2-3 sentences in German Walter voice + max. 5 hashtags for the Reel; same original MP4 -->

## TikTok

**Caption:**
> <!-- Claude: 2-3 sentences in German Walter voice + 3-5 keyword hashtags for TikTok (no #fyp/#viral); same original MP4, max. 2200 chars -->

## Settings

| Field | Value |
|---|---|
| Category | Education |
| Language | German |
| Audience | Not made for kids |
| Altered / synthetic content disclosure | Yes |
| Visibility | Schedule (pick a slot) |
| Cover | 2160×3840 9:16, set in the YouTube mobile app |
| Cover frame | <!-- Claude: timestamp that reads without sound --> |

## Checklist before upload

- [ ] Final render passes (1080×1920, 30 fps, ≤55 s, −14 LUFS, true peak ≤ −1 dBTP)
- [ ] \`work/captions.json\` is non-empty and checked by eye against the audio
- [ ] All scenes drawn in Remotion code (\`kind: "walter"\` acts); no generated images
- [ ] Wissens-Walter rig consistent across shots; no text inside the figure
- [ ] Frame 0 is caption-free and identical to the last frame (true loop); loop seam QA passed
- [ ] First frame readable as a hook without sound
- [ ] Facts verified against two sources; sources listed in description
- [ ] AI disclosure enabled on YouTube, Instagram and TikTok
- [ ] Instagram Reel caption filled in under \`## Instagram Reel\` (max. 5 hashtags)
- [ ] TikTok caption filled in under \`## TikTok\`
- [ ] Licensing checked for every asset
`,
  },
});

export default config;

import type { EpisodePlan } from '../episodes/plan';

/**
 * The upload sheet is a skeleton, not the creative copy: Claude fills the
 * title options, description and cover choice during the upload gate.
 */
export function buildUploadSheet(plan: EpisodePlan): string {
  return `# ${plan.title} — Upload Sheet (v1)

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
- [ ] No text artifacts inside any image; all text comes from Remotion
- [ ] Wissens-Walter consistent across shots; reference sheet respected
- [ ] First frame readable as a hook without sound
- [ ] Facts verified against two sources; sources listed in description
- [ ] AI disclosure enabled on YouTube, Instagram and TikTok
- [ ] Instagram Reel caption filled in under \`## Instagram Reel\` (max. 5 hashtags)
- [ ] TikTok caption filled in under \`## TikTok\`
- [ ] Licensing checked for every asset
`;
}

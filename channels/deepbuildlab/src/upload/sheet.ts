import type { EpisodePlan } from '../episodes/plan';

/**
 * English upload sheet skeleton. Claude fills title options, description,
 * sources and cover choice during the upload gate; the fixed settings and the
 * disclosure checkboxes are part of the channel contract.
 */
export function buildUploadSheet(plan: EpisodePlan): string {
  return `# ${plan.title} — Deep Build Lab Upload Sheet (v1)

## Title (pick one, <=100 chars)

1. ${plan.title} | Deep Build Lab #${plan.id}
2. <!-- Claude: result-first variant, <=100 chars -->
3. <!-- Claude: contrarian claim variant, <=100 chars -->

**Recommended:** <!-- Claude: pick one and say why -->

## Description

<!-- Claude: 3-4 sentences in English, sharp friendly developer voice, no hype. State the real run / measurement behind the numbers, include "Unofficial. Not affiliated with DeepSeek." and the AI-generated content disclosure, list sources, end with the loop line. -->

Unofficial. Not affiliated with DeepSeek.

Source / evidence: <!-- Claude: work/evidence/ file + method + date -->

#DeepBuildLab #DeepSeek #Shorts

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
- [ ] Description contains "Unofficial. Not affiliated with DeepSeek." and lists sources
- [ ] No DeepSeek/Claude logo, no figure/face/mascot
- [ ] AI disclosure enabled on YouTube, Instagram and TikTok
- [ ] Instagram Reel caption filled in under \`## Instagram Reel\` (max. 5 hashtags)
- [ ] TikTok caption filled in under \`## TikTok\`
- [ ] Licensing checked for every asset (\`content/library/audio/SOURCES.md\`)
`;
}

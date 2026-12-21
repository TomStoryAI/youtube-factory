import { definePipelineConfig, type PipelineConfig } from '@youtube-factory/pipeline/config';
import type { EpisodePlan } from '@youtube-factory/pipeline/episodes/plan';

/** Brand and format configuration for the Pumper Papst channel pipeline. */
const config: PipelineConfig = definePipelineConfig({
  slug: 'pumper-papst',
  format: {
    maxEpisodeSec: 180,
    targetDuration: { min: 55, max: 180 },
    planShots: { min: 14, max: 26 },
    allowedMotions: ['zoomIn', 'zoomOut', 'panLeft', 'panRight', 'panUp', 'panDown'],
    loopBackSeconds: 0,
    scenes: false,
    promptBased: true,
    defaultTargetDuration: 58,
    defaultImageOptions: 1,
    defaultMusicGainDb: -40,
    whisperLanguage: 'de',
    stripDotsInSlug: false,
    loopSeamQa: false,
    syncPromptsFromSheet: true,
    promptsMode: 'sheet',
    styleSuffixFromLook: true,
    renderEntry: 'src/render/index.ts',
    compositionId: 'Episode',
  },
  brand: {
    name: 'Pumper Papst',
    language: 'de',
    episodeLabel: 'Predigt',
    scaffold: ({ id, title, styleSuffix }) => ({
      script: `# ${title}

**Predigt ${id}** · 9:16 · ~58 Sek. · Deutsch · Predigerstimme (trocken, ernst) · eingebrannte Untertitel

## Titel

1. ${title}

## Script

### 0:00–0:03 — Hook

**Bild:**
**Text:**
**VO:**
**Ton:**

## Notizen

- Look: \`content/bible/look.md\` — ${styleSuffix}
`,
      spokenScript: `# ${title} — Sprechtext

<!-- One line per spoken sentence. No stage directions, no speaker labels. This is what goes into ElevenLabs and what the captions align to. -->
`,
    }),
    uploadSheet: (plan: EpisodePlan) => `# ${plan.title} — Upload Sheet (v1)

## Title (pick one, <=100 chars)

1. ${plan.title} | Predigt ${plan.id}
2. <!-- Claude: hook line, <=100 chars -->
3. <!-- Claude: punchline, <=100 chars -->

**Recommended:** <!-- Claude: pick one and say why -->

## Description

<!-- Claude: 3-4 sentences in German, deadpan preacher voice, ending with "Predigt ${plan.id} des Pumper Papstes." -->

#PumperPapst #Bodybuilding #GymHumor #GymTok #FitnessHumor #Shorts

<!-- Hashtags/Tags: nur Gym/Humor/Marke (#PumperPapst #Bodybuilding #GymHumor #GymTok #FitnessHumor #Shorts, Charakter-/Episodengags). KEINE religiösen oder bibelbezogenen Hashtags/Tags (#Predigt, #Bibel, #Bibelparodie, #Gott, #Jesus, #Kirche, #ZehnGebote, #Jona, #Noah, #Weihnachten, #Weihnachtsgeschichte) — sonst finden gläubige Zuschauer den Kanal. Regel: docs/wiki/rules/hashtags-und-tags.md -->

## Instagram Reel

**Caption:**
> <!-- Claude: 2-3 sentences in German deadpan preacher voice + hashtags for the Reel; same original MP4 -->

## TikTok

**Caption:**
> <!-- Claude: 2-3 sentences in German deadpan preacher voice + hashtags for TikTok (gymtok etc.); same original MP4, max. 2200 chars -->

## Settings

| Field | Value |
|---|---|
| Category | Comedy |
| Language | German |
| Audience | Not made for kids |
| Altered / synthetic content disclosure | Yes |
| Visibility | Schedule (pick a slot) |
| Cover | Thumbnail in YouTube Studio (Videodetails → Thumbnail: Datei hochladen, 1080×1920 < 2 MB, oder Aus Video auswählen) |
| Cover frame | <!-- Claude: timestamp that reads without sound --> |
| Playlist | Die Fibel |

## Checklist before upload

- [ ] Final render passes (1080×1920, 30 fps, ≤60 s, −14 LUFS, true peak ≤ −1 dBTP)
- [ ] \`work/captions.json\` is non-empty and checked by eye against the audio
- [ ] No text artifacts inside any image; all text comes from Remotion
- [ ] Characters consistent across shots; reference sheets respected
- [ ] First frame readable as a hook without sound
- [ ] AI disclosure enabled
- [ ] Instagram Reel caption filled in under \`## Instagram Reel\`
- [ ] TikTok caption filled in under \`## TikTok\`
- [ ] Licensing checked for every asset
`,
  },
});

export default config;

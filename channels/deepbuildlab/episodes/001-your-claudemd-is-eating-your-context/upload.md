# Your CLAUDE.md is eating your context — Deep Build Lab Upload Sheet (v1)

## Title (pick one, <=100 chars)

1. Your CLAUDE.md is eating your context | Deep Build Lab #001
2. One prompt, 16,305 wasted tokens: your fat CLAUDE.md | Deep Build Lab #001
3. Stop inlining your wiki into CLAUDE.md | Deep Build Lab #001

**Recommended:** 1 — same wording as the spoken hook, so search, cover and first frame match.

## Description

Your CLAUDE.md is eating your context. In one real run (same prompt, same model), inlining three wiki pages into CLAUDE.md added 16,305 input tokens to the request — 42 % of its 38,669 input tokens — for a 29.7 KB file that stays 149 bytes as a short repo map. The fix: keep CLAUDE.md as a short index, and let the model load only the wiki page the task needs. Measured in this repo on 2026-12-21; raw numbers, method and caveat are in the evidence report below.

Unofficial. Not affiliated with DeepSeek. This video contains an AI-generated voice and AI-generated audio/visuals (altered/synthetic content).

Source / evidence: channels/deepbuildlab/episodes/001-your-claudemd-is-eating-your-context/work/evidence/context-cost.json · method: work/evidence.md

#DeepBuildLab #DeepSeek #ClaudeCode #Shorts

## Instagram Reel

**Caption:**
> One real run, same prompt, same model: a fat CLAUDE.md added 16,305 input tokens per request. Keep it a short map, load the wiki page on demand. Numbers + method in the repo report. Unofficial, not affiliated with DeepSeek. AI voice/visuals.
> #DeepBuildLab #DeepSeek #Coding #AI #DevTools

## TikTok

**Caption:**
> Your CLAUDE.md is eating your context: +16,305 input tokens per request in one real run. Keep CLAUDE.md a short map and load only the wiki page you need. Unofficial. AI voice/visuals.
> #DeepBuildLab #DeepSeek #Coding #Developer #AI

## Settings

| Field | Value |
|---|---|
| Category | Science & Technology |
| Language | English |
| Audience | Not made for kids |
| Altered / synthetic content disclosure | Yes |
| Visibility | Schedule (pick a slot) |
| Cover | 2160×3840 9:16, set in the YouTube mobile app |
| Cover frame | 1.0 s — hook lines + terminal numbers without captions |

## Checklist before upload

- [ ] Final render passes (1080×1920, 30 fps, <=40 s, -14 LUFS, true peak <= -1 dBTP)
- [ ] `work/captions.json` is non-empty and checked by eye against the audio
- [ ] Frame 0 is caption-free and identical to the last frame (true loop)
- [ ] Loop seam QA passed (frame SSIM >= 0.99, last 100 ms not silent)
- [ ] Captures redacted (no secrets, tokens, private paths/names, Chrome profiles); `work/captures-notes.md` filled (none used in 001)
- [x] Numbers match `work/evidence/` (16,305 / 38,669 / 22,364 / 29,723 / 149 bytes / 42 %)
- [ ] No text artifacts inside images; all scene text comes from Remotion
- [ ] First frame reads as a hook without sound
- [x] Description contains "Unofficial. Not affiliated with DeepSeek." and lists sources
- [x] No DeepSeek/Claude logo, no figure/face/mascot
- [ ] AI disclosure enabled on YouTube, Instagram and TikTok
- [x] Instagram Reel caption filled in under `## Instagram Reel` (max. 5 hashtags)
- [x] TikTok caption filled in under `## TikTok`
- [x] Licensing checked for every asset (`content/library/audio/SOURCES.md`)

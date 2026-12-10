# Kirche des Bizeps — Shorts Production Pipeline — Design

**Date:** 2026-12-09
**Status:** Approved 2026-12-09 (human: "lets go"). Look revised to painted/classical based on `bible/references/`.
**Channel:** kirche-des-bizeps (YouTube channel ID `UCDYuYD2jEMrWHX7BQssVc0w`)

## Intent

Build a repeatable, review-gated pipeline that turns a German-language script into a polished
9:16 YouTube Short for the channel **Kirche des Bizeps** — a deadpan bodybuilding-church satire.
Video #1 is *Die Arche des Bizeps* (script at `scripts/001-die-arche-des-bizeps.md`, V2).
Cadence: one video every few days.

The human approves every gate: script, look bible, images, cut, and upload. The automation
handles prompts, contact sheets, timing, assembly, QA, and metadata.

## Why

- The concept is original; "Kirche des Bizeps" has no existing footprint. The tone only works if
  the production is cinematic and straight-faced — cheap-looking AI would kill the joke.
- Fully automated mass production would risk quality and YouTube's mass-produced/repetitious
  content policy. A review-gated pipeline keeps quality high and the channel safe.
- The human's taste is the product differentiator; the machine removes the tedious parts.

## Goals

- Ship video #1 as a ~58 s, 1080×1920, German Short.
- Establish a reusable **look bible** and **Noah character sheet** for cross-video consistency.
- Run an image **contact-sheet review loop** ("3B, 4A, 7C…").
- Assemble with word-synced burned-in captions, motion on stills, sound design, −14 LUFS.
- Prepare metadata + AI disclosure; upload manually in Studio for v1.
- Leave behind a per-video checklist so episode 2 takes hours, not a day.

## Non-goals

- Autonomous topic selection or scriptwriting.
- API-driven upload in v1 (manual Studio upload; API is a later phase).
- Additional channels or series formats.
- Monetization strategy or audience growth tactics.

## Anti-goals

- Mass-produced, near-identical uploads.
- Text baked into AI-generated images (AI cannot spell reliably).
- Character drift between shots.
- Spending on paid tiers or hero video clips before the look is proven.

## Constraints

- German language; deadpan preacher voice; 45–60 s target.
- Windows 11 workstation; local tooling (Python, FFmpeg, Node).
- User generates images (Gemini free web) and voice (ElevenLabs free tier) manually.
- Claude writes prompts, reviews images, assembles, QAs, and prepares metadata.
- Licensing must be verified before monetization (ElevenLabs free tier, image model terms).

## Approaches considered

| # | Approach | Trade-off | Verdict |
|---|----------|-----------|---------|
| A | Cinematic AI stills + camera motion | Cheapest, fastest, most consistent; no true motion | **Chosen for v1** |
| B | A + 1–3 image-to-video hero shots | Adds "wow" for the ark reveal/sacrifice; ~$10–40 and extra time | Upgrade path after v1 |
| C | Every shot generated as AI video | Expensive, slow, inconsistent, hard to sync to VO | Rejected |

Rationale: v1 must prove the look and the format cheaply. Stills with strong motion, sound
design, and captions carry a 58-second comedy Short. Hero clips are added once the character
and style are locked.

## Production flow

```
Script ✅ → Look bible → Shot list → Images (human pick) → VO → Assembly → QA → Upload (human)
```

Each arrow is a human review gate. No stage begins until the previous is approved.

### Stage detail

1. **Look bible** — style frames from human references; Noah character sheet (8 images:
   front, 3/4, side, back, laughing, furious, oiled hero, arm-as-ark). Gemini reference-image
   loop keeps the face consistent. **Consistency scope:** Noah gets the full sheet; the Spargel
   gets 2 reference images; angels, Pumper, Weightlifting-Girls and the crowd are style-locked
   (same look rules) but not identity-locked. QA flags Noah/Spargel drift only.
2. **Shot list** — 14–16 shots with timecode, image prompt, reference instruction, 9:16
   composition with caption headroom, motion plan, on-screen text, SFX. No text in images.
3. **Image batch** — 2–3 options per shot in `shots/001/raw/`; contact sheet; human picks into
   `picked/`.
4. **Voice** — one German narration voice; script formatted for a single read; regenerate
   individual lines as needed.
5. **Assembly** — WhisperX word timestamps → captions; push-in/parallax/punch-ins; music bed
   ducked under VO; SFX hits; loudness normalization.
6. **QA** — format, safe zones, first-frame hook, loop seam, audio levels, character consistency.
7. **Upload** — metadata sheet, AI disclosure, cover, schedule (manual Studio for v1).

## Look & sound direction

- **Look:** classical biblical oil painting / 19th-century Bible illustration — solemn sacred art
  with absurdly oiled, jacked physiques; visible brushwork, aged varnish, dramatic but soft light.
  The straight-faced sacred style is the joke. Human references (`bible/references/`) confirm
  painted, not photoreal.
- **Palette:** warm ochre, burnt red, muted sky blue, aged gold; varnish highlights; no neon.
- **Typography:** one bold condensed face for all captions (Anton / Bebas Neue / Archivo Black).
- **Voice:** deep German male, 50s, solemn, slow, dry; slight church reverb; no ironic delivery.
- **Sound:** organ bed, thunder, gym grunts, angel choir on key lines, bass drop on "Wheymen."
- **Motion:** every still moves (push-in, parallax, punch-in); cut every 1.5–3 s.

## Technical specs

- Video: 1080×1920 (9:16), 30 fps, H.264 High, ~12 Mbps.
- Audio: AAC 48 kHz, −14 LUFS integrated, true peak −1 dBTP.
- Captions: burned in, 2–4 words per group, word-synced, upper-middle safe zone.
- Safe zones: keep critical text out of the bottom 25%, right 12%, top 10%.
- Duration: target 55–60 s, hard cap 60 s. V2 runs ~63 s on paper; trim by tightening pauses,
  not by cutting approved jokes. No endcard — the last spoken line is the CTA.
- Cover: 2160×3840 (9:16), set in the YouTube mobile app.
- Metadata: German title ≤100 chars, description with keywords + 3–5 hashtags, category
  Comedy, language German, not made for kids, altered/synthetic content disclosure = Yes.

## Folder structure

```
kirche-des-bizeps/
  scripts/                  episode scripts
  bible/references/         human look references
  bible/noah/               character sheet
  shots/001/raw|picked/     image options → approved
  audio/001/vo|music|sfx/   voice, music, effects
  renders/001/              exported MP4s
  upload/                   metadata sheets
  docs/superpowers/specs/   design docs
```

## Tooling

| Part | Tool | Notes |
|------|------|-------|
| Images | Gemini free web tier | reference-image consistency; 9:16 prompts |
| Voice | ElevenLabs free tier | one German narration voice; license caveat |
| Music | YouTube Audio Library | free, monetization-safe |
| SFX | Pixabay | license-safe |
| Alignment | WhisperX | word timestamps from the VO |
| Assembly | Remotion (preferred) or FFmpeg | decision at implementation |
| Upload | YouTube Studio (manual) | API later |

## Compliance & risks

- **AI disclosure:** photoreal synthetic scenes require disclosure at upload; no reach penalty.
- **ElevenLabs free tier:** testing/non-commercial terms; move to paid before monetization.
- **Mass-produced content:** each video is human-written and structurally different; keep it so.
- **Character drift:** reference-image loop; regenerate shots that break the face.
- **AI text artifacts:** all text added in the edit, never generated in-image.
- **Hands/anatomy:** generate extra options; use Gemini edits for fixes.

## Open decisions left to the builder

- Exact wording of character-sheet and shot prompts (needs human look references first).
- Remotion vs FFmpeg for assembly.
- Caption animation style and transition set.
- Music/SFX track selection.
- Metadata copy and cover frame.

## Builder calls (settled after review)

- **Runtime:** target 55–60 s, hard cap 60 s; trim V2's extra seconds by tightening pauses. No endcard.
- **Reuse:** the render is config-driven — a per-episode manifest (shot list, image paths, timings,
  text, audio) plus one Remotion/FFmpeg composition. Episode 2 reuses the code and only swaps the
  manifest and assets.
- **Consistency:** Noah (full sheet) and the Spargel (2 refs) are identity-locked; angels, Pumper,
  Weightlifting-Girls and the crowd are style-locked only. QA flags Noah/Spargel drift.
- **Loop:** the ending must be clean and glitch-free when replayed; it does not need to loop
  seamlessly into the hook — the sacrifice lands on a full stop.

## Dialogue voicing (settled)

- One deadpan narrator performs both `Noah:` and `Spargel:` lines; on-screen speaker labels
  identify who speaks. Keeps the one-sermon frame and the single TTS read. (Chosen from the
  reviewed options; "lets go" treated as acceptance — say if you want separate voices.)

## Human-provided inputs needed now

1. Look references (3–5 images) in `bible/references/`.
2. Gemini account (free).
3. ElevenLabs account (free) + shortlist of 3 German narration voices.

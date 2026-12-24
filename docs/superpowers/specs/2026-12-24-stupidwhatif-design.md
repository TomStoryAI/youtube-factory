# Stupid What If: design

**Date:** 2026-12-24 · **Status:** channel, name and drawn Remotion animation approved by the human ·
**Scope:** `channels/stupidwhatif/`, one loose scene kind in `packages/pipeline`, one login option in
`packages/platforms`

## Why

A new English Shorts channel, as stupid as Pumper Papst: one stupid question, taken far too seriously
until it leaves reality. First episode: locked in your apartment for 90 days, no food, no electricity.

## Decided by the human

- English only, only this kind of idea. Reuse an existing Chrome login and work in our own tab.
- "Drawn animation with remotion. build the episodes so that deepseek may EASILY continue with the
  same style for future episodes."

## Approaches

1. Stills with camera moves: quick, but not chosen.
2. **Drawn animation in Remotion (chosen).** Episodes are data; code draws them.
3. AI video clips: costs credits, the figure changes between shots.

For 2, scenes could be written as code per episode (Clanker Studio) or as acts (Deep Build Lab). Both
need a strong model to draw. Chosen instead: a **cartoon kit**. A shot names a set, Dave, and things
from a catalogue; the kit owns every line, colour and movement.

## How it works (agent's calls)

- **Look:** 1970s safety manual. Cream paper, thick ink lines that wobble, few flat colours, figure
  labels ("Fig. 5: Lunch"). Any object can come alive with the same googly eyes.
- **Dave:** the same man every time, in a dressing gown. Poses, faces, beard length and clothes are words.
- **Places are words** (`left`, `right-air`), **times are fractions of the shot** (0 to 1), so a writer
  without eyes can place things and a new voice take never breaks the timing.
- **Strict check with clear messages:** `npm run cartoon:check -- <id>` names the shot, the wrong word
  and the allowed words, plus style rules (hook length, frame 0 complete, no doubled spots).
- **Catalogue:** `docs/CATALOG.md` is generated from the code; a test fails when it is outdated.
- **New things** go in one file, by a recipe; a test limits them to the palette.
- **Instructions for DeepSeek:** `.claude/skills/stupid-what-if-episode/SKILL.md`; rules in the wiki.
- **Format:** 25-45 s, 0.8 s loop-back on frame 0, normal gates G1-G5.
- **Login:** `youtube.profileOf` in `channel.json` reuses another channel's Chrome profile and port.

## Not part of this

Instagram and TikTok accounts, publishing (G5), changing the YouTube uploader while another session is
editing it. It currently reuses an open Studio tab; it should open its own.

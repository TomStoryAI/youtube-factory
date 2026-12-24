---
type: Workflow Rule
title: What gets views, and how we use it
description: Trend check of 2026-12-24 with numbers, the pattern behind the hits, and the rules for our next episodes.
tags: [research, hook, trends, length]
sources:
  - id: feedback
    resource: chat:2026-12-24
  - id: scan
    resource: repo:packages/platforms/trends/scan.mjs
generated:
  by: claude-code/claude-opus-5-6
  at: "2026-12-24T11:00:00Z"
status: draft
---

# What gets views, and how we use it

The human's rule for all channels: **do a bit of research before every new episode.** Run
`npm run trends` and compare with the table below. Nobody can guarantee a hit; we only raise the odds.

## Numbers of 2026-12-24 (Shorts of the last 30 days)

| Video | Length | Views | Age |
|---|---|---|---|
| Your chair makes it sound like you farted (Absurd Brian) | 44 s | 5.4 M | 6 days |
| How to annoy someone on Christmas (pio the platypus) | 18 s | 4.2 M | 3 days |
| If a flamingo eats blueberries does it turn blue? | 22 s | 2.5 M | 6 days |
| What if you put horns on a horse? | 25 s | 1.1 M | 7 days |
| What if your cat kept knocking everything over? | 70 s | 314 k | 2 days |
| What if everyone on Earth jumped at once? (several new channels) | 40 to 50 s | about 1.2 k | 1 day |

We did not check how big those channels are, so part of their reach may come from their size.

## The pattern

- **One absurd picture, understood in one second**, before the voice has finished the question.
- **Something everybody knows**: farts, elevators, cats, work, Christmas. Not "all humans jump".
- **18 to 30 seconds.** Our 001 had 49 seconds and a rules shot after the question; it had 100 views after
  two and a half hours (too early to judge, but slow).
- A calm voice for something embarrassing works very well (Absurd Brian).

## Our rules since 002

- 80 to 90 words, about 28 to 31 seconds. No "rules" shot; the second line is already a joke.
- Times go on the card ("DAY 4", "MARCH"), not into the voice.
- The strongest gag gets silence: cut a gap into `vo.mp3` and let the sound be alone.
- `targetDuration` is the length of `vo.mp3` plus 0.2 to 0.3 seconds. More is dead air before the loop.

## To check later

Views and "stayed to watch" of 002, 003 and 004, 48 hours after each launch.

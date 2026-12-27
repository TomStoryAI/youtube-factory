---
type: Look Bible
title: Look
description: What every film of Last One Running needs, and the two formats that are being compared.
tags: [look, animation, story, threejs]
sources:
  - id: kit
    resource: repo:channels/lastonerunning/tools/three/kit.js
  - id: films
    resource: repo:channels/lastonerunning/content/films.json
  - id: trex
    resource: https://pubmed.ncbi.nlm.nih.gov/28740745/
generated:
  by: claude-code/claude-opus-5-6
  at: "2026-12-26T17:20:11Z"
status: draft
---

# Look

## Idea of the channel

Something huge is coming, or something is about to break, and one question stays open until the end.

## Rules

- **Second 0:** the action already runs and the question stands on top.
- **Seconds 3 to 8:** something new happens at least every two seconds. Nothing is explained.
- **Sign:** the yellow road sign with glowing digits is the mark of the channel. It turns red when it gets tight.
- **Text:** only the question, names and numbers.
- **Nobody dies.** Who was caught comes back at the end and starts the chase again: that is the loop.
- **Picture:** toy-like figures, low sun behind the chaser, purple sky, orange desert, real motion blur.
- **Bodies never pass through each other.** Runners have their own lanes, and `tools/three/hits.mjs` tests every moment of a film; wanted crashes are listed in the test.
- **The last picture is a copy of the first.** `packages/pipeline/animation/three/render.mjs` allows that only if the step over the loop is no bigger than a normal step.
- **Real speeds** (film 001 only) need their source in the description.

## What gets views in this subject (2026-12-26)

- **Named mindsets run away together:** "Motivation vs Discipline vs Obsession, who escapes the T-Rex" has 11.4 M views in 15 days (65 k subscribers) and 2.1 M in 26 days (15 k subscribers).
- **Small channels get through:** 77 k views with 66 subscribers, 32 k with 33. Many other copies stay between 2 k and 14 k.
- **What they share:** all runners in the picture at once, names on them, the question at second 0, the order open until the end.
- **Ours differs:** real 3D, one shared chase, no captions, and LAZY, who lets the others work. We take the pattern, never their figures or plots.
- The search shows hits first, so the numbers say what is possible, not what is likely.

## Two formats against each other

- **Film 002, chase:** four mindsets run from a giant spider; LAZY sleeps on a skateboard and wins. Giant spiders instead of a T. rex, because the T. rex version exists many times.
- **Film 003, suspense:** car, T. rex, grandma, cheetah, LAZY and chicken stand on one bridge; a butterfly is too much. Model: "will it hold one more" with 153 k views in 3 days.
- Compare after 48 hours: share of viewers who stay instead of swiping, average share watched, views. Two films are a hint, not a proof; post them as close together as possible.
- Film 001 (Can YOU Outrun a T. rex?) is a draft and has no sound.

---
type: Look Bible
title: Look
description: What every film of BrainRotOnion needs - escalation, one clock for music and pictures, and a loop.
tags: [look, animation, story, threejs, music]
sources:
  - id: brief
    resource: chat:2026-12-27
  - id: kit
    resource: repo:channels/brainrotonion/tools/three/kit.js
  - id: beat
    resource: repo:channels/brainrotonion/tools/three/beat.js
  - id: films
    resource: repo:channels/brainrotonion/content/films.json
generated:
  by: claude-code/claude-opus-5-6
  at: "2026-12-27T11:40:00Z"
status: draft
---

# Look

## Idea of the channel

Onions do something harmless, and it gets out of hand. The human's brief (2026-12-27): every scene is more disturbing than the one before; the film starts with
classical music, gets crazier with every second and ends in heavy techno; the end leads back into the start.

## Rules

- **Every scene is worse than the last one.** Eyes and teeth grow, pupils shrink, colours turn from meadow green to red to neon black.
- **Disturbing, not bloody.** Fruit gets dents, burst skins and juice. No blood, no wounds.
- **Nobody explains anything.** No voice. Pears become orange juice.
- **Party text in every scene** (human, 2026-12-27: the figures alone were not readable as onions). Big letters at the top name the party: `tools/three/label.js`. Calm and white at the start, dancing and colourful in the rave.
- **An onion must look like one:** fat bulb, pinched dry neck, dark veins, root beard, long green shoots, and eyes that leave the body visible.
- **Figures never pass through each other while they drink** (same feedback). Straws also stay out of the eyes on screen. `src/drinking.test.ts` checks both; extend it for every new drinking or eating scene.
- **Films are drawn on the NVIDIA card only.** `tools/gpu.mjs` stops the render on any other card.
- **One hero, one clear chain of events** (human, 2026-12-27: "ONE onion eats an apple and then becomes a pear"). The viewer follows the same figure from the first to the last scene: same eyes, same purple arms. No crowds before the rave. Every text says what happens right now.
- **The classical opening must be beautiful** (same feedback: the first one sounded terrible). Flute, plucked and bowed strings, bassoon, horn and a concert hall; no harpsichord, no detuning, no bird noises, and quiet enough that the distortion of the techno does not touch it.
- **Techno creeps in:** a soft kick after four seconds, hard techno from the first transformation (about second six).
- **Music:** an own melody in a classical manner that is still there in the techno part. No famous themes: the human threw out Grieg's "Mountain King" as used "too many million times" (2026-12-27). Computed by us, no recordings.
- **One clock:** `tools/three/beat.js` gives the beats to music and pictures. Cuts, hits and changes sit on a beat.
- **Light flashes stay below three per second** because of viewers with photosensitive epilepsy. Lasers change colour, the whole picture never flashes white. Measure it on the finished video: `node tools/flashes.mjs <video>`. Fast zooms through bright teeth and dark mouths strobe too; light such scenes dimly.
- **Loop:** the last second is the time before second 0, drawn by the same function.

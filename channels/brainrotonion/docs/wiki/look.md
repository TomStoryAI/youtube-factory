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

## Film look since 002

The human found film 001 "overly cheap" and asked for highly professional, still comical 3D (2026-12-27). Films from 002 on use this kit, not `kit.js`:

- **Three.js, no Blender** (human's decision).
- **`tools/three/studio.js`** draws each picture many times with moved lamps, lens and time and averages them. That gives soft shadows, depth of field and real motion blur. Motion blur must not reach over a cut: `pose(t, first)` gets the start of the picture for that.
- **`tools/three/sculpt.js`, `critters.js`** build each creature as one closed skin with bones and planted hair, never as stacked spheres. `tools/bake.mjs` precomputes them into `tools/three/build/` (not committed); `npm run episode:animate` does it by itself.
- **`tools/three/sets.js`** holds sky, meadow, city, planets and throat.
- **Lamps walk along with the hero**, otherwise a figure far from the origin turns black.
- **Bright rings rushing at the camera flash.** The throat broke the limit of three flashes per second until its flight was slowed and its red paled. Test such a scene alone before rendering the whole film.
- **Music:** the orchestra is in `tools/audio/band.mjs`, the techno in `tools/audio/rave.mjs`, each film has its own score (`score.mjs` for 001, `score002.mjs` for 002) and its own clock (`beat.js`, `beat002.js`).
- **Loudness range of the full mix stays under 11 LU.** Above that the build's loudness step switches to its dynamic mode, squashes the drop and ends about 2 dB too loud. Lift the calm parts in the score instead of lowering the drop.
- **Techno has to be good music** (human, 2026-12-27: "the techno is not nice"). The first version stacked many torn sounds and crushed the whole mix. Now: one clean kick, a bass that answers between the kicks, the film's own tune as the hook, chords, acid, room; everything ducks under the kick and only single sounds are distorted. One short build-up and drop, but no breakdown: see below.
- **The attacker comes to its victim** (same feedback). The hamster walks up from far behind and freezes when the onion looks round, then we see its jaw through the onion's eyes.
- **Disturbing means wrong anatomy, but one idea per creature:** needle teeth, slime, a tongue. Extra heads and eyes all over the honse were too much (human, 2026-12-27: "you overdid it a bit on the honse"). A strong silhouette and one clear face beat more parts. Still no blood. Tools: `tools/three/horrors.js`.
- **A bite has to hit** (same feedback: "collision should look beautiful"). The teeth are steered exactly to the point where the hole appears (`reach` and `strike` in `tools/three/e002.js`): draw back, strike, hold, tear away. What is bitten shows its inside, is squeezed first and sprays; big things break into pieces that fit together and fall with real physics (`tools/three/crash.js`).
- **Old films come back:** the honse eats the apples and pears of film 001. The inside of a thing may be a surprise (the moon is an onion).
- **Stupid facts** (human, 2026-12-27: "throw in stupid facts"): a small card in the lower part pops up with DID YOU KNOW?, one absurd claim in at most two short lines and a silly source (`tools/three/facts.js`). It must not cover a face or a bite (002 breaks this for a moment when the honse dives at the moon), stays at least one second, and is so absurd that nobody believes it. The description says the facts are made up.
- **Techno starts with the first bite and only goes up** (same day): slow at the CHOMP, harder in every part, no quiet break, the hardest part runs to the last picture; the loop itself cuts back to the calm start.
- **Every bite gets the full treatment** (same day): sneak up, the jaw through the eyes of the victim, strike, hole, tear away with slime, chew. Later bites are only faster.

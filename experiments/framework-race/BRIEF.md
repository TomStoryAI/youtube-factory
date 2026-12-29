# Brief: one drop, one world

Ten seconds, 1080x1920, 60 pictures per second, an endless loop. Every framework gets this same brief.

| Time | What happens |
|---|---|
| 0 to 1 s | One glowing drop falls towards dark, still water. |
| 1 to 2.5 s | It hits. Splash and rings run outwards. |
| 2.5 to 7 s | A small living world grows out of the rings. What it is made of is free: show what this framework does best. |
| 7 to 10 s | The world folds back into one drop, which rises and is again exactly the drop of second 0. |

Rules

- The picture is a function of the time `t` alone. The same `t` gives the same picture, in any order. No `Math.random()` without a seed, no clocks, no state carried from picture to picture (simulations: compute them beforehand in `setup`).
- `t = 10` must look like `t = 0`, also in speed.
- Hypersmooth: everything eases, something moves in every single picture, no jumps, no flicker.
- Fill the tall frame; the main thing sits in the middle and is big. It must look good on a phone and grab in the first second.
- No text, no logos, no downloaded pictures, models or fonts. Everything comes from code.
- Aim for the best picture you can: light, depth, colour, rhythm. This will be shown to thousands of people next to the other frameworks.

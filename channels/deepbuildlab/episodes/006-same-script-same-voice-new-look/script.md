# We Fixed Our Clunky Animation

**Episode 006** · 9:16 · about 40 s · English · Deep Build Lab · burned-in captions

**The one message:** our animation was clunky, so we rebuilt a scene as prototypes in different JavaScript frameworks, looked at them ourselves and settled on one. **The learning:** beautiful costs a little render time and a lot of context, so test small and build in a fresh chat.

## Script

| # | Time | Voice | On screen | Picture |
|---|---|---|---|---|
| 01 | 0.0 | My old animation looked like this. | My old animation / was clunky | Excerpts from the old version of episode 005, full screen: flat windows, then coins, simply popping in one after the other |
| 02 | 2.3 | Kind of clunky. | My old animation / was clunky | The next old scene pops in: the two barrels |
| 03 | 3.7 | So we rebuilt one scene as prototypes in different JavaScript frameworks. | Same scene, / as prototypes | The old picture shrinks to a small screen and flies off; the real prototypes rise in its place |
| 04 | 8.2 | Three.js. p5.js. And GSAP. | Different JS / frameworks | One prototype after the other turns to the front as it is named |
| 05 | 11.7 | Then we watched every one and judged the look and feel ourselves. | Human / review | All of them play side by side; a mouse pointer goes from one to the next and the one it is on comes forward |
| 06 | 15.6 | We settled on GSAP. | We settled / on GSAP | A click on GSAP, the others drop out, the screen turns round: on its back is the finished new version |
| 07 | 17.5 | And this is how it looks now. | The new / animation | The new version fills the screen and plays for about 6 seconds without a voice: letter, bricks, checks |
| 08 | 24.4 | So, is beautiful more expensive? | Is beautiful / expensive? | The new film shrinks, the old one comes back beside it; both keep playing on two low blocks |
| 09 | 27.0 | Rendering? Only a little. | Render time: / only 16% more | The blocks grow into towers, to scale: 97 and 112 milliseconds per picture |
| 10 | 28.8 | But Claude writes eight times the code, and that fills up context. | Animation code: / 8 times more | The old tower sinks almost to the floor, the new one shoots up, to scale: 98 and 798 lines |
| 11 | 32.8 | So test small first, then build in a fresh chat. | Test small, / then a fresh chat | The towers sink, the old film leaves, the new one fills the screen again and plays on without a voice |
| 12 | 38.6 | It's hard to believe | My old animation / was clunky | A line wipes the old look back over the new one, straight into the first picture |

The last line runs straight into the first: "It's hard to believe / my old animation looked like this."

Times are those of the recording. Two pauses were put into it for the new look: 5 s after "how it looks now" and 2.5 s after
"in a fresh chat". Voice: `episode:voice -- 006 --max-pause 10`, then a compressor (`threshold=-22dB:ratio=3`); without it the
mix stayed at -15.8 LUFS. The music is a little louder in both pauses.

## Evidence

- Old look: excerpts from the first version of episode 005 (Remotion), drawn live at its original 30 pictures per second.
- Prototypes: the real ones, the same scene in Three.js, p5.js and GSAP.
- New look: the finished second version of episode 005 (GSAP), drawn live.
- **Render time:** 97 against 112 ms per picture, 16 % more. Same 107 moments of episode 005, 1080x1920, one browser tab, the same
  Chrome, two rounds in turns (99 and 94, 109 and 115), no other render running. Tool: `work/evidence/render-time.mjs`.
- **Eight times the code:** 98 new lines for the old look of episode 005 (one scene, used in 4 of 10 shots; the rest came from the
  channel's library), 798 lines for the new film.
- **Context:** the session that made the new film grew to 359,000 tokens. Storing and re-reading the conversation made up three
  quarters of its token value. That is why the advice is a fresh chat; it has not been tested against a long one.
- More numbers: [style-change.md](style-change.md).

## Notes

- Look: `content/bible/look.md`. The neon colours appear only inside the prototype clips.
- Voice: Marcus (`content/voice.md`). Sound: at most four quiet, matching sounds, no gags.

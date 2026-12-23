# Stop Running Opus 5.6 on Max

**Episode 001** · 9:16 · about 34 s · English · Deep Build Lab · burned-in captions

## Hook

**On screen and spoken:** Stop running Opus 5.6 on max.

Other options: "Max effort bought us nothing." / "Same fix. 4.8 times the price."

## Script

| # | Time | Voice | On screen | What moves |
|---|---|---|---|---|
| 01 | 0.0 | Stop running Opus 5.6 on max. | Stop running Opus 5.6 on max | The diver hangs on the effort dial, needle shaking on max, steam rising. |
| 02 | 2.6 | We gave it one broken tower defense game. | One broken tower defense | A small tower defense game. The tower shoots the wrong way, nine checks are red. |
| 03 | 5.6 | Three runs each on low, medium and max. | Same task 3 effort levels | Three divers sink. The longer the run took, the deeper they go. Values: low 71 s, medium 71 s, max 8:19. |
| 04 | 8.6 | Every single run fixed everything. | All fixed. Every run. | Same game, the row of checks flips from red to green, the tower hits. |
| 05 | 11.6 | Max took seven times as long and cost almost five times as much. | Max cost almost 5x | Hoses fill up to the value, the diver reacts. Values: low $0.39, medium $0.41, max $1.97. |
| 06 | 15.4 | So rule one: start on medium. | 1. Start on medium | He pulls the needle from max back to medium and relaxes. |
| 07 | 17.8 | Go deeper only when medium fails. | Go deeper when it fails | The command is typed into a card, the diver points at it. |
| 08 | 20.2 | Rule two: ask for the plan first, then let it swim. | 2. Ask for the plan first | A route with four numbered stops is drawn first, then he swims it. |
| 09 | 23.2 | Rule three: tell it to run slow checks in parallel. | 3. Run slow checks together | One queue of four fish splits into four lanes and all finish together. |
| 10 | 26.4 | In Anthropic's tests, that saved about fifteen percent of the time. | About 15% less time | Hoses fill up to the value, the diver reacts. Values: without the reminder 100%, with the reminder ~85%. |
| 11 | 29.2 | Hard bug? Fine, turn it up. But for everything else, | Hard bug? Turn it up. | He drags the needle back up to max; the picture lands on the opening frame. |

The last line runs straight into the first: "But for everything else, / stop running Opus 5.6 on max."

## Evidence

| Effort | Time (median) | Cost (median) | Output tokens | Hidden checks |
|---|---|---|---|---|
| low | 71 s | $0.39 | 8,901 | 11/11, 11/11, 11/11 |
| medium | 71 s | $0.41 | 9,001 | 11/11, 11/11, 11/11 |
| max | 8:19 min | $1.97 | 62,664 | 11/11, 11/11, 11/11 |

- Task: a small tower defense package with bugs, made for this test. The model had to match the README; 11 checks it never saw decided the result. The broken version passes 2 of 11.
- Three runs per level with Claude Code and `claude-opus-5-6`, 2026-12-23. Max took 7 times as long as medium and cost 4.8 times as much.
- Limit: one small task. It shows that max is wasted on work like this, not that max is never worth it. That is why the last line says "Hard bug? Fine, turn it up."
- Rules 1 to 3 come from Anthropic's prompting guide for Opus 5.6. The guide is written for people who call the API. The 15 percent is Anthropic's number for a reminder sent after a slow command, not ours.

## Notes

- Look: `content/bible/look.md` (Deep Dive).
- Voice: Marcus (`content/voice.md`). Captions use the exact word times from ElevenLabs.
- Sound: CC0 recordings and our own synthesised bubbles, see `work/audio/sfx/SOURCES.md`. Surprises: a whale moans at the price of max, crickets chirp after "Hard bug?".
- Final length: 34.2 s. Released 2026-12-23: https://www.youtube.com/shorts/nuSUqf9bLGI

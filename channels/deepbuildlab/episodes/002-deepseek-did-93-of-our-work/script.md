# DeepSeek Did 93% of My Work

**Episode 002** · 9:16 · about 37 s · English · Deep Build Lab · burned-in captions

Version 3 after the human's feedback of 2026-12-23. Version 2 added the GitHub repo, "when to use
what" and one person's own history. Version 3 drops everything a new viewer cannot know: the other
channels, their scripts, and a first look that was never published.

## Hook

**On screen and spoken:** DeepSeek did ninety-three percent of my work.

The second line turns it around: Claude was eighty-three percent of the bill.

## Script

| # | Time | Voice | On screen | What moves |
|---|---|---|---|---|
| 01 | 0.0 | DeepSeek did ninety-three percent of my work. | DeepSeek did / 93% of / my work | A scale loaded with 30 answers. DeepSeek's side hangs low, the diver balances on the beam. |
| 02 | 2.6 | Claude was eighty-three percent of the bill. | Claude was / 83% of the bill | The answers fly off, coins rain down, the beam slams the other way. |
| 03 | 5.3 | This is my real history: one developer, seventeen days, fifteen thousand AI answers. | My real history: / 17 days | A logbook. Every bar is one real day, the diver waits in the three-day break while the total counts up. Claude only shows up on the 22nd. |
| 04 | 10.1 | On DeepSeek, an answer cost a quarter of a cent. On Opus, sixteen cents. | One answer: / 69 times the price | One coin drops for DeepSeek. For Opus a tower of 69 coins piles up. |
| 05 | 14.7 | So I don't ask which one is better. I ask what the job is. | Not "which / is better?" | Two tubes with question marks. The diver swings "my next task" back and forth between them. |
| 06 | 18.5 | Writing, docs, daily code? DeepSeek. | When to use / DeepSeek | The parcels drop into DeepSeek's tube, its list fills up. |
| 07 | 21.5 | Anything that has to move? Claude. It drew this diver in pure code, no video AI. | When to use / Claude | The proof is on screen: line art turns into the finished diver, who wakes up and waves. |
| 08 | 26.5 | My rule: start cheap, and switch when it has to move. | Start cheap. / Then switch. | Both tubes light up with their full lists. This is the frame to screenshot. |
| 09 | 30.1 | Want your own split? My counter is free on GitHub. | Count your / own split | The repo card pops up, the command is typed and prints the split. |
| 10 | 33.5 | Run it and post yours. Mine? | Post your split / in the comments | The scale swings back to where the episode starts. |

The last line runs straight into the first: "Run it and post yours. Mine? / DeepSeek did ninety-three percent of my work."

## Call to action

1. Run the counter: `npx github:TomStoryAI/agent-tools` (Node only, no clone, nothing leaves the computer).
2. Post the split in the comments.

The repo is public since 2026-12-23. Its link goes into the description and the pinned comment.

## Evidence

| | DeepSeek | Claude Opus 5.6 |
|---|---|---|
| Answers | 14,275 (93 %) | 993 (7 %) |
| Price at API list prices | $34.08 (17 %) | $163.49 (83 %) |
| Price per answer | $0.0024 | $0.1646 (69 times) |
| Output tokens | 15.6 M | 1.9 M |

- Counted with the tool in https://github.com/TomStoryAI/agent-tools from the owner's local Claude Code history, December 7 to 23, 2026. Result: `work/evidence/model-usage.json`, totals per model and day, no prompts and no project names. The owner asked for the personal angle.
- "Work" means answers, not hours or value. An answer is one reply of the model; one task takes many.
- DeepSeek is 12,980 answers from V4.1 Flash and 1,295 from V4 Pro. Its peak hours count double, as on its price page. Two answers from Claude Haiku are left out.
- List prices, not an invoice. The nine-run test of episode 001 is not included.
- Writing, docs, daily code: DeepSeek made all 415 edits of script files and 3,815 of 4,051 edits of other files outside the scene code in this repo's sessions (`work/evidence/file-edits.json`).
- The diver: every scene is React and SVG code written by Opus 5.6 and rendered with Remotion; no image or video model. 3D scenes: the Blender scenes of the kids' series were written by Opus 5.6.
- **Limit:** no head-to-head test. The models got different jobs. That Claude animates better is one person's experience, so the screen says "My rule, not a benchmark".

## Notes

- Look: `content/bible/look.md` (Deep Dive).
- Voice: Marcus (`content/voice.md`).
- Sound: four quiet, matching sounds and the music, nothing funny (human, 2026-12-23), see `work/audio/sfx/SOURCES.md`.
- Captions: exact word times from ElevenLabs, moved to the processed voice track.
- Final length: 36.9 s. The owner releases it.

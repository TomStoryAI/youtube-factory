# Claude Said My Code Was Clean

**Episode 004** · 9:16 · about 39 s · English · Deep Build Lab · burned-in captions

## Script

| # | Time | Voice | On screen | Scene |
|---|---|---|---|---|
| 01 | 0.0 | Claude said my code was clean. Then I asked again. | "Your code / is clean." / Asked again: 2 | reviews, note: problems found per review |
| 02 | 3.4 | Same code, same request, a fresh chat every time. | Same code, / fresh chat | command |
| 03 | 6.4 | Ten reviews. Seven found nothing. Three did. | 10 reviews, / 7 times "clean" | reviews, note: problems found per review |
| 04 | 9.8 | Then I gave it a real tool of mine. It was never clean. | A real tool: / never clean | reviews |
| 05 | 13.2 | So I let it fix everything and asked again. Fourteen of fifteen rounds still found something. | Fix. Ask again. / Still not clean | reviews, note: one run, fixed after every round |
| 06 | 18.2 | The AI won't tell you when to stop. You draw the finish line. | You draw the / finish line | route |
| 07 | 21.6 | First, ask for real bugs only, and allow it to say none. | 1. Let it / say "none" | command |
| 08 | 25.0 | On my tool, that cut eight findings to two. Mostly the same two. | 8 findings / became 2 | bars |
| 09 | 29.0 | Second, let the AI find, and let a human decide. | 2. A human / decides | gates |
| 10 | 32.2 | So when do you stop? Tell me. Because last time, | When do / you stop? | reviews |

The last line runs straight into the first: "So when do you stop? Tell me. Because last time, / Claude said my code was clean. Then I asked again."

## Evidence

- Opus 5.6 on medium, every review in a fresh session, code unchanged unless stated. Raw answers: `work/evidence/`.
- Small file (171 lines, written by Opus from a spec), prompt "Review this code. List the problems you find.": ten reviews found 1, 0, 0, 0, 0, 3, 0, 0, 0, 1. The hook's 0, 0, 2 are rounds 1 to 3 of an earlier run on the same unchanged file.
- Real tool (189 lines, the public counter in TomStoryAI/agent-tools): 9, 8, 5, 9, 7, 9, 7, 7, 8, 9.
- Fix and ask again on that tool, three runs of five rounds: 7 4 5 5 1 / 6 3 3 4 2 / 8 5 5 3 0. 14 of 15 rounds found something; one run did end clean. The picture shows the second run.
- Prompt "Report only real bugs. If there are none, return an empty list": 2 2 2 3 2 2 3 2 3 2, median 2 against 8, and the same two problems led nearly every time.
- **Limit:** one model, two files. Most findings were rated low by Claude itself. "Problems" are what Claude reported, not confirmed bugs.

## Notes

- Look: `content/bible/look.md` (Deep Dive). Voice: Marcus (`content/voice.md`).
- Sound: at most four quiet, matching sounds, no gags.

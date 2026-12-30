# We Attacked Our Own AI Agent

**Episode 011** · 9:16 · about 34 s (92 words) · English · Deep Build Lab · waits for the owner's yes to script and look

**Part of the factory story:** where our own safety did not help.

**The one message:** a rule protects nothing if the send code never calls it. **To copy:** test the button, not the rule.

## Script, second version

| # | Time | Voice | On screen | Picture |
|---|---|---|---|---|
| 01 | 0.0 | This AI agent answers our YouTube comments. So we attacked it. | We attacked / our own AI agent | The robot answers a comment while red cards close in, then they hit |
| 02 | 4.0 | We pushed nine bad replies into our send code. Links, a phone number, an advert. | 9 bad replies / as a test | Nine red cards, then three examples |
| 03 | 9.4 | It blocked none of them. | Blocked: / 0 of 9 | The cards run through under "0 / 9 blocked" |
| 04 | 11.3 | We had safety rules. Our send code never called them. | The rules / were never used | The safety rules hang there with a loose plug, the Send button far away |
| 05 | 15.0 | So now the AI gets one comment. No tools, no files, no logins. | It can only / write text | The robot in a glass box; tools, files and logins are crossed out |
| 06 | 19.7 | Code checks every reply twice. Then a human clicks send. | 2 checks, / 1 human click | Two checks turn green, the human presses Send |
| 07 | 23.4 | Then we tried to trick it six times. No bad reply came out. | 6 tricks. / 0 bad replies | Six tricks bounce off the glass |
| 08 | 28.1 | So test the button people click, not the rule you wrote. | Test the button, / not the rule | What to test, repo name below |
| 09 | 32.1 | And that matters, because | We attacked / our own AI agent | The red cards close in again, straight into the first picture |

The last line runs straight into the first: "And that matters, because / This AI agent answers our YouTube comments. So we attacked it."

Times are estimates until the voice is recorded. The human is the diver in white, the agent is the robot.

## Why a second version

The owner on 2026-12-30: the hook must say what we are truly building. The first version opened with numbers nobody could place.

## Evidence

- 0 of 9: nine bad replies through the real functions on 2026-12-29, before the repair. Nothing was posted. The examples on screen are made up.
- "We had safety rules": `tools/comments/rules.mjs`, used only by a helper that was switched off. They were not perfect either: they caught 3 of the 9. That is in the description.
- Now: one comment per call, no tools, files or logins, the same rules for the draft and before sending, one click per reply (ADR-0010).
- Six tricks, none got a draft: one round with Haiku on 2026-12-29 with invented comments. **One round is no proof**, so the film never says "safe".
- The gap was closed on `main` (6f5ecd7) before this film was written.

## Council, 2026-12-30

Taken: "send code" instead of "send button" and "blocked none" (both), no trick card before the nine replies, because they are two different tests (Gemini). Rejected: calling line 2 a cold open with nine cards at once, because the first picture must show what we build.

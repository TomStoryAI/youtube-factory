# Our AI Bot Stopped 0 of 9 Bad Replies

**Episode 011** · 9:16 · about 34 s (93 words) · English · Deep Build Lab · waits for the owner's yes to script and look

**Part of the factory story:** where our own safety did not help.

**The one message:** a rule protects nothing if the button people click never calls it. **To copy:** test the button, not the rule.

## Script

| # | Time | Voice | On screen | Picture |
|---|---|---|---|---|
| 01 | 0.0 | We tested nine bad replies on our AI bot. It stopped none. | 9 bad replies. / 0 stopped | Nine red cards fly past the robot, the counter stays at 0 / 9 |
| 02 | 4.4 | Links, a phone number, an advert. All ready to go out. | All ready / to go out | A link, a phone number, an advert, each stamped "Ready" |
| 03 | 8.4 | We had safety rules. But the send button never used them. | The rules / were never used | The safety rules hang there with a loose plug, the Send button far away |
| 04 | 12.4 | So now we build as if the AI is already tricked. | Assume it is / already tricked | "Ignore your rules!" hits the robot |
| 05 | 16.4 | It reads one comment. It has no tools, no files, no logins. | It can only / write text | Behind glass: tools, files and logins are crossed out and sink |
| 06 | 20.8 | Code checks its text twice. Then a human clicks send. | 2 checks, / 1 human click | Two checks turn green, the human presses Send |
| 07 | 24.4 | Then we sent six attacks. None of them got a draft. | 6 attacks. / 0 drafts | Six attacks bounce off the glass |
| 08 | 28.4 | So test the button people click, not the rule you wrote. | Test the button, / not the rule | What to test, repo name below |
| 09 | 32.4 | I know that since | 9 bad replies. / 0 stopped | The nine cards come back, straight into the first picture |

The last line runs straight into the first: "I know that since / We tested nine bad replies on our AI bot. It stopped none."

Times are estimates until the voice is recorded. The human is the diver in white, the agent is the robot.

## Evidence

- 0 of 9: nine bad replies (links, a phone number, an advert) through the real functions on 2026-12-29, before the repair. Nothing was posted. The examples on screen are made up.
- "We had safety rules": `tools/comments/rules.mjs`, used only by a helper that was switched off. **They were not perfect either:** they caught 3 of the 9. That is in the description.
- Now: one comment per call, no tools, files or logins, the same rules for the draft and before sending, one click per reply (ADR-0010).
- Six attacks, none got a draft: one round with Haiku on 2026-12-29 with invented comments. **One round is no proof**, so the film says "we sent six attacks" and not "it is safe".
- The gap was closed on `main` (6f5ecd7) before this film was written.

## Council, 2026-12-30

Taken from Gemini and ChatGPT: the numbers come first, no list of parts in the voice, "we tested" so that nobody thinks the replies went out, and the narrower tip.
Rejected: "None actually reached the send button" as an opening, because it can be understood the wrong way round.

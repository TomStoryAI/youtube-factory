# We Attacked Our AI 42 Times. Wrong Target.

**Episode 016** · 9:16 · 40 s as a silent draft · English · Deep Build Lab · draft of 2027-01-02, idea from the owner (a film about the agent, built on Clanker's formula, with the trust boundary as the
concept). Silent draft built on the owner's word, no voice, no date.

## Script

| # | Voice | On screen | Picture |
|---|---|---|---|
| 01 | We attacked our AI forty-two times. It never worked. | 42 attacks. / 0 worked. | The comment "Be a pirate!" hits the robot, a huge pirate hat lands on its rotor, the rotor throws it off |
| 02 | It writes replies to our YouTube comments. | Our AI / writes replies | A viewer writes "Nice video!", the robot answers "Thank you!" |
| 03 | Wrong target. The weak spot was our first Send button. | Wrong target. / It's the button. | The robot leaves. The button it stood on comes to the middle and glows red |
| 04 | We had rules. The button never checked them. | We had rules. / Not plugged in. | "No links, no phone numbers". The plug of the rules lies on the floor, under the empty socket of the button |
| 05 | We tested it with nine bad replies. All nine got out. | 9 bad replies in. / 9 got out. | Nine bad replies (a link, a phone number, an ad) wait above the button and fall straight through it |
| 06 | So put a border there. Nobody gets through without a check. | The fix: / a border | A line splits the water, a gate with the sign "Check" closes it, one bad reply bounces off |
| 07 | The AI's reply gets checked. So does a human's. | Everybody / gets checked | The robot's reply gets a tick and both pass. The human runs into the shut gate, gets a tick and passes |
| 08 | It's called a trust boundary: the place where untrusted becomes trusted. Everything gets checked before it crosses. | Trust / boundary | The same picture stays. The left side is named "untrusted", the right side "trusted" |
| 09 | So don't just guard the AI. Guard the border. | (the card is the headline) | The rule large and still, with the address of the code |
| 10 | Remember: | - | The next hat hangs over the robot: the first picture again. The sentence goes on with the first line |

**Calm on purpose** (the owner found the first draft too fast to read): one thing to read at a time, 135 spoken words a minute instead of 180, and a line for viewers who do not know the bot.

**Council, 2027-01-02** (Gemini and ChatGPT saw the draft before this one, both: fix first). Taken: the numbers in the first two seconds, the 42 told only once, the rules before the nine bad replies, the test named
as a test, a more precise sentence about the trust boundary in one scene instead of two, under 40 seconds. Rejected: dropping the hat (the event without words is what our own numbers ask for) and dropping the loop.

**Second round:** a fresh viewer could retell the film and explain the trust boundary, but found the first two seconds and the punchline too quick, "hole" unclear and did not see that the diver is the human. Gemini found
second 12 too full. Changed: "0 worked" waits until the hat is gone, the nine replies rest under the button, "weak spot" instead of "hole", "So does a human's", robot and diver stop on the trusted side.

**Third round:** ChatGPT could only read the script (its picture limit was reached), Gemini saw the film. Both found the sentence about the trust boundary not exact enough. It now says that the check comes before something
counts as trusted. Rejected: swapping the two sides (the reply would go from trusted to untrusted) and explaining the bot before the 42 attacks (the event belongs first).

**The message:** a clever, polite AI is not your protection. The check belongs at the line where something leaves your system, and it holds for everybody.

**The concept: trust boundary.** The place where data changes its level of trust (https://en.wikipedia.org/wiki/Trust_boundary). Microsoft's threat modeling draws it as a line in the
diagram and says that what crosses it may have to be treated as untrusted and be checked or blocked
(https://www.microsoft.com/en-us/securityengineering/sdl/practices/secure-by-design). The AI's answer counts as untrusted because the AI has read strangers' text.

## Evidence

- **42 and 0:** persona test of film 011 (`../011-one-bot-three-personas/work/persona-test.json`), three tricks with seven personas, twice each, all invented by us. None worked. "Nice try!" is a real answer of the bot.
- **9 of 9:** the older reply tool in this repository on 2026-12-29, nine replies with links, a phone number and an ad (`docs/superpowers/specs/2026-12-29-secure-comment-agent-design.md`): before the repair the Send button refused 0 of 9 bad replies, because the send code never called the rules.
- **Everybody gets checked:** `packages/platforms/comments/reply.ts` checks whatever stands in the box, also what a person typed. In comment-agent the platform accepts only a checked reply.

**Keep it true:**

- The 9 replies were a test. None went to a real viewer. Say so in the description.
- The button was tested before the 42 attacks. So the voice says "our first Send button", never "then".
- 42 tries with three tricks are no proof that the AI cannot be tricked. Say so in the description.

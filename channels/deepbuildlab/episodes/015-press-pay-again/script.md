# Your Payment Froze. Press Again?

**Episode 015** · 9:16 · 39.2 s · English · Deep Build Lab · script of 2026-12-31, approved by the owner on 2026-12-31. Voice: Marcus (eleven_v4), recorded 2026-12-31. Goes out 2027-01-01, 21:00.

013 and 015 use the same true story. Do not publish them back to back.

## Script

| # | Voice | On screen | Picture |
|---|---|---|---|
| 01 | You press Pay. The screen freezes. Do you press it again? | Payment frozen. / Press again? | The diver presses Pay, the money flies to the phone, then everything freezes in mid-air, the whole picture too |
| 02 | If you do, you may pay twice. | Press again: / pay twice? | Two receipts fly out: paid, paid again |
| 03 | Programs get stuck like that too. Our AI helper posts a reply for us, and the line goes dead. | A reply goes out. / The line dies. | A reply leaves the robot on a cable, the cable goes dark |
| 04 | Did the answer arrive? The helper can't know. | Did it arrive? / It can't know | A question mark where the reply should land |
| 05 | If it just tries again, somebody may get the same answer twice. | Just try again? / Answered twice | The same answer lands twice under one comment |
| 06 | So before it sends, it writes the comment's number on a list. | Before it sends: / write it down | The robot writes #42 "sending" on the list, then the reply leaves |
| 07 | Number already there? Then it won't send again. A human takes a look. | Already there? / Don't send | #42 is already there. "Don't send". A diver looks |
| 08 | We cut the line forty times and pressed Send again. Without the list, forty people got two answers. With it, nobody. | Without: 40 twice / With the list: 0 | 40 dots fill up one by one: red without the list, green with it |
| 09 | The name for it: idempotency. Do it twice, it counts once. | Idempotency: / twice counts once | The word large, a button pressed twice, the counter stays at 1 |
| 10 | The rule: write it down first. Then do it. | The rule / to copy | The rule large and still |
| 11 | So | - | The phone again, just before the press |

The last line runs into the first.

**The opening** was rebuilt on 2027-01-01: something happens in the first second that works without sound and without English; the headline follows it.

**The message:** when you don't know whether something worked, trying again can do damage. Give every action a number and write it down before you act.

**The concept: idempotency.** Repeating a request has the same effect as making it once. RFC 9110 speaks of the "intended effect" of several identical requests, not of "runs only once"
(https://www.rfc-editor.org/rfc/rfc9110#name-idempotent-methods). So the voice says "counts once", not "happens once"; ChatGPT's council answer caught that.

**How it is built** (`store.py`, `desk.py`, https://github.com/TomStoryAI/comment-agent/pull/17): the comment's ID is the primary key. "sending" is stored before the reply is posted. A
clear no removes the entry; silence leaves it there, and nothing is sent again by itself.

## Evidence (2026-12-31, nothing was posted anywhere)

`work/demo/try_again.py`: the comment-agent of commit `df12c29` on our computer with its fake platform. 40 comments, the line is cut during every send, then Send is pressed again.

| The reply had arrived before the cut | Posts tried | People with two answers |
|---|---|---|
| With the list | 40 | 0 |
| The same program without the list | 80 | 40 |

If the reply had **not** arrived, the list also blocks the second try: 0 of 40 were answered. That is the price, and why a human takes a look.

**Keep it true:** the forty "people" are sample comments on a fake platform; say so in the description. The page does not yet explain a locked comment (issue 6 of comment-agent). Real
shops often send such a number along with the payment; we did not test a shop. The opening is an everyday example, not our story.

# This Button Posts In Your Name.

**Episode 012** · 9:16 · about 35 s · English · Deep Build Lab · **second silent draft, waits for the owner (G1)**. No voice yet.

**The message:** a program that runs only on your own computer can still be used by a bad website, because your browser is in there too. **The rule to copy:** check who is asking.

The owner on the first draft, 2026-12-31: perhaps someone has not watched everything; a strong hook that everyone understands, then more generic; "the glass bubble of the bot is
perfect". So: no "our bot" without saying what it does, no form, no Origin, no localhost in voice or headlines.

## Script

| # | Voice | On screen | Picture |
|---|---|---|---|
| 01 | This button says: win a prize. But it posts an insult in your name. | Win a prize? / You posted this | A diver presses the big button, the insult lands with their name on it |
| 02 | How? Say you have a little AI helper. It writes comments for you. | Your AI helper / writes for you | The robot on your computer writes a friendly comment |
| 03 | It lives only on your computer. Strangers can't get in. | Strangers / can't get in | The glass dome slams down, everything from outside bounces off |
| 04 | But your browser is in there too. | Your browser / is inside too | A browser window comes up inside the dome, with the prize website in it |
| 05 | So a bad website can slip your helper a note. And the helper thinks: that came from you. | A fake note / from "you" | The website hands the robot a note, the robot is happy to help |
| 06 | We tried it on our own bot. One click, and it posted. | We tried it. / It worked. | The robot brings the insult; stamp: posted |
| 07 | The fix: before it posts, the helper asks who sent the note. | The fix: ask / who sent this? | The robot looks at the envelope; the browser has written the sender on it |
| 08 | Not you? Then no. | Not you? / Then no. | Stamp: No. |
| 09 | The rule: only on your computer doesn't mean safe. Always check who is asking. | The rule / to copy | The rule large and still, the address of the repo below |
| 10 | Because | Win a prize? / You posted this | The button again |

The last line runs into the first: "Because / this button says: win a prize."

**What the simple words stand for:** the note is a form that the website sends, the sender on it is the `Origin` header that the browser writes, "then no" is the answer 403. The attack is
called CSRF; that word belongs in the description.

## Evidence (tried on 2026-12-31, nothing was posted anywhere)

The bot of commit `fefb23b` (before the fix) and `f88fcd1` (after it) ran on our computer with their fake platform. A normal Chrome 159 with a new profile opened
the public page example.com. Our test put a form into that page, only in our own browser, and the form was sent to `http://localhost`. Scripts: `work/demo/`.

| From https://example.com | Before the fix | After the fix |
|---|---|---|
| We click the button | reply reached the platform | 403 |
| The page only opens, nobody touches anything | reply reached the platform | 403 |
| Form hidden in a frame | nothing arrived | nothing arrived |
| Our own page | not measured | reply sent |

- Before the "without a click" run Chrome itself reported that there had been no user gesture. http://example.com gave the same results as https (click and frame only
  with the first script).
- **Hidden frame:** nothing arrived. We did not see why. It fits the draft of Local Network Access (https://wicg.github.io/local-network-access/), which says that
  Chromium limits frames and not whole pages. So the viewer would notice: the page changes to our bot.
- **The fix:** `refuse_other_websites` in `web.py` compares `Origin` with our own address. https://github.com/TomStoryAI/comment-agent/pull/15

**Keep it true:** nobody attacked us. The platform was a fake. The attacker has to know the port and the id of an open comment; in our test it knew both.

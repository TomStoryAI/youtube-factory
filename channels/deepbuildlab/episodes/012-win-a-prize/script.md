# One Click On A Website. Our Bot Posted It.

**Episode 012** · 9:16 · about 31 s · English · Deep Build Lab · **silent draft, waits for the owner (G1)**. No voice yet.

**The message:** our bot runs only on our own computer, and a website could still make it post. **The rule to copy:** local is not private. Check who sent it.

## Script

| # | Voice | On screen | Picture |
|---|---|---|---|
| 01 | Win a prize? One click, and our bot posts an insult in our name. | One click / our bot posted it | A diver presses the big button; our own robot brings the insult |
| 02 | But the bot runs only on our computer. Nobody outside can reach it. | Runs only on / our computer | The robot sits under a glass dome, everything from outside bounces off |
| 03 | Except your browser. It's already inside. | Your browser / is inside | A browser window comes up inside the dome |
| 04 | Any website you open can send our bot a form. The bot thought it was us. | The bot thought / it was us | The website's form goes to the robot: "Yes, boss!" |
| 05 | We tried it from a public page. It worked. Even without a click. | Even without / a click | What we saw: click posted, open posted, hidden frame no post |
| 06 | The fix: the browser writes the sender on every form. A website can't fake it. | The browser / signs it | The browser writes "Origin" on the letter; the website cannot change it |
| 07 | Not from our page? Refused. | Not our page? / Refused | A stamp: refused, 403 |
| 08 | The rule: local is not private. Check who sent it. | The rule / to copy | The rule large and still, the address of the repo below |
| 09 | Still want to | One click / our bot posted it | The button again |

The last line runs into the first: "Still want to / win a prize?"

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

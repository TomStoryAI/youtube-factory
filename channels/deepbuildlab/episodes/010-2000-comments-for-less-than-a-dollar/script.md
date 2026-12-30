# Our Support Bot: 2,000 Comments for Less Than $1

**Episode 010** · 9:16 · about 28 s (76 words) · English · Deep Build Lab · waits for the owner's yes to script and look

**The one message:** our support bot is cheap and safe because it is divided into four parts, and only one of them is AI.
**To copy:** use AI for one step, not for all of them.

## Script, third version

| # | Time | Voice | On screen | Picture |
|---|---|---|---|---|
| 01 | 0.0 | Our support bot can handle two thousand comments for less than a dollar. | 2,000 comments / for less than $1 | The whole machine at work: comments fall through four stations and go back up as replies |
| 02 | 4.7 | It plugs into YouTube, TikTok and Instagram. | Plugs into / all three | Each platform jumps forward when it is named |
| 03 | 7.3 | Four parts. Only one is AI. | Four parts / Only one is AI | The stations light up, then only station 2 |
| 04 | 9.6 | Code collects the open comments. | 1. Collect / Plain code | One comment from each platform arrives |
| 05 | 11.5 | A small model gets one comment and drafts one reply. No tools, no logins. | 2. Write / The only AI | The robot types a reply; "No tools", "No logins" |
| 06 | 16.5 | Then code checks the draft. Links, phone numbers, hidden text: blocked. | 3. Check / Plain code | Three bad samples get a cross, our reply gets a tick |
| 07 | 20.6 | A human reads it and clicks send. | 4. Send / A human | The diver presses Send, the reply flies up |
| 08 | 23.2 | So use AI for one step, not for all of them. | Use AI for / one step | Back to the whole machine; three stations fade, one shines |
| 09 | 27.2 | That's how | 2,000 comments / for less than $1 | The first picture again |

The last line runs straight into the first: "That's how / our support bot can handle two thousand comments for less than a dollar."

Times are estimates until the voice is recorded.

## Why a third version

The owner on 2026-12-30: the drafts told stories about our mistakes, nobody saw what the bot does. The angle is the pipeline: cheap, divided into
components, a human in the loop, a model only for a quick suggestion, three platforms. It should show how well we build.
Film 011 ("We attacked our own AI agent") is dropped; it stands in git, commit 7c2f1b4.

## Evidence

- **Cost:** measured on 2026-12-30 with the real code, the persona of this channel and twelve invented comments: $0.0041 at API prices, so about
  $0.68 for 2,000. It is a projection, and the measurement stands in the picture. It covers the model only, not the computer.
- **"Handle", not "answer":** of the twelve, six got a draft, three went to the owner, two drafts were refused by the check, one was not worth a reply.
- **Four parts:** collect `packages/platforms/stats/comments.ts`, write `comments/haiku.ts`, check `tools/comments/rules.mjs`, send `comments/reply.ts`.
- **No tools, no logins:** `closedArgs` and `closedEnv` in `comments/haiku.ts`. One call per comment.
- **Check:** the same rules run on the draft and again when the human clicks.
- **Three platforms:** the code for all three exists. The bot has sent real replies on YouTube only; on Instagram it was stopped before "Post", TikTok's
  reply box is untested. Try both once before the upload, otherwise line 2 promises more than we have seen.
- The comments on screen are invented. The reply is the start of the bot's real answer to that question.

## Council, 2026-12-30

Taken: "no tools, no logins" as the real engineering (both), no "part one, part two" in the voice (Gemini), the measurement in the picture (both).
Rejected: "That's the architecture" as the last line (ChatGPT), because it breaks the loop.

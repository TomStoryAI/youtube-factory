# Claude Code Reads 34,000 Tokens Before You Type

**Episode 003** · 9:16 · about 36 s · English · Deep Build Lab · burned-in captions

## Script

| # | Time | Voice | On screen | Scene |
|---|---|---|---|---|
| 01 | 0.0 | Claude Code reads thirty-four thousand tokens before you type. | 34,000 tokens / before you type | cargo |
| 02 | 3.3 | I sent it three words: reply with OK. | My prompt: / 3 words | command |
| 03 | 6.0 | Nineteen thousand of that is Claude Code itself. | 19,000 is / Claude Code | cargo |
| 04 | 8.8 | The other fifteen thousand came with my setup. | 15,000 came / with my setup | cargo |
| 05 | 11.6 | The biggest part: five plugins, almost eight thousand tokens. | 5 plugins: / almost 8,000 | bars |
| 06 | 15.0 | They bring eighty-seven skills. My three words needed none. | 87 skills / on board. Used: 0 | balance |
| 07 | 18.5 | Your context isn't full. But every new chat starts with that load. | Not full. / But every chat | cargo, note: about 9% of my context window |
| 08 | 22.1 | So type slash context, and see what's on board. | 1. See what / is on board | command |
| 09 | 24.9 | Then switch off the plugins this project doesn't need. | 2. Drop what you / don't need | cargo, note: type /plugin |
| 10 | 27.9 | Without them, mine starts twenty-three percent lighter. | 23% lighter / from the start | bars |
| 11 | 30.9 | What's your number? Post it. And remember: | Post your / number | cargo |

The last line runs straight into the first: "What's your number? Post it. And remember: / Claude Code reads thirty-four thousand tokens before you type."

## Evidence

- One message, "Reply with OK", in an empty folder, Claude Code 2.1.358 with Opus 5.6. Tokens = input + cache written + cache read of that first message. Raw numbers: `work/evidence/context.json`.
- With my setup 34,481, without any add-ons 19,415 (three runs).
- **Two states:** with my setup 4 of 7 runs gave 34,481 and 3 gave 44,811. The extra 10,330 is the tool list of the ElevenLabs plugin; it is only there when its server connects before the first message. Without that plugin 6 of 6 runs gave 34,118; with only that plugin 32,828 (5 runs) or 43,158 (1 run). The video uses the low state, so its numbers are a minimum. The description says so.
- Without the five plugins 26,657 (7,824 less, 23 %). Without user settings, plugins included, 22,880. Three runs each, low state. Differences: plugins 7,824; other settings and my own skills 3,777; connectors and built-in skills 3,465.
- 87 skills = skills the five plugins list in `/context`.
- **Limit:** one person's setup. 34,000 tokens are about 9 % of the 400,000 window `/context` showed, so the video says "not full". Cached tokens are cheap; no cost claim is made.

## Notes

- Look: `content/bible/look.md` (Deep Dive). Voice: Marcus (`content/voice.md`).
- Sound: at most four quiet, matching sounds, no gags.

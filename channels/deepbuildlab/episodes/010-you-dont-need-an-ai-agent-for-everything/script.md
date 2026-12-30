# You Don't Need an AI Agent for Everything

**Episode 010** · 9:16 · about 29 s (80 words) · English · Deep Build Lab · waits for the owner's yes to script and look

**Part of the factory story:** pragmatism and overengineering.

**The one message:** you do not need an agent for everything. **To copy:** ask what you already have before you build one.

## Script, second version

| # | Time | Voice | On screen | Picture |
|---|---|---|---|---|
| 01 | 0.0 | We built an AI agent that answers YouTube comments. | AI agent answers / YouTube comments | A comment, the robot types the answer, the diver presses Send |
| 02 | 3.3 | But you don't need an agent for everything. | Not everything / needs an agent | Robots drop in until the screen is full |
| 03 | 6.3 | Claude's first plan: four programs and a database. For one open comment. | 4 programs / for 1 comment | Four programs and a database crash down around one comment |
| 04 | 10.6 | I asked about adding Docker. Claude said yes. | Docker too? / "Yes" | Docker swallows everything; the real answer below |
| 05 | 13.6 | So I typed: stop agreeing with me. Claude answered: I overbuilt this. | Stop agreeing / with me | The human types the real words, the container sinks, the robot admits it |
| 06 | 17.9 | Now the AI writes a reply, and a human clicks send. On a page we already had. | AI writes. / A human sends | Our dashboard: the robot writes, the human clicks; stamp "We already had it" |
| 07 | 24.1 | Before you build an agent, ask: what do we already have? | What do we / already have? | The question to copy, repo name below |
| 08 | 28.1 | And that's how | AI agent answers / YouTube comments | The comment comes back, straight into the first picture |

The last line runs straight into the first: "And that's how / We built an AI agent that answers YouTube comments."

Times are estimates until the voice is recorded. The human is the diver in white, the agent is the robot.

## Why a second version

The owner on 2026-12-30: the hook must say what we are truly building. The first version opened with numbers nobody could place.

## Evidence

- **"An AI agent that answers":** the AI writes the reply, a human sends it. The first picture shows both, so the line does not promise an automatic bot.
- Quotes: our chat of 2026-12-29 ("Yes, I'd run it in Docker.", "STOP AGREEING WITH ME …", "I overbuilt this. I designed four programs, a database and Docker for a channel that had one open comment today.").
- Four programs: collector, writer, poster, dashboard. The dashboard existed. Nothing else of the plan was built.
- What was built instead: ADR-0010, commit 6f5ecd7. The comment and the answer on screen are invented.

## Council, 2026-12-30

Taken: show Claude agreeing before "stop agreeing with me" (both), show the human click (ChatGPT). Rejected: dropping "you don't need an agent for everything" as a cliché (Gemini), because it is the message and the owner's wording.

# My Agents Built 7 Channels in 5 Days

**Episode 008** · 9:16 · about 35 s (100 words) · English · Deep Build Lab · burned-in captions

**Part of the factory story:** where agentic engineering helped.

**The one message:** agents forget, the repo remembers. **To copy:** if your agent makes the same mistake twice, put it in the repo, not in the prompt.

## Script

| # | Time | Voice | On screen | Picture |
|---|---|---|---|---|
| 01 | 0.0 | My agents built seven YouTube channels in five days. | 7 channels / in 5 days | Seven screens light up one after the other, a day counter runs from 1 to 5 |
| 02 | 3.2 | Before that, it was a mess. Channel two was a copy of channel one, and they drifted apart. | Copy. Paste. / Drift | Rewind. Two equal boats side by side, the rope tears, they drift apart |
| 03 | 9.5 | And every new chat learned the same lessons from zero. | New chat. / Same mistake | A new diver jumps in and hits the same rock, then the next one, then the next one |
| 04 | 13.0 | So we rebuilt the factory. One engine, one command for a new channel. | One engine. / One command | The two boats are lifted onto one shared engine, `npm run channel:new` is typed |
| 05 | 17.5 | And a memory: a wiki, right in the repo. | A memory / in the repo | The rock gets a sign. The sign becomes a page in a folder |
| 06 | 20.7 | The agent reads the page it needs, and writes back what it learned. | Read. Work. / Write back | A diver reads the sign, swims around the rock and hangs up a sign of its own |
| 07 | 25.3 | My favorite entry: never use burp sounds again. | "Never burp / again" | The real entry from our wiki, very serious. The diver holds a hand over the visor. No burp is heard |
| 08 | 28.1 | So if your agent makes the same mistake twice, don't fix the prompt. Put it in the repo. | Twice? / Put it in the repo | The rule stands large enough for a screenshot, the repo name small below |
| 09 | 34.4 | That's how | 7 channels / in 5 days | The signs light up the way, the first screen goes on again |

The last line runs straight into the first: "That's how / My agents built seven YouTube channels in five days."

Times are estimates at 171 words per minute until the voice is recorded.

## Evidence

- First commit of each channel folder: renderbots 12-23, stupidwhatif 12-24, claythieves, papermishap and unfoldedwrong 12-25,
  lastonerunning 12-26, brainrotonion 12-27. Seven channels, five days.
- The mess: "its src is a drifted copy of pumper-papst/src" (`docs/superpowers/specs/2026-12-21-monorepo-restructure-design.md`),
  "a security fix [...] had to be repeated per copy" (ADR-0001).
- "Agents were re-deriving the same YouTube lessons [...] in every session" (ADR-0004).
- The rebuild: 2026-12-21 and 22. One repo, `packages/pipeline`, `npm run channel:new`, wiki with index and check.
- The burp: `docs/wiki/schnitt-und-ton.md`, "nie Körpergeräusche wie Rülpsen oder Schlucken". Our wiki is in German, the film shows a translation.
- **Limits:** "built" means the channel and its films, not success: two of the seven were stopped or changed within days. Humans made the
  accounts and decided. The five days also had stronger tools than the first week, so the wiki is not the only cause.

## Notes

- Format: `docs/wiki/format-factory-story.md`. Look: `content/bible/look.md`, soft GSAP film as in 005 and 006.
- Voice: Marcus (`content/voice.md`), not recorded yet. Sound: at most four quiet, matching sounds, no gags.

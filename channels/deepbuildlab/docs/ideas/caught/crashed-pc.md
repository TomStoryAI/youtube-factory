# Claude Crashed My PC. Every Limit Worked.

**Parked idea, 2026-12-29** · 9:16 · about 33 s (93 words) · English · Deep Build Lab · burned-in captions

**The one message:** a limit per task is no limit for the computer. **To copy:** turn the one rule that must never break into a hook.

## Script

| # | Time | Voice | On screen | Picture |
|---|---|---|---|---|
| 01 | 0.0 | Claude crashed my whole computer. Every limit worked. | Claude crashed / my PC | A screen full of render windows, every one with a green "limit OK" tick. The picture is already flickering |
| 02 | 2.8 | One Claude window starts a render. Then another. Then another. | Then another. / Then another | Windows pop up and stack, a memory bar climbs with each one |
| 03 | 6.3 | A dozen 3D renders. One graphics card. Black screen. | 12 renders, / 1 card | The bar bursts. Hard cut to black, one second of silence, only a cursor |
| 04 | 9.5 | Each command had a limit of six. Nobody counted them together. | 6 per command. / Total: nobody | The black screen fills with the boxes again, each with "max 6" on it. A big sum appears above them: 12 |
| 05 | 13.3 | Now the whole computer has one line. Two at a time. | One line / for everyone | All boxes line up in front of one gate, the diver lets two through |
| 06 | 17.2 | And before every command, a small script checks. That's a hook. | A hook checks / first | A command swims past a scanner |
| 07 | 21.1 | Render directly? Blocked. And it tells Claude the right way. | Blocked, / with a reason | One box tries to swim around the gate and bounces off. The real message of the hook appears |
| 08 | 24.6 | Pick your one rule that must never break. Tell Claude: make it a hook. | "Make it / a hook" | The prompt is typed, large enough for a screenshot |
| 09 | 29.5 | Mine's free on GitHub. | TomStoryAI / youtube-factory | Card with the repo and the file `render-guard.mjs` |
| 10 | 30.9 | Because I had limits, and | Claude crashed / my PC | The windows start to pop up again, straight into the first picture |

The last line runs straight into the first: "Because I had limits, and / Claude crashed my whole computer. Every limit worked."

Times are estimates at 171 words per minute until the voice is recorded.

## Evidence

- 2026-12-22: black screen, hard reset. Written down in `channels/pysio/docs/wiki/blender-animation.md` and at the top of
  `channels/pysio/tools/blender/guard.py`: "a dozen Blenders at once", "every command had its own limit of six Blenders, but nobody
  counted them together", several Claude sessions side by side.
- "Every limit worked" follows from that note; there is no log of the crash itself. "A dozen" is the note's word, not a count.
- The gate lets two renders run on the whole computer (`HEAVY` in `guard.py`).
- The hook is `.claude/hooks/render-guard.mjs`, a PreToolUse hook on Bash and PowerShell. Tried on 2026-12-29: `blender -b scene.blend`
  is denied with the right command in the message, the way through the guard is allowed.
- **Limit:** the hook reads the command text. It stops the normal ways to start a render, it is no security wall. Do not say "impossible".

## Notes

- Format: "Caught", "Caught" (dropped on 2026-12-29). Look: `content/bible/look.md`, soft GSAP film as in 005 and 006.
- Voice: Marcus (`content/voice.md`), not recorded yet. Sound: at most four quiet, matching sounds, no gags.

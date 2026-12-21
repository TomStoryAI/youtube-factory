# Episode 001 — Your CLAUDE.md is eating your context

**Creative source** · Deep Build Lab · English · 9:16 · target 30 s (25–40 s) · 12 shots + 0.8 s loop-back

## Evidence

- Report: `work/evidence/context-cost.json` (measured 2026-12-21T18:14:36Z, model `deepseek-flash[1m]`, tool `tools/evidence/measure-context.mjs`, method in `work/evidence.md`).
- Numbers used, all from the report:
  - thin `CLAUDE.md`: **149 bytes**; fat `CLAUDE.md` (3 wiki pages inlined): **29,723 bytes** (= 29.7 KB).
  - Input tokens per request: thin **22,364**, fat **38,669**, delta **16,305**.
  - Extra share of the fat request: 16,305 / 38,669 = **42.2 %** → shown as 42 %.
- No other numbers are claimed in the episode. The bar widths in the animated `bars` shots are schematic (not measurements).
- The claim is scoped: "one real run", "same prompt, same model", cost per request in the same CLI/model.

## Hook

- Variants (≤ 8 words):
  1. **Your CLAUDE.md is eating your context.** (6) — chosen
  2. 16,305 tokens for a fat CLAUDE.md. (6)
  3. Give your agent a wiki, not a novel. (8)
- Chosen because it names the file every target viewer already has, frames it as an
  immediate loss ("eating your context"), and the proof is one terminal away. Full brief: `work/hook.md`.

## Beats (12 shots, 30 s incl. 0.8 s loop-back)

| Shot | Time | Scene | Beat | Spoken line | Evidence |
|---|---|---|---|---|---|
| 01 | 0.0–3.0 | hook | Hook + real run terminal | Your CLAUDE.md is eating your context. | 38,669 vs 22,364 tok |
| 02 | 3.0–5.6 | terminal | Proof: raw token cost | One real run added 16,305 input tokens. | deltaInputTokens |
| 03 | 5.6–8.2 | terminal | Proof: file size + 42 % bar | That was a 29.7 KB file. | 29,723 bytes, 42 % |
| 04 | 8.2–10.2 | statement | The tax | Every session starts with the same tax. | every request re-sends |
| 05 | 10.2–12.8 | bars | Why: turns 1–3 re-sent | The model re-reads it on every turn. | mechanism |
| 06 | 12.8–14.8 | statement | No memory | Context is rent. Not storage. | mechanism |
| 07 | 14.8–17.2 | bars | The alternative: wiki on demand | The wiki loads one page, on demand. | design |
| 08 | 17.2–19.8 | file-tree | The move: CLAUDE.md as short map | Keep CLAUDE.md a short map. | real repo pattern |
| 09 | 19.8–21.8 | statement | How-to: short index | One short index. Load deep only when needed. | — |
| 10 | 21.8–24.4 | file-tree | How-to: open one wiki page | Open only the page you need. | 149-byte map |
| 11 | 24.4–26.4 | statement | Payoff | A wiki beats a wall of text. | — |
| 12 | 26.4–30.0 | loop | Loop back (last 0.8 s frozen at frame 0) | So your CLAUDE.md stops eating your context. | — |

## Spoken script (78 words; final in `spoken.md`)

Your CLAUDE.md is eating your context.
One real run added 16,305 input tokens.
That was a 29.7 KB file.
Every session starts with the same tax.
The model re-reads it on every turn.
Context is rent. Not storage.
The wiki loads one page, on demand.
Keep CLAUDE.md a short map.
One short index. Load deep only when needed.
Open only the page you need.
A wiki beats a wall of text.
So your CLAUDE.md stops eating your context.

## Sources

- Own measurement: `work/evidence/context-cost.json` + `work/evidence.md` (method, date, model, prompt, caveat). See `work/sources.md`.
- Mechanism ("stateless model re-sends the whole context on every request"; "CLAUDE.md is loaded into every session"): general LLM API / coding-agent behavior, consistent with the measured delta in the two-run experiment.
- Audio: `content/library/audio/music/SOURCES.md` and `content/library/audio/sfx/SOURCES.md` (ElevenLabs-generated, 2026-12-21).

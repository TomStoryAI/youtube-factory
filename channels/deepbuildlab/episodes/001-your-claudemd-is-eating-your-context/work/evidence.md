# Evidence — Episode 001 context cost

**Measured:** 2026-12-21T18:14:36.421Z
**Tool:** `channels/deepbuildlab/tools/evidence/measure-context.mjs`
**Report:** `work/evidence/context-cost.json`

## Question

What does a fat `CLAUDE.md` cost per request compared with a short repo map that points to
an on-demand wiki?

## Method

Two sandboxes in the OS temp dir (never in the repo), same prompt, same CLI, same model,
one turn each:

```bash
claude -p "Reply with the single word OK." --output-format json --max-turns 1
```

- **thin:** `CLAUDE.md` = 149-byte repo map ("Start at `wiki/index.md`; read only the page
  you need") + `wiki/index.md` + three real wiki pages on disk (`hooks.md`,
  `marketing-100k.md`, `context-und-token-sparen.md`).
- **fat:** the same map plus the full text of those three wiki pages inlined into
  `CLAUDE.md` (29,723 bytes); `wiki/` is also present.
- Model reported by the CLI: `deepseek-flash[1m]`.

## Measured numbers

| Run | `usage.input_tokens` | `CLAUDE.md` size | Wiki pages |
|---|---|---|---|
| thin | 22,364 | 149 bytes | 3 (on disk) |
| fat | 38,669 | 29,723 bytes | 3 (inlined) |
| **delta** | **16,305 tokens per request** | | |

Derived share: 16,305 / 38,669 = 42.2 % of the fat request's input tokens (shown as 42 % in
scene S03). The fat `CLAUDE.md` is 29,723 bytes = 29.7 KB (decimal). The thin map is 149
bytes. Both runs include the same CLI/system prompt baseline; only the `CLAUDE.md` text
differs.

## Caveat

Same prompt, same CLI/model; the delta is the cost of the extra `CLAUDE.md` text per
request. It measures one synthetic one-turn prompt, not a full multi-turn coding session
(where the tax recurs on every request). No demo numbers from the look preview
(`2,140 tok`, `38 %`) were used.

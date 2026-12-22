# Sources — Episode 001

1. **Measurement (primary):** `work/evidence/context-cost.json` — produced by
   `channels/deepbuildlab/tools/evidence/measure-context.mjs` on 2026-12-21T18:14:36Z.
   Method, sandbox contents, raw numbers and caveat: `work/evidence.md`.
   - Input tokens per request: thin 22,364 vs fat 38,669, delta 16,305.
   - `CLAUDE.md` size: thin 149 bytes vs fat 29,723 bytes (3 wiki pages inlined).
   - Model reported by the CLI: `deepseek-flash[1m]`; prompt: "Reply with the single word OK.".
2. **Mechanism (general LLM API behavior):** models do not keep state between requests;
   each request carries the system prompt, `CLAUDE.md` and the conversation. The measured
   delta in the same CLI/model confirms the extra `CLAUDE.md` text is paid per request.
3. **Repo pattern:** the thin map points at `wiki/index.md` and the wiki pages
   (`wiki/hooks.md`, `channels/pumper-papst/docs/wiki/factory/marketing-100k.md`,
   `wiki/context-und-token-sparen.md`) in this repo — these are the three pages inlined in
   the fat sandbox.
4. **Audio assets:** `content/library/audio/music/SOURCES.md`,
   `content/library/audio/sfx/SOURCES.md` (ElevenLabs-generated 2026-12-21; provenance and
   prompts listed there).

No demo numbers from the look preview (`2,140 tok`, `38 %`) are used anywhere in the
episode.

# Dashboard — Reply Suggestions, Reply Box, Feedback — Design

**Date:** 2026-12-17
**Status:** Approved

## Intent and why

The dashboard's "Unanswered comments" section currently only lists open YouTube
and Instagram comments. The human wants to answer them right there: each
comment gets a suggested reply in the Pumper-Papst voice and an editable box
next to it that posts the reply. Every reaction to a suggestion (sent as-is,
edited, regenerated) is captured as feedback so the wiki learns what the human
likes and dislikes — same learning loop as the promo comments.

Cost matters: suggestions must not call an LLM repeatedly.

## Goals

- **Suggested reply per open comment**, in the channel voice (dry preacher
  tone, 1–2 sentences, max 200 chars, no emojis/links/self-promo — rules from
  `docs/wiki/voice/`).
- **Reply box next to the comment** (side-by-side on desktop, stacked on
  mobile): textarea pre-filled with the suggestion, Send, New suggestion, Copy.
- **Post from the dashboard** to YouTube (`comments.insert` reply) or Instagram
  Graph API (`POST /{comment-id}/replies`); only for an open comment from our
  own channel/media.
- **Feedback log** (`content/comments/history.jsonl`, raw ledger): every send
  records suggestion + final text + `sent`/`edited`; every "New suggestion"
  records the discarded suggestion as `rejected`.
- **Wiki learning in rounds:** the raw ledger is distilled into small wiki
  Decision Log markdowns (e.g. `docs/wiki/decisions/2026-12-17-comments-01.md`)
  and recurring lessons folded into `factory/own-comments.md` and `voice/` —
  same two-tier model as promo (`history.jsonl` raw → `decisions/*.md`
  curated). The dashboard never writes wiki markdown directly.
- **Cost control:** one batched LLM call for all uncached open comments,
  persistent cache, cheapest model, no tool use, no repo context loading, and
  logged cost per call.

## Non-goals

- Automatic wiki edits from the dashboard (learning stays an explicit agent
  step, as with promo).
- Tracking likes/replies on our replies.
- Hiding/deleting comments, TikTok comments.

## Approaches considered

1. **Local Claude CLI (`claude -p`), batched + cached (chosen).** Real
   in-voice drafts that react to the comment; one call covers every comment
   without a cached suggestion; cache lives in `content/comments/`. Cost stays
   at a fraction of a cent per comment and zero on repeat views.
2. Rule-based templates in code — free but flat and repetitive, can't react to
   what was written.
3. Gemini web via CDP — fragile, quota-limited.

## Design

### Suggestion generation (`src/comments/suggest.ts`)

- Cache: `content/comments/suggestions.json` — `{ [platform:commentId]: {
  text, generatedAt, model } }`. A cached suggestion is reused across reloads;
  only "New suggestion" in the UI regenerates that one comment. Entries are
  pruned once their comment is no longer open (answered or deleted), so the
  cache does not grow unboundedly.
- Batch: `suggestComments(comments, { regenerateIds })` takes all open comments
  missing from the cache (plus explicitly regenerated ones) and makes **one**
  `claude -p` call.
- Invocation: `claude -p --output-format json --model <COMMENTS_SUGGEST_MODEL>
  --tools "" --strict-mcp-config --no-session-persistence --system-prompt
  <prompt> --json-schema <schema>`, prompt on stdin, timeout 120 s. Default
  model: `haiku` (env override). `--system-prompt` replaces the default prompt
  (no CLAUDE.md/skills/MCP context) and holds the compact voice rules built
  from `docs/wiki/voice/tone.md`, `comment-format.md`, `rules/avoid.md` and the
  examples in `factory/own-comments.md` (frontmatter stripped).
- Output: JSON `{ replies: [{ key, text }] }`, validated; cap text at 220
  chars; missing/malformed entries surface a per-comment error, typing still
  works.
- Cost: `total_cost_usd` from the CLI JSON is appended to
  `content/comments/cost.jsonl` (`{ ts, model, count, costUsd }`) and the
  comments section shows the running total.

### Feedback history (`src/comments/history.ts`)

`content/comments/history.jsonl`, append-only raw ledger, one JSON object per
line: `{ ts, platform, commentId, videoTitle, videoUrl, author, commentText,
suggestion, finalText, action: "sent" | "edited" | "rejected", replyId? }`.
It is not knowledge storage — just the machine-readable input for learning.

- Send with unchanged text → `sent`; send with edited text → `edited` with
  both texts.
- "New suggestion" → `rejected` for the previous suggestion.
- `npm run comments:history` prints entries (deterministic, no LLM).
- **Learning rounds → wiki markdown:** when the human asks for a learning
  round, the agent reads the ledger and writes a small Decision Log
  `docs/wiki/decisions/<YYYY-MM-DD>-comments-<nn>.md` (per reply: comment,
  suggestion, final text, action; distilled lessons below), folds recurring
  lessons into `docs/wiki/factory/own-comments.md` / `voice/` / `rules/`, and
  follows the existing feedback rules (human wording preserved, no invented
  reasons, `verified` only after human ok). The dashboard server never writes
  wiki markdown itself.
- Wiki rule: `docs/wiki/factory/own-comments.md` and
  `docs/wiki/rules/feedback-pflege.md` document the ledger and the learning
  round.

### Posting (`src/comments/reply.ts` + `src/stats/comments.ts`)

- YouTube: reuse `createYouTubeClient` — verify `getCommentChannelId(commentId)
  === ownChannelId` (existing safety check), then `replyToComment`.
- Instagram: add `replyToInstagramComment(token, commentId, text)` — POST
  `GRAPH_FACEBOOK_BASE/{comment-id}/replies` with `message`; verify first that
  the comment ID is among the currently open comments of our own media.
- Text validation: non-empty trimmed; ≤ 10 000 chars (YouTube), ≤ 2 200
  (Instagram).

### Dashboard server (`src/dashboard/server.ts`)

Keep `GET /`, `GET /api/stats`. Add JSON POST endpoints (body ≤ 64 KB):

- `POST /api/comments/suggest` `{ ids: string[], regenerate?: { [id]:
  previousSuggestion } }`. Resolves comments from the current collection
  (fresh collect if cache empty/expired), rejects unknown ids, logs
  `rejected` for regenerated ids, returns `{ suggestions, errors, costTotalUsd }`.
- `POST /api/comments/reply` `{ platform, commentId, text, suggestion }`.
  Confirms the comment is open in the current collection, posts, appends
  history (`sent`/`edited`), returns `{ ok, replyId }`.
- Existing 405/404 behavior kept; unknown method on known route → 405 with
  correct `Allow`; errors redact tokens.
- Server options accept injected `suggestComments`, `replyToComment`,
  `resolveComment` for tests.

### UI (`src/dashboard/page.html`)

- Comment card becomes two columns (stacked ≤ 700 px): left = existing
  comment header/text/links; right = `.reply-box` with textarea pre-filled
  from the suggestion, buttons **Send**, **New suggestion**, **Copy**.
- On load, if any open comment lacks a cached suggestion, the page makes one
  `POST /api/comments/suggest` with those IDs; cards show "Drafting reply…"
  until it returns, then fill the textarea.
- Send asks `confirm("Post this reply to <platform>?")`, disables the button,
  posts, then shows "Replied ✓" with the sent text and updates the section
  count/summary chips (card stays visible, greyed, until next refresh).
- "New suggestion" sends the current text as `previousSuggestion`, logs the
  rejection, and replaces the textarea with the new draft.
- Suggestion cost shown as small meta text ("Suggestions: $0.00xx total").

## Constraints

- Dashboard stays local-only (127.0.0.1).
- No API key needed — uses the user's existing `claude` CLI login (override
  path via `CLAUDE_CLI_PATH`).
- Existing rules: only reply on our own videos/media; wiki stays the voice
  source.

## Tests

- `suggest.test.ts`: cache hit skips CLI; uncached comments batched into one
  invocation; JSON parsing/validation; cost logged; CLI failure returns errors.
- `history.test.ts`: append `sent`/`edited`/`rejected`; read back.
- `reply.test.ts`: YouTube channel check + reply API; Instagram endpoint +
  open-comment check; validation errors.
- `server.test.ts`: new POST routes, 405/Allow update, body limit, token
  redaction in errors, GET behavior unchanged.
- UI checked manually via `npm run dashboard`.

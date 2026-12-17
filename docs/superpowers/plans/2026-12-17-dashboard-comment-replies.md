# Dashboard Comment Replies + Suggestions Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Each open comment in the dashboard gets a cached Claude-drafted reply suggestion, an editable reply box next to it that posts to YouTube/Instagram, and a feedback ledger that feeds wiki learning rounds.

**Architecture:** Three new `src/comments/` modules (storage, suggestion generator via `claude -p`, reply poster via YouTube/Instagram APIs) wired into `src/dashboard/server.ts` as JSON POST routes; `src/dashboard/page.html` renders the reply box per comment card. Raw ledger in `content/comments/history.jsonl`, distilled later into wiki Decision Log markdowns.

**Tech Stack:** TypeScript ESM, vitest, `claude` CLI (spawned), plain HTML/CSS/JS.

**Spec:** `docs/superpowers/specs/2026-12-17-dashboard-comment-replies-design.md`

## Global Constraints

- No new npm dependencies; no tokens in responses/logs (redact token strings in errors).
- Untrusted text (comment text, suggestion, prompt output) rendered via `textContent` / `textarea.value` only — never `innerHTML`.
- Dashboard stays local-only (existing 127.0.0.1 bind); body limit 64 KB on POST.
- Suggestion LLM call: **one** `claude -p` call per request for all uncached comments; cheapest model via `COMMENTS_SUGGEST_MODEL` (default `haiku`); `--tools ""`, `--strict-mcp-config`, `--no-session-persistence`, custom `--system-prompt` (no repo/CLAUDE.md context).
- Max reply lengths: YouTube 10 000, Instagram 2 200 chars. Suggestions trimmed, capped at 220 chars.
- No network or CLI calls in tests; inject `runClaude` / `youtubeClient` / `fetchImpl` / `reply` / `suggest`.
- Existing GET behavior (page, `/api/stats`, caching, redaction) unchanged.

## Review Focus

- Cached comment on reload → zero `claude` calls; only "New suggestion" regenerates that one key; entries for comments no longer open are pruned from `suggestions.json`.
- `claude` missing, non-zero exit, timeout, non-JSON or malformed output → per-comment `errors`, old cache kept, manual typing still works; CLI stderr never leaks to UI unredacted.
- Send with whitespace-only / over-limit text, or for a comment that is no longer open → rejected, nothing posted, nothing logged.
- YouTube reply to a comment from another channel → refused before posting; Instagram reply to unknown/foreign comment → refused by open-comment lookup.
- Double-click Send → button disabled while in flight; second request for an already-answered comment gets 404 from the open-comment lookup.

---

### Task 1: Comments paths, history ledger, cost log

**Files:**
- Create: `src/comments/paths.ts`
- Create: `src/comments/history.ts`
- Test: `src/comments/history.test.ts`

**Interfaces:**
```ts
// paths.ts
export interface CommentsPaths { dir: string; suggestions: string; history: string; cost: string }
export function commentsPaths(root = ''): CommentsPaths
// → content/comments/{suggestions.json,history.jsonl,cost.jsonl}, forward slashes (mirror promoPaths)

// history.ts
export type ReplyAction = 'sent' | 'edited' | 'rejected';
export interface ReplyHistoryRecord {
  ts: string; platform: 'youtube' | 'instagram'; commentId: string;
  videoTitle: string; videoUrl: string; author: string; commentText: string;
  suggestion: string; finalText: string | null; action: ReplyAction; replyId?: string;
}
export interface CostRecord { ts: string; model: string; count: number; costUsd: number }
export function appendReplyHistory(path: string, record: ReplyHistoryRecord): void
export function readReplyHistory(path: string): ReplyHistoryRecord[]
export function appendCost(path: string, record: CostRecord): void
export function totalCostUsd(path: string): number
```
- Append: `mkdirSync(dirname, {recursive:true})` + `appendFileSync(JSON.stringify(record) + '\n')`.
- Read: missing file → `[]`; skip blank lines.
- `totalCostUsd`: missing file → `0`; sum of `costUsd`.

- [ ] **Step 1: Write failing `src/comments/history.test.ts`** using `mkdtempSync(join(tmpdir(), 'pp-comments-'))` as root: appending two history records then `readReplyHistory` returns both in order; missing file returns `[]`; `appendCost` twice then `totalCostUsd` ≈ sum (`toBeCloseTo`); missing cost file → `0`; `commentsPaths('C:\\x')` uses forward slashes and paths under `content/comments`.
- [ ] **Step 2: Run `npx vitest run src/comments/history.test.ts`** → FAIL (modules missing).
- [ ] **Step 3: Implement `paths.ts` and `history.ts`** as above.
- [ ] **Step 4: Run test** → PASS; `npx tsc --noEmit`.
- [ ] **Step 5: Commit** (`feat(comments): add reply history and cost ledger`).

### Task 2: Suggestion generator (cache + batched claude CLI)

**Files:**
- Create: `src/comments/suggest.ts`
- Test: `src/comments/suggest.test.ts`

**Interfaces:**
```ts
export interface SuggestionComment {
  platform: 'youtube' | 'instagram'; id: string; author: string; text: string; videoTitle: string;
}
export interface SuggestionCacheEntry { text: string; generatedAt: string; model: string }
export interface ClaudeRunOutput { result: string; structuredOutput?: unknown; totalCostUsd: number; model: string }
export type RunClaude = (input: { model: string; systemPrompt: string; userInput: string }) => Promise<ClaudeRunOutput>;
export interface SuggestOptions {
  root?: string; comments: SuggestionComment[]; regenerateKeys?: string[];
  wikiDir?: string; model?: string; claudePath?: string; runClaude?: RunClaude;
  now?: () => Date; timeoutMs?: number;
}
export interface SuggestResult {
  suggestions: Record<string, string>; errors: Record<string, string>;
  generatedCount: number; costUsd: number; costTotalUsd: number;
}
export function commentKey(platform: string, id: string): string // `${platform}:${id}`
export function suggestComments(options: SuggestOptions): Promise<SuggestResult>
```
Behavior:
- `comments` is the full current open-comment list. `key = commentKey(platform, id)`.
- Read `content/comments/suggestions.json` (`Record<string, SuggestionCacheEntry>`, missing/corrupt → `{}`).
- `missing = comments where key not in cache`; `toGenerate = missing ∪ comments whose key ∈ regenerateKeys` (deduped, in `comments` order).
- Always prune saved cache to `openKeys` on save. If `toGenerate.length === 0`: no CLI call, return cached suggestions for open comments, `generatedCount: 0`, `costUsd: 0`, `costTotalUsd: totalCostUsd(costPath)`.
- One `runClaude` call for all of `toGenerate`; `userInput = JSON.stringify({ comments: toGenerate.map(c => ({ key, author, text, videoTitle })) })`.
- `buildSystemPrompt(wikiDir = 'docs/wiki')` (exported for test): fixed German instruction block (reply to a viewer's comment on our own video, 1–2 sentences, max 200 chars, dry preacher tone, no emojis/links/self-promo, reply to what they wrote; answer only as JSON `{"replies":[{"key":"…","text":"…"}]}`), followed by frontmatter-stripped bodies of `voice/tone.md`, `voice/comment-format.md`, `rules/avoid.md`, and the text under `## Beispiele aus der Praxis` in `factory/own-comments.md` (until next heading). Missing wiki files are skipped, not fatal.
- `parseSuggestions(output, requestedKeys)` (exported): use `structuredOutput` if set, else `JSON.parse(stripCodeFence(result))`; accept `{ replies: [{ key, text }] }`; valid non-empty text → `text.trim().slice(0, 220)`; each requested key missing/empty → `errors[key] = 'No suggestion returned'`. Entire parse failure → every requested key gets `'Invalid suggestion output'`.
- On success: merge parsed suggestions into cache with `{ text, generatedAt: now().toISOString(), model: output.model || model }`; save pruned cache. Append `appendCost(costPath, { ts, model, count: toGenerate.length, costUsd: output.totalCostUsd })` when the CLI ran and `totalCostUsd > 0`.
- On CLI failure (throw): keep old cache entries (still pruned to open keys, saved), set `errors[key] = message` for every key in `toGenerate`, no cost record; never throw out of `suggestComments`.
- Default `runClaude = runClaudeCli`: spawn `claudePath ?? process.env.CLAUDE_CLI_PATH ?? 'claude'` with args `['-p', '--output-format', 'json', '--model', model, '--tools', '', '--strict-mcp-config', '--no-session-persistence', '--system-prompt', systemPrompt, '--json-schema', JSON.stringify(REPLY_SCHEMA)]`; env `{ ...process.env, CLAUDECODE: undefined, CLAUDE_CODE_ENTRYPOINT: undefined }`; write `userInput` to stdin; 120 s timeout (`options.timeoutMs`) kills child and rejects `'claude CLI timed out'`; non-zero exit rejects with stderr trimmed to 500 chars; parse stdout JSON `{ result?, structured_output?, total_cost_usd?, model? }` → `ClaudeRunOutput` (missing `result` → `''`). Default model: `options.model ?? process.env.COMMENTS_SUGGEST_MODEL ?? 'haiku'`.

- [ ] **Step 1: Write failing `suggest.test.ts`** with a recording `runClaude` stub and temp root:
  - two uncached comments → stub called once, input contains both keys; cache file written; returned texts mapped by key.
  - second call same comments → stub call count unchanged; same suggestions.
  - `regenerateKeys: ['youtube:c1']` → stub input has only `c1`; its text replaced, `c2` untouched.
  - stale cache key not in `comments` is removed from `suggestions.json` after a call.
  - malformed output (`result: 'not json'`) → errors for requested keys, previous cached suggestion for a regenerated key preserved, no throw.
  - stub throws → errors for requested keys; cache intact.
  - cost: stub returns `totalCostUsd: 0.0012` → `cost.jsonl` has record with `count` and `costUsd`; `costTotalUsd` ≈ sum across calls.
  - `buildSystemPrompt()` includes e.g. `Wheymen` / tone text and excludes YAML frontmatter (`type: Humor Rule`).
- [ ] **Step 2: Run test** → FAIL.
- [ ] **Step 3: Implement `suggest.ts`.**
- [ ] **Step 4: Run test** → PASS; `npx tsc --noEmit`.
- [ ] **Step 5: Commit** (`feat(comments): add cached batched reply suggestions via claude CLI`).

### Task 3: Reply validation + posting (YouTube + Instagram)

**Files:**
- Create: `src/comments/reply.ts`
- Test: `src/comments/reply.test.ts`

**Interfaces:**
```ts
export const YOUTUBE_REPLY_MAX = 10_000;
export const INSTAGRAM_REPLY_MAX = 2_200;
export interface PostReplyInput {
  comment: OpenComment; text: string; suggestion: string;
}
export interface PostReplyResult { replyId: string; action: 'sent' | 'edited' }
export interface ReplyDeps {
  root?: string; now?: () => Date;
  youtubeToken?: string | null; instagramToken?: string | null; ownChannelId?: string;
  youtubeClient?: Pick<YouTubeClient, 'getCommentChannelId' | 'replyToComment'>;
  fetchImpl?: FetchLike;
}
export function validateReplyText(platform: 'youtube' | 'instagram', text: string): string
export async function postCommentReply(input: PostReplyInput, deps?: ReplyDeps): Promise<PostReplyResult>
```
Behavior:
- `validateReplyText`: trim; empty → throw `'reply text is empty'`; length over platform max → throw `` `reply text is ${n} chars (${platform} max ${max})` ``; returns trimmed text.
- `postCommentReply`: validate; `action = trimmed === input.suggestion.trim() ? 'sent' : 'edited'`.
  - YouTube: default token `await ensureToken(promoPaths(root).tokenFile)`, ownChannelId `loadConfig(promoPaths(root).config).ownChannelId`, client `createYouTubeClient(fetchImpl)`. Check `getCommentChannelId(token, comment.id) === ownChannelId`, else throw `` `refusing to reply: comment ${id} belongs to channel ${ch}, not ${own}` ``. `replyId = await client.replyToComment(token, comment.id, trimmed)`.
  - Instagram: default token read `instagramPaths(root).unifiedTokenFile` trimmed (missing/empty → throw). `fetchImpl` default `fetch`. POST `${GRAPH_FACEBOOK_BASE}/${encodeURIComponent(comment.id)}/replies` with `Authorization: Bearer <token>`, `Content-Type: application/x-www-form-urlencoded`, body `new URLSearchParams({ message: trimmed })`; non-OK → throw `Instagram API <status>: <redacted error.message>`; replyId from JSON `id` (missing → throw).
  - After success: `appendReplyHistory(commentsPaths(root).history, { ts: now().toISOString(), platform: comment.platform, commentId: comment.id, videoTitle: comment.videoTitle, videoUrl: comment.videoUrl, author: comment.author, commentText: comment.text, suggestion: input.suggestion.trim(), finalText: trimmed, action, replyId })`; return `{ replyId, action }`.
  - Tokens redacted from any error message thrown outward (`replaceAll(token, '[redacted]')`).

- [ ] **Step 1: Write failing `reply.test.ts`** (temp root, injected YouTube client/tokens/ownChannelId, fake `fetchImpl` for IG):
  - whitespace-only → throws empty; 2201-char IG text → throws with lengths; 10001-char YouTube → throws.
  - YouTube channel mismatch → throws `refusing to reply` and `replyToComment` not called.
  - YouTube match → `replyToComment` receives trimmed text, returns `{ replyId, action: 'sent' }`; edited text → `action: 'edited'`; history line has suggestion + finalText.
  - Instagram fake fetch asserts URL `/c1/replies`, method POST, URL-encoded `message`, and returns `{ id: 'r1' }`; history appended; IG error body message is thrown and token not present in error.
- [ ] **Step 2: Run test** → FAIL.
- [ ] **Step 3: Implement `reply.ts`.**
- [ ] **Step 4: Run test** → PASS; `npx tsc --noEmit`.
- [ ] **Step 5: Commit** (`feat(comments): post replies to YouTube and Instagram with history logging`).

### Task 4: Dashboard server POST routes

**Files:**
- Modify: `src/dashboard/server.ts`
- Test: `src/dashboard/server.test.ts`

**Interfaces:**
```ts
// server.ts options additions
export interface DashboardServerOptions {
  collect?: () => Promise<DashboardData>;
  cacheTtlMs?: number; now?: () => number; pageHtml?: string;
  root?: string;
  suggest?: (input: { comments: SuggestionComment[]; regenerateKeys?: string[] }) => Promise<SuggestResult>;
  reply?: (input: PostReplyInput) => Promise<PostReplyResult>;
}
```
Routes (existing `GET /`, `/index.html`, `/api/stats` unchanged; `/api/stats` non-GET → 405 `Allow: GET`):
- `POST /api/comments/suggest` body `{ regenerate?: Record<string, string> }` (optional).
  - Load current data via cached-or-collect (`getData()`); if data.comments null → 503 `{ error: 'Comments unavailable' }`.
  - Open comments = `youtube.comments` + `instagram.comments`; map to `SuggestionComment`.
  - For each key in body.regenerate that matches an open comment and has non-empty string value: `appendReplyHistory(commentsPaths(root).history, { ts: new Date(now()).toISOString(), …metadata from comment, suggestion: previousText, finalText: null, action: 'rejected' })`.
  - Call `suggest({ comments, regenerateKeys })`; respond `200 { suggestions, errors, generatedCount, costUsd, costTotalUsd }` with every `errors` value passed through `redact()`.
  - Errors → 500 `{ error: redact(message) }`.
- `POST /api/comments/reply` body `{ platform, id, text, suggestion }` (strings; platform `youtube`|`instagram`; `suggestion` defaults `''` if omitted).
  - Validate body shape and non-empty trimmed `text` → 400 `{ error: 'invalid request body' }`.
  - Find open comment by platform+id in current data; not found or comments null → 404 `{ error: 'comment is not open' }`.
  - `reply({ comment, text, suggestion })` → 200 `{ ok: true, replyId, action }`; remove that comment from cached data's platform list so subsequent cached `/api/stats` no longer lists it.
  - Unknown/upstream/validation errors → 400 for `validateReplyText`/refusal errors? (Keep simple: any thrown error → 500 `{ error: redact(message) }`, except not-open 404.)
- GET on the two POST routes → 405 `Allow: POST`. Unknown path → 404.
- JSON body reader: reject > 65 536 bytes with 413 `{ error: 'request body too large' }`; invalid JSON → 400 `{ error: 'invalid JSON' }`.
- Default `suggest` = `suggestComments({ root, comments, regenerateKeys })`; default `reply` = `postCommentReply(input, { root, now: () => new Date(now()) })`.

- [ ] **Step 1: Update/extend `server.test.ts`:**
  - existing 405 test still passes; `GET /api/comments/suggest` → 405 with `allow: POST`; `POST /api/stats` → 405 `allow: GET`.
  - sample data with one YouTube open comment; injected `suggest` stub returns suggestion → POST suggest returns it and stub received all open comments; invalid JSON body → 400; body > 64 KB → 413.
  - regenerate body logs a `rejected` line to temp-root `content/comments/history.jsonl`; temp root created via `mkdtempSync`.
  - POST reply success → stub called with the resolved open comment and text; returns `replyId`; next cached GET `/api/stats` no longer lists that comment and `cached: true`; a second POST for the same id → 404 (already answered) and stub not called again.
  - POST reply for unknown id or whitespace-only text → 404 / 400 respectively, stub not called.
  - injected `reply` throws `Error('boom EAAsecret')` → 500 body contains `boom`, not `EAAsecret`.
- [ ] **Step 2: Run `npx vitest run src/dashboard/server.test.ts`** → FAIL.
- [ ] **Step 3: Implement routes, body reader, DI defaults.**
- [ ] **Step 4: Run test** → PASS; full `npx vitest run` and `npx tsc --noEmit`.
- [ ] **Step 5: Commit** (`feat(dashboard): add comment suggestion and reply endpoints`).

### Task 5: Reply box UI in page.html

**Files:**
- Modify: `src/dashboard/page.html`

Changes:
- Comments section head gets `<span class="meta" id="comments-cost"></span>`.
- CSS: `.comment-card { display: grid; grid-template-columns: minmax(0, 1fr) minmax(260px, 360px); gap: 12px 16px; align-items: start; }`; `.comment-main` holds existing head/text/links; `.reply-panel { display: flex; flex-direction: column; gap: 6px; }`; textarea `.reply-input` full width, min-height 72px, font inherit, bg/border tokens, color `--text-primary`; buttons `.reply-actions` row with `.reply-send` (accent background, white text), `.reply-new`, `.reply-copy` (secondary surface/border buttons, same style as `.summary-chip`-ish); `.reply-status` small text (`.reply-status--error` critical color, `.reply-status--ok` promo color); `.comment-card--replied { opacity: 0.65; }`; `@media (max-width: 700px) { .comment-card { grid-template-columns: 1fr; } }`.
- `renderComments`: for each comment card, put existing content in `.comment-main` and append `.reply-panel`: status line, textarea (pre-filled from cache if present), actions (Send, New suggestion, Copy). Keep `data` in closure (`commentsByKey`, `openByKey`).
- After render (if comments > 0): call `POST /api/comments/suggest` with `{}` → fill empty untouched textareas with `suggestions[key]`, show `errors[key]` in status (`Suggestion failed: …`), update `#comments-cost` with `Suggestions: $<costTotalUsd.toFixed(4)> total` when > 0. While waiting, status `Drafting reply…` on cards without a prefilled textarea.
- Send: trim textarea; if empty, status error; `confirm('Post this reply to <platform>?')`; disable Send/New; `POST /api/comments/reply { platform, id, text, suggestion: originalSuggestion }` with `Content-Type: application/json`; on success: card `.comment-card--replied`, status `Replied ✓` (ok), disable textarea/buttons, decrement open count in `#comments-meta` and the platform summary chip; on error: status error with server `error`, re-enable buttons.
- New suggestion: `POST /api/comments/suggest { regenerate: { [key]: textarea.value } }`; disable buttons, status `Drafting new suggestion…`; replace textarea with returned suggestion, update originalSuggestion, re-enable; on error show status error and keep text.
- Copy: `navigator.clipboard.writeText(textarea.value)`, status `Copied`; failure shows status error.
- Fetch helper for JSON POST that throws with `body.error` on non-OK; all dynamic text via `textContent`/`.value`.

- [ ] **Step 1: Edit `page.html`** (CSS, markup helper, fetch calls, state).
- [ ] **Step 2: `npx vitest run src/dashboard/server.test.ts`** (page still served; no test asserts old markup) and `npm run dashboard -- --no-open` optional manual check with a real comment: suggestion appears in textarea, editing + Copy works; do **not** post a real reply during automated checks.
- [ ] **Step 3: Commit** (`feat(dashboard): reply box with suggestions per open comment`).

### Task 6: History CLI + wiki rule updates

**Files:**
- Create: `src/cli/comments-history.ts`
- Modify: `package.json` (add `"comments:history": "tsx src/cli/comments-history.ts"`)
- Modify: `docs/wiki/factory/own-comments.md`
- Modify: `docs/wiki/rules/feedback-pflege.md`
- Modify: `docs/wiki/decisions/index.md`

Changes:
- CLI: read `commentsPaths().history`; missing/empty → `No comment replies recorded yet`; else one line per record: `<ts> | <action> | <platform>:<commentId> | @<author> | suggestion: <suggestion> | final: <finalText ?? —> | replyId: <replyId ?? —>`; then total reply count and `totalCostUsd(commentsPaths().cost)`. Deterministic, no LLM.
- `own-comments.md`: add section "Antworten über das Dashboard" — reply box + cached suggestions, `content/comments/history.jsonl` as raw ledger (sent/edited/rejected), learning rounds distill into `decisions/<YYYY-MM-DD>-comments-<nn>.md` + voice/rules, dashboard never writes wiki; keep existing human rules intact, update `generated.by`/`generated.at`/`status: draft`.
- `feedback-pflege.md`: add bullet that comment-reply feedback from `content/comments/history.jsonl` follows the same rules and links to the comments Decision Logs; list them under "Bisherige Decision Logs" once they exist (none yet at implementation time).
- `decisions/index.md`: note comment-reply logs naming if the folder lists logs; follow existing entry format.
- Run `npm run promo:wiki-check`.

- [ ] **Step 1: Add CLI + script; run `npm run comments:history`** → prints "No comment replies recorded yet" on empty repo state.
- [ ] **Step 2: Update the three wiki files**, run `npm run promo:wiki-check` → PASS.
- [ ] **Step 3: Full verification:** `npx vitest run` and `npx tsc --noEmit` → all PASS.
- [ ] **Step 4: Commit** (`docs(comments): document dashboard replies and feedback ledger`).

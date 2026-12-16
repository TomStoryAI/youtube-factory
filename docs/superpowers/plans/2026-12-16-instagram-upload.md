# Automated Instagram Reel Upload Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Publish an episode's `final.mp4` as an Instagram Reel on `@pumperpapst` via the Instagram Content Publishing API, using a temporary `cloudflared` quick-tunnel URL, with AI-label enforcement and duplicate-safe history.

**Architecture:** New `src/instagram/` domain modules (auth, caption parsing, API client, history, local video server + quick tunnel, publish orchestration) and two `tsx` CLIs (`instagram:auth`, `episode:instagram`). Caption lives in a new `## Instagram Reel` section of each episode's `upload.md`; publish state is an append-only `content/instagram/history.jsonl`.

**Tech Stack:** TypeScript ESM, Node built-ins (`node:http`, `node:child_process`, `node:crypto`, `node:fs`), zod, vitest, `cloudflared` binary, Meta Instagram API with Instagram Login.

**Spec:** `docs/superpowers/specs/2026-12-16-instagram-upload-design.md`

## Global Constraints

- Windows 11, Node ESM TypeScript, `tsx` CLIs in `src/cli/`, domain modules in `src/<area>/` with colocated `*.test.ts` (vitest), scripts named `<area>:<verb>` in `package.json`, zod for file schemas.
- Credentials only under `.secrets/` (`instagram-client.json`, `instagram-oauth.json`); never print tokens, app secrets, or auth codes.
- `media_type=REELS` and `is_ai_generated=true` always sent at container creation; not configurable.
- Dry-run is default; only `--send` publishes. `publish-intent` is appended before `media_publish`; `publish` only after read-back.
- `is_ai_generated` not confirmed true after publish = error with human check/delete instruction; `publish` record still written.
- Max video size 300 MB; episode 001 is 1080×1920, 30 fps, 58 s, 96 MB.
- No retries of container creation/publish. Tunnel and server always closed in `finally`.
- Worktree has unrelated uncommitted changes on `feat/001-pipeline`; stage only the files listed in each task's commit step.

## Review Focus

- Meta returns `is_ai_generated` missing/false on read-back → CLI errors after recording the publish, never silently succeeds.
- `media_publish` times out or process crashes after `publish-intent` → next run refuses and tells human to check `@pumperpapst`; `--allow-repost` is the deliberate override.
- Meta cannot fetch the tunnel URL or processing takes too long → container `ERROR`/`EXPIRED`/timeout cleans up without publishing; URL is verified by HEAD before container creation.
- Token missing/expired/revoked or refresh fails → clear error before starting tunnel, pointing to `npm run instagram:auth`.
- Malformed `upload.md` (missing heading, no blockquote caption, empty) → parse error before any network/tunnel work.

---

### Task 1: Config, paths, Instagram auth module and `instagram:auth` CLI

**Files:**
- Create: `src/instagram/config.ts`
- Create: `src/instagram/paths.ts`
- Create: `src/instagram/paths.test.ts`
- Create: `src/instagram/auth.ts`
- Create: `src/instagram/auth.test.ts`
- Create: `src/cli/instagram-auth.ts`
- Modify: `package.json` (scripts)

**Interfaces:**
- Produces `src/instagram/config.ts`:
  - `GRAPH_BASE = 'https://graph.instagram.com'`
  - `API_VERSION = 'v25.0'` (verify current stable version in Meta docs when implementing; keep one constant)
  - `DEFAULT_REDIRECT_URI = 'http://127.0.0.1:8723/callback'`
  - `AUTH_SCOPES = ['instagram_business_basic', 'instagram_business_content_publish'] as const`
  - `MAX_VIDEO_BYTES = 300 * 1024 * 1024`
  - `export type FetchLike = (input: string, init?: RequestInit) => Promise<Response>` (single definition imported by all instagram modules and tests)
- Produces `src/instagram/paths.ts`:
  - `interface InstagramPaths { dir: string; history: string; secretsDir: string; clientFile: string; tokenFile: string; }`
  - `instagramPaths(root = ''): InstagramPaths` returning `content/instagram`, `content/instagram/history.jsonl`, `.secrets`, `.secrets/instagram-client.json`, `.secrets/instagram-oauth.json` with forward slashes.
- Produces `src/instagram/auth.ts`:
  - `interface InstagramClient { instagramAppId: string; instagramAppSecret: string; redirectUri: string; }`
  - `interface InstagramTokenStore { accessToken: string; expiresAt: string; userId: string; username: string; scopes: string[]; }`
  - `readClientFile(path: string): InstagramClient` — zod-validated; missing/invalid throws message containing `path`; defaults `redirectUri` to `DEFAULT_REDIRECT_URI`.
  - `buildAuthUrl(client: InstagramClient, state: string): string` — `https://www.instagram.com/oauth/authorize` with `client_id=instagramAppId`, `redirect_uri`, `response_type=code`, `scope=instagram_business_basic,instagram_business_content_publish` (comma-separated, URL-encoded), `state`.
  - `extractCode(input: string): string` — accepts full redirect URL (`?code=...`) or raw code; throws on `error`/`error_description` in URL or empty code.
  - `exchangeCodeForToken(client, code, fetchImpl = fetch, now = new Date()): Promise<{ accessToken: string; expiresAt: string }>` — POST form to `https://api.instagram.com/oauth/access_token` (`client_id`, `client_secret`, `grant_type=authorization_code`, `redirect_uri`, `code`), then GET `${GRAPH_BASE}/access_token?grant_type=ig_exchange_token&client_secret=...&access_token=...`; expiresAt = now + `expires_in` seconds ISO.
  - `fetchMe(accessToken, fetchImpl = fetch): Promise<{ userId: string; username: string }>` — GET `${GRAPH_BASE}/${API_VERSION}/me?fields=user_id,username` with `Authorization: Bearer`; accepts `user_id ?? id`.
  - `completeAuth(client, code, fetchImpl = fetch, now = new Date()): Promise<InstagramTokenStore>` — exchange + fetchMe; `scopes: [...AUTH_SCOPES]`.
  - `refreshToken(store, fetchImpl = fetch, now = new Date()): Promise<InstagramTokenStore>` — GET `${GRAPH_BASE}/refresh_access_token?grant_type=ig_refresh_token&access_token=...`; updates `accessToken`/`expiresAt`, keeps identity/scopes.
  - `saveTokenStore(path, store)` (creates parent dir, 2-space JSON + newline), `loadTokenStore(path)` (missing throws mentioning `npm run instagram:auth`).
  - `ensureTokenStore(path, fetchImpl = fetch, now = new Date()): Promise<InstagramTokenStore>` — loads; if `Date.parse(expiresAt) - now <= 7 days`, refreshes and saves; refresh failure message points to `npm run instagram:auth`.
  - All modules import `FetchLike` from `./config`.

- [ ] **Step 1: Write failing tests** in `paths.test.ts` and `auth.test.ts`:
  - `instagramPaths('')` equals `{ dir: 'content/instagram', history: 'content/instagram/history.jsonl', secretsDir: '.secrets', clientFile: '.secrets/instagram-client.json', tokenFile: '.secrets/instagram-oauth.json' }`; root `'E:\\x'` produces forward-slash `'E:/x/content/instagram'`.
  - `readClientFile`: parses `{ instagramAppId, instagramAppSecret }` and fills default redirect URI; missing file throws containing path.
  - `buildAuthUrl`: origin/path `https://www.instagram.com/oauth/authorize`, params include app id, redirect URI, `response_type=code`, scope containing both permissions, state.
  - `extractCode`: URL `https://localhost:8723/callback?code=abc&state=s` → `abc`; raw `'xyz'` → `'xyz'`; URL with `error=access_denied` throws.
  - `exchangeCodeForToken`: mock fetch records both requests; first is POST form with `grant_type=authorization_code`, `code`, `redirect_uri`, `client_id`, `client_secret`; second URL contains `grant_type=ig_exchange_token` and `access_token=<short>`; result `accessToken` long-lived and expiresAt = now + 5184000s for `expires_in: 5184000`.
  - `completeAuth`: returns store with `userId`, `username`, `scopes` from `/me` response.
  - `refreshToken`: calls `/refresh_access_token?grant_type=ig_refresh_token`, keeps userId/username, extends expiry.
  - `ensureTokenStore`: fresh store makes zero fetch calls; store expiring in 3 days refreshes and saves the new token to disk; refresh HTTP error message contains `npm run instagram:auth`.

- [ ] **Step 2: Run tests, verify FAIL** — `npx vitest run src/instagram/paths.test.ts src/instagram/auth.test.ts`.

- [ ] **Step 3: Implement** `config.ts`, `paths.ts`, `auth.ts`, and `src/cli/instagram-auth.ts`:
  - CLI args: `--manual` optional. `SETUP_HELP` printed when client file missing: create Meta developer app with Instagram Login product for `@pumperpapst`, add account, register redirect URI, save `.secrets/instagram-client.json` with `instagramAppId`, `instagramAppSecret`, `redirectUri`.
  - Loopback mode: parse configured `redirectUri`; only accept `http://127.0.0.1:<port>/<path>`; listen on 127.0.0.1 that port; check path, randomized `state`, error param; capture `code`; respond HTML then close server.
  - `--manual`: print auth URL; read a pasted redirect URL/code from stdin (`node:readline/promises`), pass to `extractCode`.
  - Run `completeAuth`, print `authorized: @${store.username} (${store.userId})`, save token store. Never print token or secret.
  - Add `"instagram:auth": "tsx src/cli/instagram-auth.ts"` to `package.json`.

- [ ] **Step 4: Run tests, verify PASS** — `npx vitest run src/instagram/paths.test.ts src/instagram/auth.test.ts`.

- [ ] **Step 5: Commit**

```bash
git add src/instagram/config.ts src/instagram/paths.ts src/instagram/paths.test.ts src/instagram/auth.ts src/instagram/auth.test.ts src/cli/instagram-auth.ts package.json
git commit -m "feat(instagram): Instagram Login auth and token store"
```

---

### Task 2: Reel caption parsing, upload sheet template, episode 001 caption

**Files:**
- Create: `src/instagram/caption.ts`
- Create: `src/instagram/caption.test.ts`
- Modify: `src/upload/sheet.ts`
- Modify: `src/upload/sheet.test.ts`
- Modify: `episodes/001-die-arche-des-bizeps/upload.md`

**Interfaces:**
- Produces `parseInstagramCaption(uploadMarkdown: string): string` — finds heading matching `/^##\s+Instagram Reel\s*$/m`; takes content until next `/^##\s+/m`; ignores blank lines and a `**Caption:**` label line; joins lines starting with `>` (stripping `>` plus one optional space) with `\n`; trims result. Missing heading throws `Instagram Reel section missing from upload.md`; no caption lines/empty throws `Instagram Reel caption is empty in upload.md`. If more than one `## Instagram Reel` heading, throw mentioning multiple sections.

- [ ] **Step 1: Write failing tests** in `caption.test.ts` and extend `sheet.test.ts`:
  - Valid blockquote section with label and blank lines → caption joined with newlines, no `>` characters.
  - Section followed by `## Settings` stops before Settings.
  - Missing heading throws `Instagram Reel section missing`.
  - Heading with only `**Caption:**`/blank lines throws `caption is empty`.
  - Two `## Instagram Reel` headings throw.
  - `sheet.test.ts`: `buildUploadSheet(plan)` contains `## Instagram Reel` and `**Caption:**`.

- [ ] **Step 2: Run tests, verify FAIL** — `npx vitest run src/instagram/caption.test.ts src/upload/sheet.test.ts`.

- [ ] **Step 3: Implement** `caption.ts`; add to `buildUploadSheet` after `## Description`:
  ```markdown
  ## Instagram Reel

  **Caption:**
  > <!-- Claude: 2-3 sentences in German deadpan preacher voice + hashtags for the Reel; same original MP4 -->

  ```
  Also add checklist item `- [ ] Instagram Reel caption filled in under \`## Instagram Reel\``.
  In `episodes/001-die-arche-des-bizeps/upload.md` add after the Description block:
  ```markdown
  ## Instagram Reel

  **Caption:**
  > Gott sprach: „Noah. Pump mir eine Arche." Wer Leg Day skippt, wird von Gott geskippt.
  > Predigt 001 des Pumper Papstes.
  > #bodybuilding #gymtok #neverSkipLegDay #bibel #gymhumor #meme #fitnesshumor
  ```

- [ ] **Step 4: Run tests, verify PASS** — `npx vitest run src/instagram/caption.test.ts src/upload/sheet.test.ts`.

- [ ] **Step 5: Commit**

```bash
git add src/instagram/caption.ts src/instagram/caption.test.ts src/upload/sheet.ts src/upload/sheet.test.ts episodes/001-die-arche-des-bizeps/upload.md
git commit -m "feat(instagram): Reel caption section in upload sheet"
```

---

### Task 3: Instagram history and duplicate/intent detection

**Files:**
- Create: `src/instagram/history.ts`
- Create: `src/instagram/history.test.ts`

**Interfaces:**
- Produces:
  ```ts
  export interface PublishIntentRecord {
    kind: 'publish-intent'; at: string; episodeId: string; slug: string; containerId: string;
  }
  export interface PublishRecord {
    kind: 'publish'; at: string; episodeId: string; slug: string; containerId: string;
    mediaId: string; permalink: string; username: string; caption: string;
    mediaProductType: string; isAiGenerated: boolean;
  }
  export type InstagramHistoryRecord = PublishIntentRecord | PublishRecord;
  export function readInstagramHistory(path: string): InstagramHistoryRecord[]
  export function appendInstagramHistory(path: string, records: InstagramHistoryRecord[]): void
  export function episodeHistoryStatus(records: InstagramHistoryRecord[], episodeId: string): {
    published?: PublishRecord; unresolvedIntent?: PublishIntentRecord;
  }
  ```
  `readInstagramHistory`: missing file → `[]`; blank lines ignored; malformed JSON throws with line number (mirror `src/promo/history.ts`). `appendInstagramHistory`: no-op on empty, creates parent dir, newline-delimited JSON. `episodeHistoryStatus`: `published` = the latest `publish` record for that episodeId; `unresolvedIntent` = the latest `publish-intent` for that episode whose `containerId` has no matching `publish` record for that episode (never set when a publish exists for that container).

- [ ] **Step 1: Write failing tests** in `history.test.ts`:
  - Missing file returns `[]`; append then read round-trips intent and publish records; blank lines ignored; malformed line throws mentioning line number.
  - `episodeHistoryStatus`: intent only → `unresolvedIntent` set, `published` undefined; intent + publish with same containerId → `published` set, no `unresolvedIntent`; publish record for episode 002 doesn't affect episode 001; malformed/mismatched containerId intent stays unresolved.

- [ ] **Step 2: Run tests, verify FAIL** — `npx vitest run src/instagram/history.test.ts`.

- [ ] **Step 3: Implement** `history.ts` (follow `src/promo/history.ts` style).

- [ ] **Step 4: Run tests, verify PASS** — `npx vitest run src/instagram/history.test.ts`.

- [ ] **Step 5: Commit**

```bash
git add src/instagram/history.ts src/instagram/history.test.ts
git commit -m "feat(instagram): publish history with intent tracking"
```

---

### Task 4: Instagram Graph API client

**Files:**
- Create: `src/instagram/api.ts`
- Create: `src/instagram/api.test.ts`

**Interfaces:**
- Produces:
  ```ts
  import type { FetchLike } from './config';
  export interface ReelContainerInput { igUserId: string; accessToken: string; videoUrl: string; caption: string; }
  export type ContainerStatus = 'IN_PROGRESS' | 'FINISHED' | 'PUBLISHED' | 'ERROR' | 'EXPIRED';
  export interface InstagramMedia { id: string; permalink: string; mediaProductType: string; isAiGenerated: boolean; }
  export interface InstagramClient {
    createReelContainer(input: ReelContainerInput): Promise<string>;
    getContainerStatus(containerId: string, accessToken: string): Promise<ContainerStatus>;
    publish(igUserId: string, containerId: string, accessToken: string): Promise<string>;
    getMedia(mediaId: string, accessToken: string): Promise<InstagramMedia>;
  }
  export function createInstagramClient(fetchImpl: FetchLike = fetch): InstagramClient
  ```
  - `createReelContainer`: POST `${GRAPH_BASE}/${API_VERSION}/${igUserId}/media`, `Authorization: Bearer`, `Content-Type: application/x-www-form-urlencoded`, body `media_type=REELS`, `video_url`, `caption`, `is_ai_generated=true`; returns body `id`.
  - `getContainerStatus`: GET `${GRAPH_BASE}/${API_VERSION}/${containerId}?fields=status_code` with Bearer; returns `status_code` coerced/validated (unknown string throws).
  - `publish`: POST `${GRAPH_BASE}/${API_VERSION}/${igUserId}/media_publish`, form `creation_id=<containerId>`; returns body `id`.
  - `getMedia`: GET `${GRAPH_BASE}/${API_VERSION}/${mediaId}?fields=id,permalink,media_product_type,is_ai_generated`; maps to `{ id, permalink: body.permalink ?? '', mediaProductType: body.media_product_type ?? '', isAiGenerated: body.is_ai_generated === true }`.
  - Non-2xx: parse JSON error message and throw `Instagram API ${status}: ${message}`; never include access token.

- [ ] **Step 1: Write failing tests** in `api.test.ts` with injected `FetchLike`:
  - create container: POST URL ends `/v25.0/IG123/media`, Authorization Bearer, form body has `media_type=REELS`, `is_ai_generated=true`, `video_url`, `caption`; returns container id.
  - status: URL includes `fields=status_code`; parses `IN_PROGRESS` and `FINISHED`.
  - publish: POST URL ends `/IG123/media_publish`; body `creation_id=CONTAINER1`; returns media id.
  - getMedia: `is_ai_generated: true` → `isAiGenerated: true`; missing field → `false`; maps `media_product_type` and `permalink`.
  - API error `{ error: { message: 'Invalid parameter' } }` with status 400 → throws containing `Instagram API 400: Invalid parameter` and not containing token.

- [ ] **Step 2: Run tests, verify FAIL** — `npx vitest run src/instagram/api.test.ts`.

- [ ] **Step 3: Implement** `api.ts` per interfaces (verify `API_VERSION` against current Meta docs while implementing; keep the constant in `config.ts`).

- [ ] **Step 4: Run tests, verify PASS** — `npx vitest run src/instagram/api.test.ts`.

- [ ] **Step 5: Commit**

```bash
git add src/instagram/api.ts src/instagram/api.test.ts
git commit -m "feat(instagram): Content Publishing API client"
```

---

### Task 5: Local video server and Cloudflare quick tunnel

**Files:**
- Create: `src/instagram/tunnel.ts`
- Create: `src/instagram/tunnel.test.ts`

**Interfaces:**
- Produces:
  ```ts
  export interface VideoServer { localUrl: string; close(): Promise<void>; }
  export function startVideoServer(filePath: string, fileName = 'final.mp4', port = 0): Promise<VideoServer>
  export function findCloudflared(env?: NodeJS.ProcessEnv): boolean
  export function parseTunnelUrl(output: string): string | undefined
  export interface TunnelHandle { publicUrl: string; close(): Promise<void>; }
  export function startQuickTunnel(localUrl: string, opts?: { bin?: string; timeoutMs?: number; spawnImpl?: typeof spawn }): Promise<TunnelHandle>
  export async function verifyPublicUrl(url: string, expectedBytes: number, fetchImpl: FetchLike = fetch): Promise<void>
  ```
  - `startVideoServer`: binds `127.0.0.1`; random path token (`randomBytes(16).toString('hex')`) and path `/v/<token>/<fileName>`; serves only that path with `GET`/`HEAD`, `Content-Type: video/mp4`, `Content-Length` from stat, streams file; any other path/method → 404/405; `localUrl = http://127.0.0.1:<port>/v/<token>/<fileName>`; `close` closes server.
  - `findCloudflared`: scans `PATH` dirs for `cloudflared` (and `.exe` on win32), returns boolean.
  - `parseTunnelUrl`: returns first match of `/https:\/\/[a-z0-9-]+\.trycloudflare\.com/i` or `undefined`.
  - `startQuickTunnel`: spawns `<bin> tunnel --url <localUrl> --no-autoupdate` (bin from `opts.bin ?? 'cloudflared'`, `stdio: ['ignore','pipe','pipe']`), parses stdout+stderr; resolves when URL appears; rejects on timeout (default 30_000 ms) or process exit before URL; `close` kills process and resolves when exited. No shell.
  - `verifyPublicUrl`: HEAD request; throws if `!response.ok` or `Content-Length` present and not equal to `expectedBytes`.

- [ ] **Step 1: Write failing tests** in `tunnel.test.ts`:
  - Temp file `hello` bytes: `startVideoServer(tmpFile, 'final.mp4')`; parse `localUrl`; `HEAD` returns 200, `content-type: video/mp4`, `content-length` = byte length; `GET` returns exact bytes; requesting `/other` or wrong token returns 404; wrong method returns 405; `close()` then connection fails.
  - `parseTunnelUrl` finds URL in multi-line cloudflared-style log with ANSI noise and returns undefined when none.
  - `findCloudflared`: with temp dir containing fake `cloudflared` (and `.exe` on win32) in `PATH` env returns true; empty temp dir returns false.
  - `verifyPublicUrl`: mocked 200 with matching `content-length` resolves; 404 rejects; 200 with different `content-length` rejects.

- [ ] **Step 2: Run tests, verify FAIL** — `npx vitest run src/instagram/tunnel.test.ts`.

- [ ] **Step 3: Implement** `tunnel.ts` using `node:http`, `node:child_process`, `node:crypto`, `node:fs`.

- [ ] **Step 4: Run tests, verify PASS** — `npx vitest run src/instagram/tunnel.test.ts`.

- [ ] **Step 5: Commit**

```bash
git add src/instagram/tunnel.ts src/instagram/tunnel.test.ts
git commit -m "feat(instagram): local video server and cloudflared quick tunnel"
```

---

### Task 6: Publish orchestration, `episode:instagram` CLI, package script

**Files:**
- Create: `src/instagram/publish.ts`
- Create: `src/instagram/publish.test.ts`
- Create: `src/cli/episode-instagram.ts`
- Modify: `package.json` (scripts)

**Interfaces:**
- Consumes: `instagramPaths` (T1), `parseInstagramCaption` (T2), `readInstagramHistory`/`appendInstagramHistory`/`episodeHistoryStatus`/types (T3), `instagramPaths`, `createInstagramClient` types (T4), `startVideoServer`/`startQuickTunnel`/`verifyPublicUrl`/`findCloudflared` (T5), `loadTokenStore`/`ensureTokenStore` (T1).
- Produces `publish.ts`:
  ```ts
  export interface EpisodePreflight {
    episodeId: string; slug: string; root: string;
    finalPath: string; uploadPath: string; finalBytes: number; caption: string;
    published?: PublishRecord; unresolvedIntent?: PublishIntentRecord;
    hasToken: boolean; hasCloudflared: boolean;
  }
  export function preflightEpisode(id: string, opts?: {
    root?: string; allowRepost?: boolean; checkCloudflared?: () => boolean;
  }): EpisodePreflight
  export interface PublishDeps {
    fetchImpl?: FetchLike;
    client?: InstagramClient;
    startServer?: typeof startVideoServer;
    startTunnel?: typeof startQuickTunnel;
    verifyUrl?: typeof verifyPublicUrl;
    sleep?: (ms: number) => Promise<void>;
    now?: () => Date;
    pollIntervalMs?: number; // default 5000
    pollTimeoutMs?: number;  // default 300000
  }
  export async function publishEpisode(preflight: EpisodePreflight, deps?: PublishDeps): Promise<PublishRecord>
  ```
  - `preflightEpisode`: resolve episode folder via `resolveEpisodeFolder(id, root)`; slug = folder minus `${id}-` prefix (or `''`); `episodePaths(id, slug, root)`; throw if `final.mp4` missing (`missing <path> - build the episode first`); throw if size > `MAX_VIDEO_BYTES` mentioning `300 MB`; read `upload.md` + `parseInstagramCaption`; read history + `episodeHistoryStatus`; unless `allowRepost`: throw on `published` (`episode <id> already published: <permalink or mediaId>`) and on `unresolvedIntent` (`episode <id> has an unresolved publish attempt (container <containerId>). Check @pumperpapst; if the Reel is not there, rerun with --allow-repost.`); `hasToken = existsSync(instagramPaths(root).tokenFile)`; `hasCloudflared = (opts.checkCloudflared ?? (() => findCloudflared()))()`.
  - `publishEpisode`:
    1. `token = await ensureTokenStore(paths.tokenFile, deps.fetchImpl, now())`; `client = deps.client ?? createInstagramClient(deps.fetchImpl)`.
    2. Start server (`startServer(preflight.finalPath)`) and tunnel (`startTunnel(server.localUrl)`), compute `videoUrl = new URL(new URL(server.localUrl).pathname, tunnel.publicUrl).toString()`, `await verifyUrl(videoUrl, preflight.finalBytes, deps.fetchImpl)`.
    3. `containerId = await client.createReelContainer({ igUserId: token.userId, accessToken: token.accessToken, videoUrl, caption: preflight.caption })`.
    4. Poll `client.getContainerStatus(containerId, token.accessToken)`: `FINISHED` breaks; `PUBLISHED` treated as already published → throw mentioning container; `ERROR`/`EXPIRED` → throw `container <id> status <status>`; `IN_PROGRESS` → if `now() >= deadline` throw timeout mentioning container, else `await sleep(pollIntervalMs)`.
    5. Append `publish-intent` (`at: now().toISOString()`).
    6. `mediaId = await client.publish(token.userId, containerId, token.accessToken)`; `media = await client.getMedia(mediaId, token.accessToken)`; build `PublishRecord` with `permalink: media.permalink`, `mediaProductType: media.mediaProductType`, `isAiGenerated: media.isAiGenerated === true`; append it.
    7. If `mediaProductType !== 'REELS'` throw after recording; if `!isAiGenerated` throw after recording with message to check/delete Reel in Instagram app (include mediaId).
    8. `finally`: close tunnel then server, even on errors.
  - `src/cli/episode-instagram.ts`: args `<id>`, `--send`, `--allow-repost`; usage `npm run episode:instagram -- <id> [--send] [--allow-repost]`. Dry-run prints episode, video path/size, account username from token store or `(not authorized - run npm run instagram:auth)`, caption, `AI label: yes (is_ai_generated=true)`, cloudflared ok/MISSING with `winget install Cloudflare.cloudflared`, history status, and `dry run - pass --send to publish`; exits 0. `--send` requires `hasToken` (error points to `npm run instagram:auth`) and `hasCloudflared`, calls `publishEpisode`, prints `published Reel: <permalink or mediaId>`. Errors → stderr + exit 1.
  - Add `"episode:instagram": "tsx src/cli/episode-instagram.ts"` to `package.json`.

- [ ] **Step 1: Write failing tests** in `publish.test.ts` (temp episode root helper writing `episodes/001-test/{upload.md,final.mp4}`, `.secrets/instagram-oauth.json`, `content/instagram/history.jsonl`):
  - preflight missing `final.mp4` throws; oversize file (mock/stat or sparse file > 300 MB via truncate? use small helper/injected limit? Instead create a temp file and `truncateSync` to `300 * 1024 * 1024 + 1` bytes) throws `300 MB`; missing caption throws; `hasToken` false when no token file, true when present; `checkCloudflared` injection sets `hasCloudflared`.
  - preflight duplicate: existing publish record and `allowRepost` false throws `already published`; unresolved intent throws `unresolved publish attempt`; `allowRepost: true` allows both.
  - publishEpisode happy path with fakes: fake server/tunnel URLs, verifyUrl records URL/bytes, fake client returns `IN_PROGRESS`, `FINISHED`, publish `MEDIA1`, media `{ mediaProductType: 'REELS', isAiGenerated: true, permalink: 'https://instagram.com/reel/x' }`; fake sleep; fresh token store with far-future expiry. Assert: history ends with `publish-intent` then `publish`; record fields; container input caption/videoUrl (`https://abc.trycloudflare.com/v/tok/final.mp4`) and AI flag via client input; tunnel and server closed.
  - status `ERROR` / timeout: no `publish-intent`/`publish` written, publish not called, tunnel/server closed.
  - publish rejects after intent: unresolved intent remains in history, cleanup ran.
  - read-back `isAiGenerated: false` (or mediaProductType not `REELS`): publish record still written with flag value; promise rejects mentioning AI label / check Instagram app.
  - token expiry: fresh token no refresh call; near-expiry token triggers refresh request and saved token used.
  - CLI smoke is not unit-tested; manual dry-run command is checked in Task 7.

- [ ] **Step 2: Run tests, verify FAIL** — `npx vitest run src/instagram/publish.test.ts`.

- [ ] **Step 3: Implement** `publish.ts` and `episode-instagram.ts`; add package script.

- [ ] **Step 4: Run tests, verify PASS** — `npx vitest run src/instagram/publish.test.ts`.

- [ ] **Step 5: Commit**

```bash
git add src/instagram/publish.ts src/instagram/publish.test.ts src/cli/episode-instagram.ts package.json
git commit -m "feat(instagram): episode:instagram publish flow with dry-run gate"
```

---

### Task 7: Factory skill docs and full verification

**Files:**
- Modify: `.claude/skills/pumper-papst-factory/SKILL.md` (Stage 9 / G5)

- [ ] **Step 1: Update Stage 9** to document the Instagram path: fill `## Instagram Reel` caption in `upload.md`, run `npm run episode:instagram -- <id>` dry-run, show output to human, only after explicit approval run `npm run episode:instagram -- <id> -- --send`; mention `npm run instagram:auth` one-time setup and `cloudflared` requirement. Keep the existing YouTube upload instructions.

- [ ] **Step 2: Run full verification:**
  - `npm test` — all tests pass.
  - `npx tsc --noEmit` — no type errors.
  - `npm run episode:instagram -- 001` — dry-run prints episode 001 video/caption/AI label/history and `dry run - pass --send to publish` (token/cloudflared may show missing until human setup, still exit 0).
  - Do **not** run `--send`; live publish is the human's G5 step after Meta app setup and `npm run instagram:auth`.

- [ ] **Step 3: Commit**

```bash
git add .claude/skills/pumper-papst-factory/SKILL.md
git commit -m "docs(instagram): document Reel upload in factory skill"
```

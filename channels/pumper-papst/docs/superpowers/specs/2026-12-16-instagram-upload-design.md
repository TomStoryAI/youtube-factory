# Pumper Papst — Automated Instagram Reel Upload — Design

**Date:** 2026-12-16
**Status:** Approved (2026-12-16)

## Intent and why

Pumper Papst is a German deadpan bodybuilding-church satire Shorts channel. Episode production is automated end-to-end (script → images → voice → captions → render → QA → YouTube upload sheet), and YouTube promo comments have their own tooling. Distribution is still YouTube-only: the channel's first episode, *Die Arche des Bizeps* (Predigt 001, the Noah episode), has not been posted to Instagram.

`content/channel/promo-plan.md` treats Instagram Reels as a mirror channel for the same 9:16 MP4, but the only instructions are manual app upload steps. The human wants a repeatable, automated Instagram upload path: publish each episode's finished render as an Instagram Reel under `@pumperpapst`, with the AI-generated content disclosure set, and use it for episode 001 first.

The human has:
- Meta Business Suite and an empty `@pumperpapst` Instagram profile.
- Chosen route **A**: a temporary public URL via a local static server + Cloudflare quick tunnel, not persistent object storage.

## Goals

- One-time `npm run instagram:auth`: authorized Instagram Login, long-lived token stored outside git, refreshed automatically.
- `npm run episode:instagram -- <id>` publishes `episodes/<id>-<slug>/final.mp4` as an Instagram Reel:
  - dry-run by default; `-- --send` actually publishes (G5 human gate);
  - caption read from the episode's `upload.md` (`## Instagram Reel` section);
  - `media_type=REELS` and `is_ai_generated=true` always set at container creation;
  - video exposed only for the duration of publishing through a local static server + `cloudflared` quick tunnel;
  - polls the container to `FINISHED`, publishes, records the media id/permalink in `content/instagram/history.jsonl`, then tears down the tunnel and server.
- Duplicate protection: refuse to publish an episode that already has a publish record, and fail safe on an ambiguous previous attempt via a `publish-intent` record written before `media_publish`.
- Post-publish verification: read the published media back (`permalink`, `media_product_type`, `is_ai_generated`) and fail loudly if the AI label is not confirmed as applied.
- Setup help printed when credentials/config are missing, in the same style as `promo:auth`.
- Episode 001 published to `@pumperpapst` as the first live use, with the Reel caption already drafted in `content/channel/promo-plan.md`.
- Unit tests with mocked HTTP/processes, matching the repo's colocated vitest pattern.

## Non-goals

- TikTok, YouTube API upload, Facebook Page / Facebook Login publishing, Stories, carousels, feed images.
- Scheduled/automatic posting or a daemon; posting stays a human-invoked `--send`.
- Instagram analytics, comments, DMs, or editing a published Reel.
- Persistent video hosting (R2/S3/CDN), resumable upload, or keeping past video URLs alive.
- Generating captions automatically; the caption is authored in `upload.md` like the rest of the upload sheet.
- Multi-account support or App Review for third-party accounts.
- Blind retry logic for failed container creation or publish.

## Anti-goals (failure even if it technically works)

- A Reel goes public without the human explicitly passing `--send`.
- The AI-generated content label is omitted (`is_ai_generated=true` is mandatory, not configurable off).
- The tunnel or local server stays running after the command exits, or the URL is guessable from the episode title alone.
- Meta fetches the wrong file or a truncated video (e.g. tunnel torn down before `FINISHED`, or server sends wrong `Content-Length`).
- Duplicate Reels for the same episode, or a publish succeeds but no history record is written.
- Tokens, app secrets, or the full auth code are printed to logs or committed.

## Constraints

- **Platform:** Instagram API with Instagram Login (Business Login for Instagram), base `https://graph.instagram.com`. No Facebook Page is needed; `@pumperpapst` must be a Professional (Business/Creator) account. Permissions `instagram_business_basic`, `instagram_business_content_publish`. Standard access suffices for the app owner's own account.
- **Publishing API:** `POST /<version>/<IG_ID>/media` (`media_type=REELS`, `video_url`, `caption`, `is_ai_generated=true`) → `GET /<container-id>?fields=status_code` until `FINISHED` → `POST /<IG_ID>/media_publish` with `creation_id`. Limit 100 API-published posts / 24 h. Media must be publicly reachable over HTTPS; Meta fetches it with cURL during processing. Containers expire after 24 h.
- **Video:** episode 001 `final.mp4` is 1080×1920, 30 fps, 58 s, 96 MB. Meta accepts MP4/MOV up to 300 MB, 23–60 fps, 9:16 recommended.
- **Auth:** Instagram Login OAuth with the Instagram App ID/App Secret from the Meta app dashboard. Short-lived code exchange → long-lived user token (~60 days) → refresh via `ig_refresh_token`. Redirect URI must be registered exactly in the Meta app. Loopback `http://127.0.0.1` appears to work in practice but Meta's behavior is inconsistent; the redirect URI is therefore stored in the client config, and `--manual` works with any registered HTTPS URI (e.g. `https://localhost:8723/callback` whose page fails to load, with the human copying the address bar URL).
- **Temporary URL:** `cloudflared tunnel --url http://127.0.0.1:<port>` quick tunnel (no Cloudflare account), installed once by the human (`winget install Cloudflare.cloudflared`). PC and tunnel must stay alive for the 1–5 minutes Meta takes to process the video.
- **Repo:** Windows 11, TypeScript ESM, `tsx` CLIs in `src/cli/`, domain modules in `src/<area>/` with colocated vitest tests, scripts named `<area>:<verb>` in `package.json`, zod for schemas where useful, human-facing content under `episodes/<id>-<slug>/` and `content/`. Credentials live in `.secrets/` (already gitignored). Follow existing promo patterns (`src/promo/`, `src/cli/promo-auth.ts`).
- **Language:** CLI/setup help and user-facing messages in German or English consistent with existing CLIs; caption is German.

## Approaches considered

### Upload mechanism

- **Manual upload (rejected for this project):** post `final.mp4` in the Instagram app in ~10 minutes. Zero code, but not repeatable and was not what the human picked.
- **B (chosen): Instagram Content Publishing API + temporary public URL.** Automates every episode. Chosen by the human.

### Temporary public URL

- **A (chosen): local static server + Cloudflare quick tunnel.** No account, no extra copy of the video, private-by-obscurity URL with a random path token; the CLI owns the tunnel lifecycle and tears it down after publish. Cost: one `cloudflared` install and the PC must stay online during processing.
- **B (rejected): public temp file host.** No install, but 96 MB size limits, unreliable hosts/expiry, no guaranteed deletion, and uploads a copy to a third party.

Why A: it keeps the bytes local until Meta fetches them, has no persistent storage to manage, and is reusable unchanged for later episodes.

## Design

### New modules and commands

| Command | Module | What it does |
|---|---|---|
| `npm run instagram:auth` | `src/cli/instagram-auth.ts` + `src/instagram/auth.ts` | One-time OAuth against Instagram Login; exchanges code for short-lived then long-lived token; calls `/me` to confirm username/id; saves `.secrets/instagram-oauth.json`. `--manual` prints the auth URL and accepts the pasted redirect URL/code instead of a loopback listener. |
| `npm run episode:instagram -- <id> [--send] [--allow-repost]` | `src/cli/episode-instagram.ts` + `src/instagram/*` | Dry-run by default: validates episode file, caption, token, and `cloudflared`; prints what would be posted. With `--send`: starts server + tunnel, creates container, polls, publishes, verifies, records history, cleans up. |
| `npm run episode:upload` (existing) | `src/upload/sheet.ts` | Template gains an `## Instagram Reel` section so every new episode has a caption slot. |

Domain code under `src/instagram/`:

- `paths.ts` — `content/instagram/history.jsonl`, `.secrets/instagram-client.json` (Instagram App ID/Secret), `.secrets/instagram-oauth.json` (token store), episode upload sheet resolution.
- `auth.ts` — auth URL, code→short-lived→long-lived exchange, refresh, token load/save, `ensureAccessToken` refreshing when the token is near expiry (e.g. < 7 days) and saving the refreshed token.
- `caption.ts` — parse the `## Instagram Reel` section from `upload.md` (blockquote lines joined with newlines, trimmed; error when missing/empty).
- `api.ts` — Instagram Graph API client with injectable `fetch`: create Reel container, poll container status, publish, fetch media permalink/metadata. Typed errors carrying the API error message, no token logging.
- `history.ts` — append-only JSONL read/append; `hasPublishedEpisode`.
- `tunnel.ts` — local HTTP static server for `final.mp4` (GET/HEAD, `Content-Type: video/mp4`, `Content-Length`, supports range requests if needed, random unguessable URL path), spawn/parse `cloudflared` quick-tunnel URL, verify URL reachability, kill child process on all exit paths.
- `publish.ts` — orchestration used by the CLI (preflight checks, dry-run summary, publish flow, cleanup in `finally`).

### Credentials and files

- `.secrets/instagram-client.json`:
  ```json
  { "instagramAppId": "...", "instagramAppSecret": "...", "redirectUri": "http://127.0.0.1:8723/callback" }
  ```
  Created by the human from the Meta app dashboard. `redirectUri` is the exact value registered in the Meta app; default loopback mode expects the `http://127.0.0.1:8723/callback` value, while `--manual` uses whatever `redirectUri` is configured (e.g. an HTTPS URL) for both the auth URL and the code exchange. Missing file → setup help text (where to create the Meta app, add Instagram Login product, add `@pumperpapst`, register the redirect URI, save the file).
- `.secrets/instagram-oauth.json`:
  ```json
  {
    "accessToken": "...",
    "expiresAt": "2026-...",
    "userId": "...",
    "username": "pumperpapst",
    "scopes": ["instagram_business_basic", "instagram_business_content_publish"]
  }
  ```
- `content/instagram/history.jsonl`, append-only events:
  ```json
  { "kind": "publish-intent", "at": "<ISO>", "episodeId": "001",
    "slug": "die-arche-des-bizeps", "containerId": "..." }
  { "kind": "publish", "at": "<ISO>", "episodeId": "001", "slug": "die-arche-des-bizeps",
    "containerId": "...", "mediaId": "...", "permalink": "...", "username": "pumperpapst",
    "caption": "...", "mediaProductType": "REELS", "isAiGenerated": true }
  ```
  `publish-intent` is appended immediately before `media_publish`; `publish` is appended only after the API returns a media id and the read-back verification runs. An intent with no matching `publish` record means the outcome is unknown: the CLI refuses to publish that episode again and tells the human to check `@pumperpapst`, then rerun with `--allow-repost` only if it is definitely not there. `--allow-repost` bypasses the duplicate/intent block deliberately.
- `episodes/<id>-<slug>/upload.md` gets a new section:
  ```markdown
  ## Instagram Reel

  **Caption:**
  > Gott sprach: „Noah. Pump mir eine Arche." Wer Leg Day skippt, wird von Gott geskippt.
  > Predigt 001 des Pumper Papstes.
  > #bodybuilding #gymtok #neverSkipLegDay #bibel #gymhumor #meme #fitnesshumor
  ```
  For 001 this is filled from the caption already in `content/channel/promo-plan.md`.

### Publish flow (`episode:instagram`)

1. Resolve episode (existing episode resolution helpers), find `final.mp4`; error if missing.
2. Preflight: file size ≤ 300 MB; caption parses non-empty; no `publish` record and no unresolved `publish-intent` for the episode in `history.jsonl` (unless `--allow-repost`); token file exists (auth missing → point to `instagram:auth`); `cloudflared` found on PATH (dry-run reports missing but still shows the plan; `--send` fails before opening a tunnel).
3. Dry-run (default): print episode, file path/size, username from token store, caption, AI label = on, duplicate status; exit 0.
4. `--send`:
   - Ensure a valid access token (refresh if near expiry).
   - Start local server on `127.0.0.1` random port with a random path token, e.g. `/v/<random>/001.mp4`.
   - Spawn `cloudflared tunnel --url http://127.0.0.1:<port> --no-autoupdate`, parse the `https://<random>.trycloudflare.com` URL (timeout ~30 s), verify `HEAD` of the full video URL returns 200 with expected length.
   - Create Reel container with `media_type=REELS`, `video_url=<tunnel>/v/<random>/001.mp4`, `caption`, `is_ai_generated=true`.
   - Poll container `status_code` every few seconds until `FINISHED` (max ~5 minutes); on `ERROR`/`EXPIRED` or timeout: fail, report container id, clean up, do not publish.
   - Append `publish-intent` with the finished container id.
   - Publish with `creation_id`; read back the published media (`permalink`, `media_product_type`, `is_ai_generated`) to verify it is a Reel and that the AI label is applied; append the `publish` record.
   - If the read-back shows `is_ai_generated` is not true, report an error telling the human to check/delete the Reel in the Instagram app; the `publish` record is still written (with `isAiGenerated: false`) so the episode is not posted twice. Any error timed out or lost after `publish-intent` was written leaves the intent unresolved and blocks automatic reposting.
   - Print media id and permalink.
   - `finally`: kill `cloudflared`, close HTTP server. No retries of create/publish; after a failed pre-publish attempt the human reruns `--send`.
5. Errors are reported plainly; secrets never printed.

### Auth flow (`instagram:auth`)

- Read `.secrets/instagram-client.json`; missing → setup help.
- Default loopback: expects `redirectUri` `http://127.0.0.1:8723/callback` (must be registered byte-for-byte in the Meta app), local HTTP listener captures `code`/`state`, `state` is randomized and checked.
- `--manual`: print the authorization URL using the configured `redirectUri`; the human opens it, lets the browser land on (or fail to load) that registered URI, and pastes the full redirect URL or code; extract `code` and exchange it with the same `redirectUri`. This is the fallback if Meta rejects an HTTP loopback URI in the app settings (register an HTTPS URI such as `https://localhost:8723/callback` in both Meta and the client file).
- Exchange `code` at `https://api.instagram.com/oauth/access_token` for a short-lived token, then exchange that at `https://graph.instagram.com/access_token?grant_type=ig_exchange_token` for the ~60-day token.
- Call `GET https://graph.instagram.com/.../me?fields=user_id,username` (or equivalent) to confirm the authorized account is `@pumperpapst` and store the user id/username; print username for confirmation.
- Save token store; never print token or app secret.
- Token refresh: `GET https://graph.instagram.com/refresh_access_token?grant_type=ig_refresh_token&access_token=...`, saving the new token/expiry.

### First-episode runbook (001, `@pumperpapst`)

1. Human: switch `@pumperpapst` to Professional/Business; create a Meta developer app with the Instagram Login product, add the account, register the redirect URI, copy Instagram App ID/Secret into `.secrets/instagram-client.json`; install `cloudflared`.
2. Human: run `npm run instagram:auth`; confirm it prints `pumperpapst`.
3. Code: add the `## Instagram Reel` section to `episodes/001-die-arche-des-bizeps/upload.md` (caption from `promo-plan.md`).
4. `npm run episode:instagram -- 001` → review dry-run output.
5. Human approves (G5; ideally 17–20 Uhr German time): `npm run episode:instagram -- 001 -- --send`.
6. Verify on Instagram that the Reel is visible, caption correct, AI label present, and history record written.

### Testing

- Unit tests (vitest, mocked `fetch`/child process):
  - auth URL/state, code exchange, long-lived exchange, refresh, expiry threshold;
  - caption parser (valid section, blockquote joining, missing/empty section);
  - API client: create container params include `media_type=REELS`, `is_ai_generated=true`, `video_url`, `caption`; polling `IN_PROGRESS` → `FINISHED`; `ERROR`/timeout stops without calling publish; publish call body; read-back verification passes on `REELS` + `is_ai_generated=true` and fails loudly when the label is not confirmed;
  - history read/append, duplicate refusal, and unresolved `publish-intent` blocking (and `--allow-repost` bypass);
  - tunnel: URL parsing from cloudflared logs, static server serves only the video path with correct headers, unknown path 404;
  - preflight: missing final.mp4, oversized file, missing caption, already published, missing auth/cloudflared.
- Live verification is manual on episode 001: `instagram:auth`, dry-run, then real `--send`.

## Calls made in this design (please flag any you disagree with)

- Route A: local server + `cloudflared` quick tunnel; no persistent hosting.
- Instagram API with Instagram Login only (no Facebook Page path).
- Scripts named `instagram:auth` and `episode:instagram`; dry-run default with `--send`.
- Caption lives in a new `## Instagram Reel` section of each episode's `upload.md`; 001 gets the `promo-plan.md` caption.
- `is_ai_generated=true` is always sent; not configurable.
- History is append-only `content/instagram/history.jsonl` with `publish-intent` before `media_publish` and `publish` after verification; duplicate episodes and unresolved intents refuse unless `--allow-repost`.
- Post-publish API read-back verifies `media_product_type` and `is_ai_generated`; a failed confirmation is a loud error with human check/delete in the app (the API cannot undo a publish).
- Redirect URI lives in `.secrets/instagram-client.json`; default loopback port 8723 plus `--manual` paste fallback that works with any registered HTTPS URI.
- No automatic retries for container creation/publish.

## What's left to the builder

- Verify the current Graph API version to pin and exact OAuth/long-lived/refresh request shapes and `/me` fields for Instagram Login at implementation time.
- Exact `cloudflared` log parsing, spawn/kill details on Windows, and tunnel readiness timeout/poll schedule.
- Whether range requests are needed for Meta's fetch; minimal static server details.
- Exact CLI flag parsing/help output and setup-help text; where episode id resolution helpers live.
- Exact preflight checks (e.g. whether to reuse existing ffmpeg/ffprobe helpers for 9:16/size checks).
- Updating `.claude/skills/pumper-papst-factory/SKILL.md` Stage 9 (G5) with the Instagram commands.
- Test cases and fixture shapes.

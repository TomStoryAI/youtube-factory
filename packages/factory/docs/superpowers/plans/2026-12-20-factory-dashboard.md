# YouTube Factory — Shared Multi-Channel Dashboard Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Move the Pumper-Papst dashboard into a new top-level `youtube-factory` package that serves every channel found next to it (currently `pumper-papst` and `wissens-walter`), with a channel switcher and per-channel configuration.

**Architecture:** `youtube-factory/` owns dashboard server, page, stats collectors, and comment-reply logic once. Channels are sibling project folders discovered by convention (`<project>/channel.json`, else `<project>/channels/*/channel.json`). Everything is parameterized by a `ChannelInfo` (project root, parsed config, capabilities). `pumper-papst` keeps thin re-export shims for promo modules its CLI still imports.

**Tech Stack:** Node 22, TypeScript ESM, `tsx`, `vitest`, Node `http`, plain HTML/CSS/JS, `playwright-core` (TikTok reply only).

**Spec:** `youtube-factory/docs/superpowers/specs/2026-12-20-factory-dashboard-design.md`

All paths below are relative to `<repo>\` unless noted.

## Global Constraints

- No dashboard copies: exactly one copy of the code, in `youtube-factory/src`.
- No hard-coded channel values in `youtube-factory` code: no `UCDYuYD2jEMrWHX7BQssVc0w`, no `'pumperpapst'` default account, no "Pumper Papst" / "Prediger" prompt text.
- Server binds `127.0.0.1` only; POST routes keep loopback-host, same-origin, `application/json`, 64 KB body limits; tokens never appear in HTML/JSON/logs/commits (`.secrets/` gitignored).
- No new runtime dependencies beyond `playwright-core` (already in pumper-papst).
- `pumper-papst` must stay green: `npx tsc --noEmit` and `npx vitest run` pass there after every task.
- Factory: `npx tsc --noEmit` and `npx vitest run` pass in `youtube-factory/` after every task.
- Commit in `youtube-factory` (own git repo, `git init` in Task 1) and in `pumper-papst` (existing repo with unrelated dirty files — stage only the paths this plan names).
- `wissens-walter` is not a git repo — its changes are edited in place (Tasks 8).

## Review Focus

- A sibling folder with malformed JSON, a duplicate slug, or no usable config → startup still succeeds, the channel is skipped and listed in `errors`, other channels serve normally (Task 3).
- A channel with only the shared YouTube read token (no `<project>/.secrets/youtube-oauth.json`) → stats/comments/suggestions work, YouTube reply is refused with the `youtube:auth` hint before any API call (Tasks 5, 6).
- A platform marked `status: "todo"` while a stale token file or history file exists → that platform is never collected and no fetch is made for it (Task 4).
- Two channels with different roots/tokens → separate caches, separate comment history files, separate Google/TikTok calls; data from one channel never appears under the other (Task 6).
- Missing or unknown `channel` on `/api/stats` (404) or POST routes (400 missing / 404 unknown) → never silently falls back to the first channel (Task 6).

---

### Task 1: Scaffold the factory package

**Files:**
- Create: `youtube-factory/package.json`
- Create: `youtube-factory/tsconfig.json`
- Create: `youtube-factory/vitest.config.ts`
- Create: `youtube-factory/.gitignore`
- Create: `youtube-factory/src/smoke.test.ts`

**Interfaces:**
- Produces: npm scripts `test`, `dashboard`, `youtube:auth`; runnable `npx tsc --noEmit` / `npx vitest run` in `youtube-factory/`.

- [ ] **Step 1: Write the package files**

`youtube-factory/package.json`:
```json
{
  "name": "youtube-factory",
  "version": "0.1.0",
  "private": true,
  "type": "module",
  "description": "YouTube Factory — shared multi-channel dashboard",
  "scripts": {
    "test": "vitest run",
    "dashboard": "tsx src/cli/dashboard.ts",
    "youtube:auth": "tsx src/cli/youtube-auth.ts"
  },
  "dependencies": {
    "playwright-core": "^1.66.0"
  },
  "devDependencies": {
    "@types/node": "^26.6.11",
    "tsx": "^4.23.15",
    "typescript": "^7.0.2",
    "vitest": "^5.1.2"
  }
}
```

`youtube-factory/tsconfig.json`: same compilerOptions as `pumper-papst/tsconfig.json` (target ES2022, module ESNext, moduleResolution bundler, strict, esModuleInterop, skipLibCheck, forceConsistentCasingInFileNames, resolveJsonModule, allowSyntheticDefaultImports, noEmit, `types: ["node"]`) with `"include": ["src"]`.

`youtube-factory/vitest.config.ts`:
```ts
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['src/**/*.test.ts'],
    environment: 'node',
  },
});
```

`youtube-factory/.gitignore`:
```text
node_modules/
.secrets/
.cache/
```

`youtube-factory/src/smoke.test.ts`: copy `pumper-papst/src/smoke.test.ts`.

- [ ] **Step 2: Install deps via junction + init git**

```bash
cd <repo>/youtube-factory
cmd //c "mklink /J node_modules ..\\pumper-papst\\node_modules"
git init
```

- [ ] **Step 3: Verify**

Run in `youtube-factory/`: `npx tsc --noEmit` → exit 0; `npx vitest run` → 1 file, 1 test passes.

- [ ] **Step 4: Commit**

```bash
git add .gitignore package.json tsconfig.json vitest.config.ts src/smoke.test.ts
git commit -m "chore: scaffold youtube-factory package"
```

---

### Task 2: Move shared modules from pumper-papst into the factory

Move the working-tree versions (several are modified but uncommitted in pumper-papst — copy the files, not `git show`).

**Files:**
- Create (moved): `youtube-factory/src/youtube/client.ts` ← `pumper-papst/src/promo/youtube.ts`; `youtube/auth.ts` ← `promo/auth.ts`; `promo/paths.ts` ← `promo/paths.ts`; `promo/history.ts` ← `promo/history.ts`
- Create (moved): `youtube-factory/src/stats/{collect,comments,instagram,promo,tiktok,tiktok-comments,types,youtube}.ts` + tests `{collect,comments,instagram,promo,tiktok,tiktok-comments,youtube}.test.ts`
- Create (moved): `youtube-factory/src/comments/{history,paths,reply,suggest,tiktok-reply}.ts` + tests `{history,reply,suggest}.test.ts`
- Create (moved): `youtube-factory/src/dashboard/{server.ts,page.html,server.test.ts}`
- Create (moved): `youtube-factory/src/cli/{dashboard.ts,dashboard.test.ts}`
- Create (moved tests): `youtube-factory/src/youtube/client.test.ts` ← `promo/youtube.test.ts`; `src/youtube/auth.test.ts` ← `promo/auth.test.ts`; `src/promo/paths.test.ts` ← `promo/paths.test.ts`
- Create: `youtube-factory/src/paths.ts`, `youtube-factory/src/paths.test.ts`
- Modify in pumper-papst: `src/promo/{youtube,auth,paths,history}.ts` become shims; `src/cli/comments-history.ts`; `src/cli/episode-success.ts`; `src/stats/success.ts`; `src/stats/success.test.ts`; `package.json` (`dashboard` script)
- Delete in pumper-papst: moved files and `src/dashboard/`, `src/comments/` directories, `src/promo/{youtube,auth,paths}.test.ts`

**Interfaces:**
- Produces: `src/paths.ts`:
  ```ts
  export function instagramTokenFile(root?: string): string; // <root>/.secrets/instagram-token.txt (posix slashes)
  export function youtubeOwnTokenFile(root?: string): string; // <root>/.secrets/youtube-oauth.json
  export function commentsVoiceFile(root?: string): string;   // <root>/content/comments/voice.md
  ```
- Produces: factory modules at the same relative layout as before (`../youtube/client`, `../youtube/auth`, `../promo/paths`, `../promo/history`).

- [ ] **Step 1: Copy the files**

```bash
cd <repo>
mkdir -p youtube-factory/src/{youtube,promo,stats,comments,dashboard,cli}
cp pumper-papst/src/promo/youtube.ts youtube-factory/src/youtube/client.ts
cp pumper-papst/src/promo/auth.ts youtube-factory/src/youtube/auth.ts
cp pumper-papst/src/promo/youtube.test.ts youtube-factory/src/youtube/client.test.ts
cp pumper-papst/src/promo/auth.test.ts youtube-factory/src/youtube/auth.test.ts
cp pumper-papst/src/promo/paths.ts pumper-papst/src/promo/paths.test.ts youtube-factory/src/promo/
cp pumper-papst/src/promo/history.ts youtube-factory/src/promo/
cp pumper-papst/src/stats/{collect,comments,instagram,promo,tiktok,tiktok-comments,types,youtube}.ts \
   pumper-papst/src/stats/{collect,comments,instagram,promo,tiktok,tiktok-comments,youtube}.test.ts \
   youtube-factory/src/stats/
cp pumper-papst/src/comments/*.ts youtube-factory/src/comments/
cp pumper-papst/src/dashboard/* youtube-factory/src/dashboard/
cp pumper-papst/src/cli/dashboard.ts pumper-papst/src/cli/dashboard.test.ts youtube-factory/src/cli/
```

- [ ] **Step 2: Rewrite imports inside `youtube-factory/src`**

- `from '../promo/youtube'` → `from '../youtube/client'` (stats/*.ts + their tests, comments/reply.ts, comments/reply.test.ts)
- `from '../promo/auth'` → `from '../youtube/auth'` (stats/collect.ts, comments/reply.ts)
- `from '../instagram/config'` → `from '../youtube/client'` (stats/instagram.ts, stats/instagram.test.ts, stats/collect.test.ts)
- `from './youtube'` → `from './client'` inside `src/youtube/auth.ts`; in `src/youtube/auth.test.ts` import from `./auth` and type `FetchLike` from `./client`
- `from './youtube'` → `from './client'` inside `src/youtube/client.test.ts`
- `from '../instagram/paths'` → `from '../paths'`; replace `instagramPaths(root).unifiedTokenFile` with `instagramTokenFile(root)` (stats/collect.ts, comments/reply.ts)

Write `youtube-factory/src/paths.ts`:
```ts
import { posix } from 'node:path';

function at(root: string, ...parts: string[]): string {
  return posix.join(root.replace(/\\/g, '/'), ...parts);
}
export function instagramTokenFile(root = ''): string {
  return at(root, '.secrets', 'instagram-token.txt');
}
export function youtubeOwnTokenFile(root = ''): string {
  return at(root, '.secrets', 'youtube-oauth.json');
}
export function commentsVoiceFile(root = ''): string {
  return at(root, 'content', 'comments', 'voice.md');
}
```
`src/paths.test.ts`: asserts all three return the expected posix paths for `''`, `'/repo'`, and `'C:\\repo'`.

- [ ] **Step 3: Remove moved files from pumper-papst and add shims**

Delete in `pumper-papst`: `src/dashboard/` (whole dir), `src/comments/` (whole dir), `src/stats/{collect,comments,instagram,promo,tiktok,tiktok-comments,types,youtube}.ts` and their 7 test files, `src/cli/dashboard.ts`, `src/cli/dashboard.test.ts`, `src/promo/{youtube,auth,paths}.test.ts`.

Replace the four promo modules with shims:
```ts
// pumper-papst/src/promo/youtube.ts
export * from '../../../youtube-factory/src/youtube/client';
// pumper-papst/src/promo/auth.ts
export * from '../../../youtube-factory/src/youtube/auth';
// pumper-papst/src/promo/paths.ts
export * from '../../../youtube-factory/src/promo/paths';
// pumper-papst/src/promo/history.ts
export * from '../../../youtube-factory/src/promo/history';
```

Update pumper-papst references:
- `src/cli/comments-history.ts`: import from `'../../../youtube-factory/src/comments/history'` and `'../../../youtube-factory/src/comments/paths'`.
- `src/cli/episode-success.ts`: `import { collectForProject } from '../../../youtube-factory/src/stats/collect';` and call `collectForProject(process.cwd())` instead of `collectDashboard()`.
- `src/stats/success.ts` and `src/stats/success.test.ts`: `import type { DashboardData } from '../../../youtube-factory/src/stats/types';`
- `package.json`: `"dashboard": "tsx ../youtube-factory/src/cli/dashboard.ts"` (the `--channel pumper-papst` flag is added in Task 8).

- [ ] **Step 4: Verify both packages**

Run in `youtube-factory/`: `npx tsc --noEmit` (exit 0) and `npx vitest run` (all moved tests pass — the old pumper defaults are still in place at this task).
Run in `pumper-papst/`: `npx tsc --noEmit` (exit 0) and `npx vitest run` (remaining pumper tests pass; promo/cli tests still green through the shims).

- [ ] **Step 5: Commit**

In `youtube-factory`: stage `src/` and commit `"refactor: move dashboard, stats and comment modules from pumper-papst"`.
In `pumper-papst`: `git add` only the paths from Step 3 and commit `"refactor: share dashboard/stats/comments modules from youtube-factory"`.

---

### Task 3: Channel config and discovery

**Files:**
- Create: `youtube-factory/src/channels/types.ts`, `config.ts`, `discover.ts`, `config.test.ts`, `discover.test.ts`

**Interfaces:**
- Produces (types.ts):
  ```ts
  export interface RawChannelConfig {
    slug?: string; name?: string; handle?: string; cdpPort?: number;
    youtube?: { channelId?: string; status?: string; [k: string]: unknown };
    instagram?: { account?: string; status?: string; [k: string]: unknown };
    tiktok?: { account?: string; status?: string; cdpPort?: number; [k: string]: unknown };
    [k: string]: unknown;
  }
  export interface ChannelCapabilities {
    youtube: boolean; youtubeReplies: boolean; instagram: boolean; tiktok: boolean; promo: boolean;
  }
  export interface ChannelInfo {
    slug: string; name: string; handle: string;
    projectRoot: string;   // absolute project folder
    configDir: string;     // absolute folder containing channel.json
    config: RawChannelConfig;
    capabilities: ChannelCapabilities;
  }
  ```
- Produces (config.ts):
  ```ts
  export const FACTORY_ROOT: string;              // resolve(import.meta.dirname, '../..')
  export const DEFAULT_SHARED_SECRETS_DIR: string; // join(FACTORY_ROOT, '.secrets')
  export function resolveChannel(input: { projectRoot: string; config: RawChannelConfig; configDir?: string }): ChannelInfo;
  export function tiktokCdpPort(channel: ChannelInfo, env?: NodeJS.ProcessEnv): string;
  ```
- Produces (discover.ts):
  ```ts
  export interface DiscoverOptions { channelsDir?: string; factoryRoot?: string; }
  export interface DiscoverResult { channels: ChannelInfo[]; errors: string[]; }
  export function discoverChannels(options?: DiscoverOptions): DiscoverResult;
  export function loadProjectChannel(projectRoot: string): ChannelInfo;
  ```

- [ ] **Step 1: Write failing tests `src/channels/config.test.ts`**

Tests with temp `mkdtempSync` project roots:
1. `resolveChannel` derives slug/name/handle from defaults: slug = config.slug or basename(projectRoot); name = config.name or slug; handle = config.handle or `''`; `configDir` defaults to `projectRoot`.
2. Capabilities: all `done` with ids + `content/promo/config.json` created → all true except `youtubeReplies` (no `.secrets/youtube-oauth.json`); create `.secrets/youtube-oauth.json` → `youtubeReplies` true.
3. `status: 'todo'` disables instagram/tiktok even when an account is set; empty channelId disables youtube and youtubeReplies; missing promo config disables promo.
4. `tiktokCdpPort`: `TT_CDP_PORT` env wins; else `config.tiktok.cdpPort`; else `config.cdpPort`; else `'9222'`; empty-string env ignored.

- [ ] **Step 2: Run tests → FAIL (module missing)**

- [ ] **Step 3: Implement types.ts + config.ts**

Capability rules (exact):
- `youtube = nonEmpty(config.youtube?.channelId) && config.youtube?.status !== 'todo'`
- `youtubeReplies = youtube && existsSync(join(projectRoot, '.secrets', 'youtube-oauth.json'))`
- `instagram = nonEmpty(config.instagram?.account) && config.instagram?.status !== 'todo'`
- `tiktok = nonEmpty(config.tiktok?.account) && config.tiktok?.status !== 'todo'`
- `promo = existsSync(join(projectRoot, 'content', 'promo', 'config.json'))`
`projectRoot`/`configDir` are stored as `resolve(...)` absolute paths. `tiktokCdpPort`: `const envPort = env.TT_CDP_PORT?.trim(); return envPort || String(channel.config.tiktok?.cdpPort ?? channel.config.cdpPort ?? '9222')`.

- [ ] **Step 4: Write failing tests `src/channels/discover.test.ts`**

Use a temp `channelsDir` with a `factoryRoot` inside it:
1. `alpha/channel.json` (root config) → one channel, `projectRoot` = alpha.
2. `gamma/channels/g1/channel.json` (+ `g2`) → channels g1 and g2, both `projectRoot` = gamma, `configDir` = the nested folder.
3. Skips: `node_modules/`, `.hidden/`, the factory folder itself (a `channel.json` inside it is ignored), plain folders without configs.
4. Malformed JSON in one sibling → not thrown; other channels returned; `errors` has one entry mentioning the folder.
5. Duplicate slug (two configs with same `slug`) → first kept, second skipped, `errors` mentions duplicate.
6. Output sorted by `name`.
7. `loadProjectChannel(root)` loads root `channel.json`; falls back to a single nested config; throws `no channel.json found` when none; throws when multiple nested configs exist.
8. Discovery against the real parent folder (no options) returns both `pumper-papst` and `wissens-walter`? — skip this assertion; real configs are added in Task 8.

- [ ] **Step 5: Run tests → FAIL, implement discover.ts, run → PASS**

Discovery algorithm: for each direct child directory of `channelsDir` (default `resolve(factoryRoot, '..')`), skip the factory folder (same resolved path), names starting with `.`, and `node_modules`. Root `channel.json` → parse and `resolveChannel`; else read `<dir>/channels/*/channel.json` (each folder containing `channel.json`). Parse/shape errors are caught per config and pushed to `errors` as `` `${path}: ${message}` ``. Valid config must be a plain object (else error `channel.json is not a JSON object`). Duplicate slug: keep the first, push `` duplicate slug "<slug>" in <path> (already <first configDir>), skipped ``. Sort `channels` by `(a, b) => a.name.localeCompare(b.name, 'de')`.

- [ ] **Step 6: Verify + commit**

`npx tsc --noEmit` + `npx vitest run` in factory. Commit `"feat(channels): channel.json resolution, capabilities and sibling discovery"`.

---

### Task 4: Parameterize collectors

**Files:**
- Modify: `youtube-factory/src/stats/youtube.ts`, `comments.ts`, `tiktok.ts`, `tiktok-comments.ts`, `collect.ts` and their tests

**Interfaces:**
- Produces: `collectYouTubeStats(input: { token: string; channelId: string; fetchImpl?: FetchLike })`; no `YOUTUBE_CHANNEL_ID` export.
- Produces: `collectTikTokStats(input: { root: string; account: string; fetchImpl?: FetchLike })`; `resolveTikTokAccount`, `DEFAULT_ACCOUNT`, `readConfiguredAccount` deleted.
- Produces: `collectTikTokComments(options: { root: string; account: string; fetchImpl?: FetchLike })`.
- Produces: `CollectCommentsOptions` = `{ youtubeToken: string | null; instagramToken: string | null; channelId: string; tiktokAccount: string; enabled: { youtube: boolean; instagram: boolean; tiktok: boolean }; root?: string; fetchImpl?: FetchLike; youtubeClient?: ...; tiktokCollector?: ... }`.
- Produces:
  ```ts
  export interface CollectDashboardOptions {
    channel: ChannelInfo;
    fetchImpl?: FetchLike;
    now?: () => Date;
    getYouTubeToken?: () => Promise<string>;
    readInstagramToken?: () => string;
    sharedSecretsDir?: string; // default DEFAULT_SHARED_SECRETS_DIR
  }
  export async function collectDashboard(options: CollectDashboardOptions): Promise<DashboardData>;
  export async function collectForProject(projectRoot: string, options?: Omit<CollectDashboardOptions, 'channel'>): Promise<DashboardData>;
  ```

- [ ] **Step 1: Update call sites/tests to the new signatures (they fail first)**

- `youtube.ts`: `channelId` required in the input type; delete `YOUTUBE_CHANNEL_ID` and the `?? YOUTUBE_CHANNEL_ID` default. `youtube.test.ts`: pass `channelId: 'UC1'` in the two error tests that omitted it.
- `tiktok.ts`: `account` required in input; use it directly rather than `resolveTikTokAccount`. `tiktok.test.ts`: pass `account: 'pumperpapst'` in the four `collectTikTokStats` calls.
- `tiktok-comments.ts`: `account` required; drop the `resolveTikTokAccount` import. `tiktok-comments.test.ts`: pass `account: 'pumperpapst'` in the four calls.
- `comments.ts`: remove `YOUTUBE_CHANNEL_ID`; `channelId`, `tiktokAccount`, `enabled` required. A disabled platform returns `{ comments: [], warning: null }` without reading tokens or calling fetch (YouTube/Instagram) or the TikTok collector. `collectComments` passes `{ root, account: options.tiktokAccount, fetchImpl }` to `collectTikTokComments`. `comments.test.ts`: add the new fields to existing calls (tests exercising one platform enable that one and set the others per what they assert — e.g. missing-token warning tests keep that platform enabled); add a test that a disabled platform with a `tiktokCollector` spy is never called and returns empty + null warning.
- `collect.ts`: implement per the Interfaces block:
  - `const root = channel.projectRoot; const caps = channel.capabilities; const shared = options.sharedSecretsDir ?? DEFAULT_SHARED_SECRETS_DIR;`
  - YouTube token (only when `caps.youtube`): default getter picks `process.env.YOUTUBE_TOKEN_FILE` (if non-empty) → `youtubeOwnTokenFile(root)` if it exists → `join(shared, 'youtube-oauth.json')`, then `ensureToken(path)`. Token errors captured as today.
  - Instagram token (only when `caps.instagram`): default reader `readFileSync(instagramTokenFile(root),'utf8')` with ENOENT → `''`.
  - Promo only when `caps.promo` (reads `promoPaths(root).history` / `targets.json`). TikTok only when `caps.tiktok` with `account = channel.config.tiktok!.account!.trim().replace(/^@/, '')`.
  - Comments: `collectComments({ youtubeToken, instagramToken, channelId: channel.config.youtube?.channelId ?? '', tiktokAccount: (channel.config.tiktok?.account ?? '').trim().replace(/^@/, ''), enabled: { youtube: caps.youtube, instagram: caps.instagram, tiktok: caps.tiktok }, root, fetchImpl })`.
  - Disabled section → `null` data and `null` error. Redaction list stays `[youtubeToken, instagramToken]` filtered.
  - `collectForProject(projectRoot, options)` = `collectDashboard({ channel: loadProjectChannel(resolve(projectRoot)), ...options })`.
- `collect.test.ts`: keep all existing scenarios, adapted:
  - `fixtureRoot` also writes `content/promo/config.json` (`'{}'`).
  - Helper `fixtureChannel(root, patch?)` = `resolveChannel({ projectRoot: root, config: { slug: 'pumper-papst', name: 'Pumper Papst', youtube: { channelId: 'UC1', status: 'done' }, instagram: { account: 'pumperpapst', status: 'done' }, tiktok: { account: 'pumperpapst', status: 'done' }, ...patch } })`.
  - Pass `channel` + a temp `sharedSecretsDir`; tests that need the YouTube read token keep `getYouTubeToken` overrides.
  - New tests (Review Focus): (a) `instagram.status: 'todo'` + `tiktok.status: 'todo'` with stale `.secrets/instagram-token.txt` + `content/tiktok/history.jsonl` present → `data.instagram === null`, `data.tiktok === null`, `errors.instagram === null`, `errors.tiktok === null`, and `fetchImpl` is never called with graph.facebook.com or tiktok.com; (b) missing `content/promo/config.json` → `data.promo === null`, `errors.promo === null`; (c) token resolution: write a fresh `TokenStore` JSON (accessToken `'own-tok'`, `accessTokenExpiresAt` 1 h in the future) into `<root>/.secrets/youtube-oauth.json` → fetch sees `Bearer own-tok`; without own file, write `'shared-tok'` store into `sharedSecretsDir/youtube-oauth.json` → fetch sees `Bearer shared-tok`; `YOUTUBE_TOKEN_FILE` env pointing at a third store wins over both (restore env after).

- [ ] **Step 2: Verify + commit**

`npx tsc --noEmit` + `npx vitest run` in factory, and `npx tsc --noEmit` + `npx vitest run` in pumper-papst (episode-success uses `collectForProject`; no unit test hits it — tsc must pass). Commit `"refactor(stats): channel-parameterized collectors and capability-gated collection"`.

---

### Task 5: Generic reply suggestions and replies

**Files:**
- Modify: `youtube-factory/src/comments/suggest.ts`, `reply.ts`, `suggest.test.ts`, `reply.test.ts`

**Interfaces:**
- Produces: `buildSystemPrompt(options: { channelName: string; projectRoot?: string; wikiDir?: string }): string`
- Produces: `SuggestOptions` gains required `channelName: string` (`root`, `wikiDir`, `runClaude`, etc. unchanged).
- Produces: `ReplyDeps` loses the promo-config dependency; YouTube uses only `deps.youtubeToken ?? ensureToken(youtubeOwnTokenFile(root))`; `ownChannelId` required for YouTube; Instagram token from `instagramTokenFile(root)`; TikTok port from `deps.tiktokCdpPort`.

- [ ] **Step 1: Update suggest.ts**

- Replace the constant `INSTRUCTIONS` with a function producing this exact generic text (channel name substituted):
  ```text
  Du bist die Stimme des Kanals ${channelName} und antwortest auf Kommentare von Zuschauern unter unseren eigenen Videos.
  Schreibe für jeden Kommentar genau eine Antwort auf Deutsch:
  - 1 bis 2 Sätze, höchstens 200 Zeichen (für TikTok-Kommentare höchstens 150 Zeichen).
  - Beziehe dich auf das, was der Zuschauer geschrieben hat oder auf das Video.
  - Keine Emojis, keine Links, keine Eigenwerbung, keine Beleidigungen.
  Antworte ausschließlich mit JSON in exakt dieser Form: {"replies":[{"key":"<key>","text":"<Antwort>"}]}
  Verwende die keys exakt so, wie sie in der Eingabe stehen.
  ```
- `buildSystemPrompt({ channelName, projectRoot = '', wikiDir })`: base text → if `projectRoot` and `commentsVoiceFile(projectRoot)` exists, append `stripFrontmatter(content)` → wiki dir = `wikiDir ?? join(projectRoot, 'docs/wiki')`, append `voice/tone.md`, `voice/comment-format.md`, `rules/avoid.md` (stripped frontmatter) and the `## Beispiele aus der Praxis` section of `factory/own-comments.md` exactly as today.
- `suggestComments`: call `buildSystemPrompt({ channelName: options.channelName, projectRoot: options.root ?? '', wikiDir: options.wikiDir })`.

- [ ] **Step 2: Update suggest.test.ts (fails first)**

- Add `channelName: 'Pumper Papst'` to every `suggestComments(...)` call.
- Rewrite the prompt test to be self-contained: a temp project root with `docs/wiki/voice/tone.md` (with frontmatter + body containing `Wheymen`), `docs/wiki/factory/own-comments.md` (`## Beispiele aus der Praxis` with `Genesis 1337`) → `buildSystemPrompt({ channelName: 'Pumper Papst', projectRoot: root })` contains `Pumper Papst`, `Wheymen`, `Genesis 1337`, `JSON`, and not `type: `.
- New tests: voice file appended: write `<root>/content/comments/voice.md` with `Trockener Prediger-Ton` → prompt contains it; a different channel name `Wissens-Walter` with no voice/wiki → prompt contains `Wissens-Walter`, does not contain `Pumper Papst` or `Prediger`; suggestions/cache/cost are written under that channel's `root` (`commentsPaths(root)`).
- Assert source has no hardcoded channel: the generic prompt test's `not.toContain('Pumper Papst')` covers it.

- [ ] **Step 3: Update reply.ts**

- Imports: `ensureToken` from `../youtube/auth`; `createYouTubeClient` from `../youtube/client`; `instagramTokenFile`, `youtubeOwnTokenFile` from `../paths`; remove `loadConfig`, `promoPaths`, `instagramPaths`.
- YouTube branch: `const ownChannelId = deps.ownChannelId; if (!ownChannelId) throw new Error('ownChannelId is required for YouTube replies');` token = `deps.youtubeToken === undefined ? await ensureToken(youtubeOwnTokenFile(root)) : deps.youtubeToken`; if `!token` → `'YouTube token unavailable'`. Ownership check + reply unchanged.
- Instagram branch: read `instagramTokenFile(root)` when `deps.instagramToken === undefined`.
- TikTok branch unchanged (`postTikTokReply(arg, { port: deps.tiktokCdpPort })`).

- [ ] **Step 4: Update reply.test.ts**

- Existing tests pass (they supply `youtubeToken`, `ownChannelId`, `instagramToken`, `tiktokReply`).
- New tests: (a) YouTube reply without `youtubeToken` override and no `<root>/.secrets/youtube-oauth.json` → rejects with `YouTube token file missing`, history stays empty; (b) with a fresh `TokenStore` in `<root>/.secrets/youtube-oauth.json` (testing trick as Task 4) → `replyToComment` receives that access token; (c) missing `ownChannelId` → rejects `ownChannelId is required for YouTube replies`.

- [ ] **Step 5: Verify + commit**

Factory `npx tsc --noEmit` + `npx vitest run`; pumper `npx tsc --noEmit` + `npx vitest run` (comments-list/reply still use the token path through factory auth shim). Commit `"refactor(comments): per-channel voice prompt and own-token YouTube replies"`.

---

### Task 6: Multi-channel server, dashboard CLI and `youtube:auth`

**Files:**
- Modify: `youtube-factory/src/dashboard/server.ts`, `server.test.ts`
- Modify: `youtube-factory/src/cli/dashboard.ts`, `dashboard.test.ts`
- Create: `youtube-factory/src/youtube/oauth-grant.ts`, `oauth-grant.test.ts`
- Create: `youtube-factory/src/cli/youtube-auth.ts`

**Interfaces:**
- Produces (server.ts):
  ```ts
  export interface DashboardServerOptions {
    channels?: ChannelInfo[];
    channelErrors?: string[];
    collect?: (channel: ChannelInfo) => Promise<DashboardData>;
    cacheTtlMs?: number;
    now?: () => number;
    pageHtml?: string;
    sharedSecretsDir?: string;
    suggest?: (input: { channel: ChannelInfo; comments: SuggestionComment[]; regenerateKeys?: string[] }) => Promise<SuggestResult>;
    reply?: (input: PostReplyInput & { channel: ChannelInfo }) => Promise<PostReplyResult>;
  }
  export function createDashboardServer(options?: DashboardServerOptions): Server;
  ```
- Produces routes: `GET /api/channels`, `GET /api/stats?channel=<slug>[&refresh=1]`, `POST /api/comments/suggest` `{ channel, regenerate? }`, `POST /api/comments/reply` `{ channel, platform, id, text, suggestion }`.
- Produces (oauth-grant.ts):
  ```ts
  export interface GrantedChannel { id: string; title: string }
  export function findYouTubeClientFile(channel: ChannelInfo, sharedSecretsDir: string): string;
  export function channelYouTubeTokenFile(channel: ChannelInfo): string; // <projectRoot>/.secrets/youtube-oauth.json
  export function verifyGrantedChannel(fetchImpl: FetchLike, accessToken: string, expectedChannelId: string): Promise<GrantedChannel>;
  ```

- [ ] **Step 1: Write failing server tests**

Rework `server.test.ts`:
- Add helper `testChannel(root: string, slug: string, name: string, config?: Partial<RawChannelConfig>): ChannelInfo` using `resolveChannel` on a `mkdtempSync` root; default fixture `const channels = [testChannel(rootA,'pumper','Pumper Papst'), testChannel(rootB,'walter','Wissens-Walter', { youtube:{channelId:'UC_W', status:'done'}, instagram:{status:'todo'}, tiktok:{status:'todo'} })]` (merge `config` over `{ slug, name, youtube: { channelId: 'UC_<SLUG>', status: 'done' }, instagram: { account: slug, status: 'done' }, tiktok: { account: slug, status: 'done' } }`).
- `createDashboardServer({ pageHtml, channels, collect, ... })`; add test helper `postJson(base, path, body)` that merges `{ channel: 'pumper' }` for pumper tests; explicit channel in cross-channel tests.
- All existing tests keep their assertions with these substitutions: every `/api/stats` URL gets `?channel=pumper` (or `&channel=pumper` after `refresh=1`); every POST body includes `channel: 'pumper'`.
- New tests:
  1. `GET /api/channels` → 200 `{ channels: [{slug, name, handle, platforms: { youtube, youtubeReplies, instagram, tiktok, promo }}], errors: [] }`; no tokens in body.
  2. Per-channel data + caches: `collect` returns different `generatedAt` per channel; `?channel=pumper` and `?channel=walter` each call collect once, repeat hits cache, `refresh=1` bypasses only that channel.
  3. Unknown/missing channel: `GET /api/stats`, `GET /api/stats?channel=nope` → 404 `{ error: 'unknown channel: nope' }` / `'unknown channel: '`; `POST /api/comments/suggest` without channel → 400 `invalid request body`, with `channel: 'nope'` → 404 `unknown channel: nope`; same for reply. collect is not called.
  4. YouTube reply capability: for `walter` (no `.secrets/youtube-oauth.json`, `youtubeReplies: false`) `POST /api/comments/reply` with `platform:'youtube'` → 400 `{ error: 'YouTube replies for Wissens-Walter need their own token — run: npm run youtube:auth -- walter' }`, injected reply fn not called. Non-YouTube reply on walter (if comment open) still allowed.
  5. Cross-channel isolation: regenerate rejection for `walter` writes to `commentsPaths(rootB).history` only; reply for `walter` passes `channel.slug === 'walter'` and removes the comment only from walter's cache (pumper's cached list unchanged).
  6. Existing 405/Allow, redaction, body-limit, concurrency, 503, origin checks stay.

- [ ] **Step 2: Run → FAIL, then implement server.ts**

- Resolve channels: `const { channels, errors } = options.channels ? { channels: options.channels, errors: options.channelErrors ?? [] } : discoverChannels();` map by slug.
- Defaults: `collect = (channel) => collectForProject(channel.projectRoot, { sharedSecretsDir: options.sharedSecretsDir })`; `suggest = (input) => suggestComments({ root: input.channel.projectRoot, channelName: input.channel.name, comments: input.comments, regenerateKeys: input.regenerateKeys })`; `reply = (input, channel) => postCommentReply(input, { root: channel.projectRoot, now: () => new Date(now()), ownChannelId: channel.config.youtube?.channelId, tiktokCdpPort: tiktokCdpPort(channel) })`.
- Caches and suggest chains keyed by `channel.slug` (`Map<string, ...>`).
- `GET /api/channels` as in interfaces; `platforms` = the channel's `capabilities` object.
- `/api/stats`: `slug = searchParams.get('channel') ?? ''`; unknown → 404 `{ error: 'unknown channel: ' + slug }`; otherwise the existing cache/refresh logic per slug.
- `parseSuggestBody`: requires `channel` non-empty string (`{ channel, regenerate }`); `parseReplyBody`: requires `channel` non-empty string plus existing fields; both return `null` for missing channel → 400 `invalid request body`; unknown slug → 404.
- Suggest: regenerate history under `commentsPaths(channel.projectRoot).history`; `suggestFn({ channel, comments, regenerateKeys })`.
- Reply: capability guard first (message above), then open-comment lookup in channel data, `replyFn({ comment, text, suggestion, channel })`, `removeFromCache(channel.slug, platform, id)`.
- Keep `redact()` and all security checks.

- [ ] **Step 3: Verify server tests pass**

- [ ] **Step 4: Dashboard CLI**

`parseArgs` accepts `--channel <slug>` (missing value → `Missing value for --channel`). In `main`: if `channel` given, discover channels and if not found print `Unknown channel: <slug>. Known: a, b` to stderr and `process.exit(1)`. Browser URL = `http://127.0.0.1:${port}${channel ? `/?channel=${encodeURIComponent(channel)}` : ''}`; log `Dashboard: <url>`. Server created with default options.
Extend `dashboard.test.ts`: unknown `--channel nope` exits 1 with stderr containing `Unknown channel: nope`.

- [ ] **Step 5: `youtube:auth`**

`src/youtube/oauth-grant.ts`:
- `channelYouTubeTokenFile(channel)` = `join(channel.projectRoot, '.secrets', 'youtube-oauth.json')`.
- `findYouTubeClientFile(channel, sharedSecretsDir)`: `join(sharedSecretsDir, 'youtube-client.json')` if it exists, else `join(channel.projectRoot, '.secrets', 'youtube-client.json')` if it exists, else throw `OAuth client file not found: <shared path> (or <project path>)`.
- `verifyGrantedChannel(fetchImpl, accessToken, expectedChannelId)`: GET `https://www.googleapis.com/youtube/v3/channels?part=snippet&mine=true` with Bearer; non-ok → throw `YouTube API <status>: <error.message ?? 'request failed'>`; no items → throw `authorized token has no YouTube channel`; mismatch → throw `` `authorized channel ${title} (${id}) does not match channel.json youtube.channelId (${expected})` ``; return `{ id, title }`.

`src/cli/youtube-auth.ts` (`npm run youtube:auth -- <slug>`):
- Parse positional slug; missing → usage error exit 1. Discover channels; unknown slug → error exit 1. Missing `config.youtube?.channelId` → `set youtube.channelId in channel.json for <slug> first`, exit 1.
- `client = readClientFile(findYouTubeClientFile(channel, DEFAULT_SHARED_SECRETS_DIR))`.
- Same loopback consent flow as `pumper-papst/src/cli/promo-auth.ts` (UUID state, `createServer` on `127.0.0.1:0`, `/oauth2/callback`, print `buildAuthUrl` URL, `exchangeCode`).
- `const granted = await verifyGrantedChannel(fetch, store.accessToken, expectedId)`; on mismatch/permission errors print error, exit 1, do NOT save. On success `saveTokenStore(channelYouTubeTokenFile(channel), store)` and log `authorized: <title> (<id>)` + `token saved to <path>`. Never log tokens or client secret.

`oauth-grant.test.ts`: client file resolution (shared preferred, channel fallback, missing error), token path, `verifyGrantedChannel` ok / mismatch / empty / HTTP error. `dashboard.test.ts` / CLI unknown-channel checks as above.

- [ ] **Step 6: Verify + commit**

Factory `npx tsc --noEmit` + `npx vitest run`; pumper `npx tsc --noEmit` + `npx vitest run`. Commit `"feat(dashboard): multi-channel server, channel CLI flag and youtube:auth"`.

---

### Task 7: Channel switcher UI

**Files:**
- Modify: `youtube-factory/src/dashboard/page.html`

**Interfaces:**
- Consumes: `/api/channels`, `/api/stats?channel=`, POST bodies with `channel`, capability flags.
- Produces: tab bar `#channel-tabs`, title `#channel-title`.

- [ ] **Step 1: Implement the page changes**

- Header: eyebrow text `YouTube Factory`; `<h1 id="channel-title">Dashboard</h1>`; right after `<header class="top">` add `<nav id="channel-tabs" class="channel-tabs" aria-label="Channels" hidden></nav>`. Style tabs matching existing colors/vars (active state via `aria-current="page"` or `.is-active`; wrap on small screens).
- JS state: `var channels = []; var active = null; var loadSeq = 0;`
- Boot: fetch `/api/channels` (no-store). On error or empty list → fatal banner `No channels found next to youtube-factory` (keep refresh disabled). Build one `<button class="channel-tab">` per channel (text = `channel.name`); show nav only when `channels.length > 1`. Initial slug: `new URLSearchParams(location.search).get('channel')` if it matches a channel, else first channel. Then `selectChannel(slug)`.
- `selectChannel(slug)`: set `active`; update tabs' active state; set `#channel-title` text to `<name> Dashboard`; persist with `history.replaceState(null, '', '?channel=' + encodeURIComponent(slug))`; reset all section bodies to `<p class="loading">Loading…</p>`; call `load(false)`.
- `load(refresh)`: `var seq = ++loadSeq; var slug = active;` fetch `/api/stats?channel=<slug>` (+ `&refresh=1`); ignore the response if `seq !== loadSeq || slug !== active`. All other logic (updated text, render) uses that channel's capabilities (lookup in `channels`), passed to render functions.
- Channel-aware rendering:
  - `renderComments(data, error, caps)`: summary chips stay three; when the platform's capability is false pass a disabled flag so the chip reads `<Label>: not connected` with `data-warning="1"`; never show platform warnings for disabled ones (server sends none).
  - Each comment card: if `comment.platform === 'youtube' && !caps.youtubeReplies` → keep textarea and suggestion auto-drafting, set `sendBtn.disabled = true`, and set status text `YouTube replies need a <name> token — run: npm run youtube:auth -- <slug>` (class `reply-status--warning` or existing neutral). `setBusy` must not re-enable Send for these cards — track a per-state `sendLocked` flag set at creation and honor it in `setBusy`.
  - `renderYoutube` / `renderInstagram` / `renderTikTok`: if capability false → clear body, meta empty, append `<p class="empty">Not connected yet</p>` (no error styling). Enabled → unchanged.
  - `renderPromo`: if capability false → `document.getElementById('promo').hidden = true`; else `hidden = false` and unchanged.
- POSTs: `postJson('/api/comments/suggest', { channel: active, ... })` and `postJson('/api/comments/reply', { channel: active, platform, id, text, suggestion })`. Capture `var slug = active;` before each request; in `.then/.catch` callbacks return early when `slug !== active` (stale channel).
- `showFatal` still marks all sections; keep `load` name.

- [ ] **Step 2: Sanity test**

Add `youtube-factory/src/dashboard/page.test.ts`: read `page.html` via `readFileSync(new URL('./page.html', import.meta.url))`; assert it contains `id="channel-tabs"`, `'/api/channels'`, `'/api/stats?channel='`, `channel: active`, `Not connected yet`, and does not contain `Pumper Papst`. Run `npx vitest run src/dashboard/page.test.ts` → PASS. (Real UI check happens in Task 8.)

- [ ] **Step 3: Commit**

`npx tsc --noEmit`, `npx vitest run`, commit `"feat(dashboard): channel tabs and capability-aware page"`.

---

### Task 8: Wire both channel projects, secrets, README, end-to-end check

**Files:**
- Create: `pumper-papst/channel.json`, `pumper-papst/content/comments/voice.md`
- Create: `wissens-walter/content/comments/voice.md`
- Modify: `pumper-papst/package.json`, `wissens-walter/package.json`
- Create (gitignored, not committed): `youtube-factory/.secrets/youtube-client.json`, `youtube-factory/.secrets/youtube-oauth.json`
- Create: `youtube-factory/README.md`
- Modify: `youtube-factory/docs/superpowers/specs/2026-12-20-factory-dashboard-design.md` (`Status: Approved`)

**Interfaces:**
- Produces: live discovery of `pumper-papst` and `wissens-walter`.

- [ ] **Step 1: Shared secrets + channel files**

```bash
cd <repo>
mkdir -p youtube-factory/.secrets
cp pumper-papst/.secrets/youtube-client.json pumper-papst/.secrets/youtube-oauth.json youtube-factory/.secrets/
```

`pumper-papst/channel.json`:
```json
{
  "slug": "pumper-papst",
  "name": "Pumper Papst",
  "handle": "@pumperpapst",
  "youtube": { "channelId": "UCDYuYD2jEMrWHX7BQssVc0w", "status": "done" },
  "instagram": { "account": "pumperpapst", "status": "done" },
  "tiktok": { "account": "pumperpapst", "status": "done" }
}
```

`pumper-papst/content/comments/voice.md`:
```markdown
Du bist die Stimme des Kanals Pumper Papst und antwortest auf Kommentare von Zuschauern unter unseren eigenen Videos.
- Trockener Prediger-Ton: ernst, feierlich, ohne Zwinkern.
```

`wissens-walter/content/comments/voice.md`:
```markdown
Du bist die Stimme des Kanals Wissens-Walter – ein trocken-humorvoller, warmherziger Walross-Professor, der Alltagsmythen freundlich korrigiert.
- Ton: trocken, selbstsicher, verschmitzt, warm – ein Besserwisser, den man mag. Nie laut, nie belehrend von oben herab, nie zwinkernd.
- Kurz und konkret: 1–2 Sätze, höchstens 200 Zeichen; beziehe dich auf den Kommentar oder die Folge.
- Keine Emojis, keine Links, keine Eigenwerbung, keine Beleidigungen.

Beispiele:
- Kommentar: "Also bin ich einfach dumm?" → Antwort: "Nein – dein Hirn spart nur Energie. Die Tür hat es ausgetrickst, nicht du."
- Kommentar: "Das wusste ich schon!" → Antwort: "Dann hast du den Effekt schon einmal durchschaut. Der Name dafür ist übrigens Tür-Effekt."
- Kommentar: "Quelle?" → Antwort: "Steht in der Beschreibung – Wissenschaftler nennen es den Tür-Effekt. Dein Gedächtnis macht daraus eine neue Episode."
```

- [ ] **Step 2: Package scripts**

- `pumper-papst/package.json`: `"dashboard": "tsx ../youtube-factory/src/cli/dashboard.ts --channel pumper-papst"`.
- `wissens-walter/package.json`: add `"dashboard": "tsx ../youtube-factory/src/cli/dashboard.ts --channel wissens-walter"` next to the other scripts.

- [ ] **Step 3: Factory README.md**

Cover, concisely: what the factory is; layout; `npm run dashboard` (open `http://127.0.0.1:4317`, `--port`, `--no-open`, `--channel <slug>`); discovery rule (sibling folder with `channel.json` at root — recommended one channel per sibling — or `channels/*/channel.json` studio layout sharing the project's data); `channel.json` contract + capability table from the spec; new-channel checklist (new sibling folder, `channel.json`, optional `content/comments/voice.md`, optional `npm run youtube:auth -- <slug>`); secrets model (factory `.secrets/` shared read token + OAuth client; per-channel `.secrets/youtube-oauth.json` for YouTube replies and `.secrets/instagram-token.txt`; `.secrets/` gitignored); `node_modules` is a junction to `../pumper-papst/node_modules`; tests (`npx vitest run`, `npx tsc --noEmit`).

- [ ] **Step 4: Full verification**

1. `youtube-factory`: `npx tsc --noEmit` (0), `npx vitest run` (all green).
2. `pumper-papst`: `npx tsc --noEmit` (0), `npx vitest run` (all green).
3. `wissens-walter`: `npx tsc --noEmit` (0), `npx vitest run` (unchanged, green).
4. Start the real server: in `youtube-factory`, `npx tsx src/cli/dashboard.ts --no-open --port 4318` in the background, then:
   - `curl -s http://127.0.0.1:4318/api/channels` → two channels, sorted (Pumper Papst, Wissens-Walter); Pumper platforms all true; Walter `youtube: true, youtubeReplies: false, instagram: false, tiktok: false, promo: false`.
   - `curl -s "http://127.0.0.1:4318/api/stats?channel=pumper-papst"` → `youtube.channel.title` = Pumper Papst title, instagram/tiktok/promo/comments populated, no `errors.*` for enabled sections, no token strings.
   - `curl -s "http://127.0.0.1:4318/api/stats?channel=wissens-walter"` → `youtube.channel.id === 'UC_yuBdB9QundP9FI-aqZP9Q'` and title Wissens-Walter; `instagram`, `tiktok`, `promo` null with null errors; comments.youtube collected.
   - `curl -s -o /dev/null -w "%{http_code}" "http://127.0.0.1:4318/api/stats?channel=nope"` → 404.
   - Stop the background server.
5. Throwaway discovery check: create `youtube-factory/.cache/`-style temp sibling is not needed — covered by unit tests.
6. Leave a note for the human: open `npm run dashboard` to view; run `npm run youtube:auth -- wissens-walter` when Walter should post YouTube replies.

- [ ] **Step 5: Commit**

- `youtube-factory`: README + spec status commit `"docs: factory README and approved spec"`.
- `pumper-papst`: stage `channel.json`, `content/comments/voice.md`, `package.json` and commit `"feat: register channel and reply voice for youtube-factory dashboard"`.
- `wissens-walter`: no git repo — leave changes in place.

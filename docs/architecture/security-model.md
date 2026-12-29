# Security Model

## Trust boundaries

```mermaid
flowchart LR
  subgraph Local["Operator machine"]
    B[Browser tab]
    S[Dashboard server<br/>127.0.0.1:4317]
    CLI[Channel CLIs & upload tools]
    AG[Claude Code / agents]
    FS[(Repo files<br/>.secrets/ · .chrome-profiles/)]
  end
  subgraph Internet["External services"]
    P[YouTube / Instagram / TikTok APIs]
    O[Google OAuth]
  end
  B -->|same-origin HTTP| S
  S -->|bearer tokens from .secrets| P
  CLI -->|tokens / CDP sessions| P
  S --> FS
  CLI --> FS
  AG -->|commands + hooks| CLI
  O <-->|loopback redirect 127.0.0.1| S
```

Trust boundaries:

1. **Browser ↔ localhost server** — the server accepts requests only from local pages
   (`Host` and `Origin` must be `127.0.0.1`/`localhost`). A malicious website on the internet must
   not be able to read stats or trigger POST actions through the browser (CSRF, DNS rebinding).
2. **Local machine ↔ platform APIs** — bearer tokens and OAuth clients are stored locally; they
   never leave the machine except as `Authorization` headers to the platform.
3. **Public repo ↔ local secrets/data** — `.secrets/`, `.chrome-profiles/`, real ledgers, raw
   media and scraped third-party data are gitignored and were purged from history before
   publication.
4. **Agent ↔ git remote** — pushing through Claude Code requires a recorded security audit for
   the exact commit.

## Assets

| Asset | Storage | Protection |
|---|---|---|
| YouTube OAuth client (desktop) | `packages/platforms/.secrets/youtube-client.json` or `<channel>/.secrets/` | gitignored, never logged |
| Shared YouTube read token | `packages/platforms/.secrets/youtube-oauth.json` | gitignored, `0600` on POSIX |
| Channel YouTube reply token | `<channel>/.secrets/youtube-oauth.json` | gitignored, `0600` on POSIX, channel-ID verified before saving |
| Channel analytics tokens (read-only) | `packages/platforms/.secrets/analytics/<channelId>.json` | gitignored; read-only scopes enforced before saving; folder limited to the current user (`icacls` on Windows, `0700` elsewhere) |
| Instagram token | `<channel>/.secrets/instagram-token.txt` | gitignored |
| Chrome session profiles (TikTok/IG/Gemini/YouTube) | `.chrome-profiles/<slug>` or `%TEMP%\…` | gitignored, outside repo history, local only |
| LLM API usage | local `claude` CLI login | no API keys stored in repo |
| Commenter / target data | local only (`content/comments`, `content/promo`, `content/instagram`, `content/tiktok` ledgers) | gitignored; never committed |
| Channel configs | `channels/<slug>/channel.json` | public; no e-mails or user paths |
| Audit marker | `<git-dir>/security-audit.json` | local, bound to `HEAD` SHA |

## Controls by layer

### Dashboard HTTP server (`apps/dashboard/server.ts`)

- `/api/insights` returns private channel numbers (no tokens): localhost only, `GET` only, `no-store`,
  errors redacted. Saved rounds stay in the gitignored `.cache/analytics/`.
- Binds to `127.0.0.1` only.
- **Every** request (GET and POST) is checked by `rejectUnsafeRequest`: `Host` hostname must be
  `127.0.0.1` or `localhost`; when an `Origin` header is present it must match the request host.
  This blocks DNS-rebinding reads and cross-site POSTs, including GET-triggered `?refresh=1`.
- POST routes accept only `Content-Type: application/json`, cap bodies at 64 KB, reject aborted
  or oversized bodies without hanging, and validate payload shapes.
- Responses carry `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`; HTML/CSS/JS
  add `Content-Security-Policy: default-src 'self'; script-src 'self'; style-src 'self';
  img-src 'self' data:; connect-src 'self'; frame-ancestors 'none'; base-uri 'none';
  form-action 'none'`. The page has no inline script or style.
- All error messages pass through `redactSecrets` (`packages/platforms/security/redact.ts`), which
  hides `EAA…`, `ya29.…`, `GOCSPX-…`, `1//…`, `Bearer …` and `access_token=`/`refresh_token=`/
  `client_secret=` values. Collectors additionally replace the exact token string where they know it.
- The UI builds DOM nodes with `textContent` (no `innerHTML`), so platform data cannot inject HTML.
- Stats collection is deduplicated in flight per channel so bursts cannot multiply API calls.

### Comment replies (`packages/platforms/comments/`, ADR-0010)

- Comments are hostile input. Haiku reads one per call, without tools, project files, tokens or our environment variables, and only returns text.
- `tools/comments/rules.mjs` checks every draft and, again, every text before it is sent: no links except `replyLinks`, no @names, no phone
  numbers, no hidden characters, one short line. `attacks.json` holds the test cases.
- One click sends one reply. The history refuses a second reply to a comment and retries after an unclear result.
- `trace.jsonl` records every step without texts or names.
- The persona (`voice.md`) is changed only through the local page or by hand. It is not a protection.
- *Gap:* a program with full access to this Windows account can use the logins without the page.

### OAuth loopback (`packages/platforms/cli/youtube-auth.ts`)

- Callback server binds `127.0.0.1`, requires loopback `Host`, and checks `state` **before**
  looking at `error`/`code`.
- Error/code values are never reflected into HTML; only static messages are rendered.
- Flow times out after 5 minutes and closes the server.
- `exchangeCode` requires a refresh token, then `verifyGrantedChannel` confirms the granted
  channel matches `channel.json` `youtube.channelId` before the token is saved.
- Token stores are written with mode `0600` inside a `0700` directory.
- The analytics login (`cli/analytics-connect.ts`) uses the same callback server plus PKCE and stops
  if Google grants anything beyond the two read-only scopes.
- *Gap:* `youtube-auth.ts` (comment replies) does not use PKCE yet; the client secret is stored
  locally as a desktop client.

### Secrets & repo hygiene

- `.gitignore` excludes `.secrets/`, `.chrome-profiles/`, `.cache/`, `build/`, `archive/`,
  ledgers, raw references and derived audio copies.
- CI gitleaks scans pushes/PRs; CodeQL analyses JS/TS; Dependabot keeps dependencies current.
- The pre-push hook (`.claude/hooks/security-audit-gate.mjs`) denies `git push` via the Bash or
  PowerShell tool until `--pass` is recorded for `HEAD`; its command parser is hardened and unit
  tested (`npm run test:hooks`). It is a workflow guard, not a sandbox — manual pushes in a
  terminal are not intercepted.
- Publication history was rewritten and scanned for personal data, tokens, third-party personal
  data and removed paths before the repository went public.

### Upload tools & browser automation

- Tools read tokens/profiles from gitignored locations and channel config; they do not embed
  credentials.
- Browser automation uses dedicated Chrome profiles per channel and CDP ports; captcha/SMS and
  account creation stay manual.

## Threat model

| Threat | Vector | Mitigation |
|---|---|---|
| DNS rebinding reads private stats/comments | Malicious site resolves to 127.0.0.1, sends requests with its own Host | Host/Origin checked on all routes |
| Cross-site POST (reply/suggest) | Form/fetch from foreign origin to localhost | Origin match + JSON-only content type + Host check |
| Clickjacking of send confirmation | Embedding dashboard in iframe | CSP `frame-ancestors 'none'` |
| Reflected XSS in OAuth callback | `?error=<script>` or arbitrary state | state checked first; static HTML only; CSP |
| Token leakage via error bodies/logs | API error includes token | `redactSecrets` + collector redaction + tests |
| Token file readable by other users | Default umask | `0600` file / `0700` dir (POSIX) |
| Secret/data in git history | Accidental commit, old commits | gitignore + gitleaks + history rewrite + scan |
| Unauthorized push by an agent | Agent runs `git push` | PreToolUse security audit gate |
| Malformed/malicious channel config | Bad `channel.json` breaks dashboard | Config parsed per channel; errors surfaced, startup survives |
| Supply-chain compromise | Malicious npm dependency/action | Lockfile, Dependabot, CodeQL, pinned action majors |
| Platform account lockout | Automated account creation / spam | Human-in-the-loop gates, manual signup, promo limits + approval |

## Out of scope

- Exposing the dashboard beyond localhost (no auth layer, single-user design).
- Protecting against a local attacker who can already read the user's files.
- Platform-side account security (2FA, recovery) beyond the human operator's own practices.

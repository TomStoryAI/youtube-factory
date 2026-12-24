# Channel tooling — accounts, profiles, channel art

One channel = one folder `channels/<slug>/` with `channel.json`, generated
`assets/` (avatar + banner) and a `setup-brief.html` (copy-paste cheat sheet for
the human).

## How accounts are created (honest version)

| Platform | Account creation | What this tooling does |
|---|---|---|
| **YouTube** | Human creates a brand channel on the existing Google account (`youtube.com/channel_switcher`, max. 100 brand channels per account; one phone number verifies max. 2 channels/year) | Opens the right page in the shared Google Chrome profile (port 9222), detects the new `channelId`, stores it in `channel.json` |
| **Instagram** | Human signs up once in the channel's own Chrome profile (ToS §4.2 forbids automated account creation) | Launches the profile, opens the signup page, waits for login, then fills name/bio best-effort and stores `status: done` |
| **TikTok** | Human signs up once (1 e-mail = 1 account) | Launches the profile, opens the signup page, waits for login, fills name/bio best-effort, stores `status: done` |

Never used: captcha solving, SMS-activation services, bought accounts,
anti-detect browsers, account switching inside one browser profile.

## Commands

```bash
npm run channel:list                              # status of every channel
npm run channel:assets -- wissens-walter          # regenerate avatar/banner + setup-brief.html
npm run channel:launch -- wissens-walter --site brief      # open the human cheat sheet
npm run channel:check -- wissens-walter           # CDP reachability + login status
npm run channel:setup -- wissens-walter --platform youtube   # wizard (human steps in the opened Chrome)
npm run channel:setup -- wissens-walter --platform instagram
npm run channel:setup -- wissens-walter --platform tiktok
npm run channel:assets -- <slug>                  # after `new`
node packages/platforms/tools/channel/cli.mjs new <slug> "<Name>" [--handle <handle>] [--port 9231]
node packages/platforms/tools/channel/cli.mjs env <slug>     # env vars for the upload tools
```

The setup wizard prints a `HUMAN STEP` banner, opens the right page in the right
Chrome window and waits for ENTER. Login detection uses cookies (`sessionid` for
Instagram/TikTok, `SID` for Google). The upload tools (`packages/platforms/tools/*-upload/upload.mjs`)
run from inside the channel folder (`cd channels/<slug>`) and read that channel's
`channel.json`; `CHANNEL` may repeat the folder's slug but an upload stops if it
names a different channel. `IG_*`/`TT_*`/`YT_*` env vars still override session
settings.

## Ports & profiles

| Channel | Chrome profile | CDP port |
|---|---|---|
| `wissens-walter` YouTube | shared Google profile `%TEMP%\gemini-cdp-profile` | 9222 |
| `wissens-walter` Instagram + TikTok | `<repo>/.chrome-profiles/wissens-walter` | 9230 |
| `stupidwhatif` YouTube | borrowed from `renderbots` through `youtube.profileOf` (no login of its own) | 9233 |
| next test channel | `…\.chrome-profiles\<slug>` | 9231+ |

9222–9229 is the Gemini CDP scan range — new channels start at 9230.
A profile is never copied while Chrome is running (cloned profiles lose the
Google session). Profile folders contain session cookies: keep them out of
git/backups/sync.

## After the accounts exist

1. `npm run channel:check -- wissens-walter` shows CDP + login status per platform.
2. Avatar/banner: upload `channels/wissens-walter/assets/avatar.png` and `banner.png`.
   YouTube banner TV-safe area is the central 1235×338 — the generated banner already keeps the wordmark inside it.
3. Upload tools: `npm run episode:release -- 001`, `npm run episode:instagram:web -- 001`, `npm run episode:tiktok -- 001`.

---
type: Workflow Rule
title: Login without a new session
description: The channel borrows the Chrome login of Clanker Studio through youtube.profileOf and always works in its own tab.
tags: [youtube, chrome, login]
sources:
  - id: brief
    resource: chat:2026-12-24
  - id: config
    resource: repo:packages/platforms/tools/channel/config.mjs
generated:
  by: claude-code/claude-opus-5-6
  at: "2026-12-24T08:00:00Z"
status: draft
---

# Login without a new session

The human does not want to log in again for every new channel: use an existing Chrome login and work in
your own tab.

- `channel.json` has `youtube.profileOf: "renderbots"`. All tools then use that Chrome profile and port.
  The Google account owns both channels.
- Always open a **new tab** and address the channel by its ID:
  `https://studio.youtube.com/channel/<channelId>`. Never rely on which channel is active.
- "Du bist nicht berechtigt" in Studio means the other channel is active: open
  `youtube.com/channel_switcher`, choose Stupid What If, then use a new Studio tab.
- Close only your own tab. Close Chrome only if you started it and no other tab is open.
- The upload tool warns when the category is not Comedy; it does not change it. Check it in Studio.
- **Open point (2026-12-24, it broke our first upload):** `youtube-upload/upload.mjs` takes over a Studio tab that is already open.
  Until it opens its own, do not upload while another session uses that Chrome.

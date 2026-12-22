---
type: Look Bible
title: Look
description: Style suffix, neutral theme and where to change the look.
tags: [look, theme, captions]
sources:
  - id: look-notes
    resource: repo:channels/__SLUG__/content/bible/look.md
  - id: render-entry
    resource: repo:channels/__SLUG__/src/render/index.ts
generated:
  by: claude-code/channel-new
  at: "__TIMESTAMP__"
status: draft
---

# Look

The channel starts with the shared default look from `@youtube-factory/pipeline/look`:

- **Theme:** colours, font and caption position live in `src/render/index.ts`.
- **Style suffix:** the fenced block in `content/bible/look.md` is copied into new
  episode scripts.
- **Dry run:** `npm run dry-run` renders a 4-second sample from `episodes/dry-run/`.

Change the look in `src/render/index.ts` and record the result here.

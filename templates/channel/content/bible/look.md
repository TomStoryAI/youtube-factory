# Look

This is the look bible for **__NAME__**. Edit it together with `src/render/index.ts`.

## Style suffix

The fenced block below is copied into new episode scripts by `npm run episode:new`.

```text
vertical 9:16, 1080×1920, 30 fps, clean modern short-video look
```

## Theme

The renderer in `src/render/index.ts` uses the shared default look from
`@youtube-factory/pipeline/look`. Change `theme` there to customise colours, font
and caption position. The neutral avatar and banner use the same base palette;
regenerate them with `npm run channel:assets -- --force` after changing the theme
and update this file so the written look matches the renderer.

# Wissens-Walter

German knowledge Shorts factory (YouTube Shorts · Instagram Reels · TikTok). Format:
„Der wahre Grund" / Mythos-Check, 35–45 s (hard cap **55 s**), host persona **Wissens-Walter**.
Derived from the `pumper-papst` factory; same episode pipeline, own look, voice, channel and accounts.

## Layout

```text
channels/<slug>/        channel.json, assets/ (avatar + banner), setup-brief.html
content/bible/          look.md (Mid-Century Motion: animated Remotion scenes, no generated images), walter/ (historical character refs)
content/library/audio/  music + sfx copied from the library
docs/wiki/index.md      Kanal-Wiki (OKF-v0.3-Einstieg) + Look-, Stimmen-, Kommentar-, Quellen- und Episoden-Konzepte + log.md
episodes/<id>-<slug>/   content.md (creative source) + script.md, spoken.md, prompts.md (shot sheet), upload.md, work/
src/                    channel code: render/ (walter rig + scenes + captions), contact/ + cli/ (animated G2 preview)
tools*                  shared: ../../packages/platforms/tools (channel, *-upload) and
                        ../../packages/pipeline/tools (fetch-sfx)
```

## Episode pipeline (Mid-Century Motion — no Gemini)

Every shot is an animated Remotion/SVG scene `kind: "walter"` drawn by Walter the walrus
(`src/render/scenes/walter/`). No generated images.

```bash
npm run episodes                                   # status of all episodes
npm run episode:check -- 005                       # validate plan + scene props
npm run episode:prompts -- 005                     # prompts.md = shot sheet for the scenes
npm run episode:contact -- 005                     # animated G2 preview -> work/shots/contact.html
npm run episode:voice -- 005                       # after raw VO exists (ElevenLabs)
npm run episode:timeline -- 005                    # work/episode.json (caption-anchored cut)
npm run episode:build -- 005                       # render + mix + qa -> final.mp4
```

`npm run episode:contact -- <id>` renders one 0.5-scale preview video (3 workers, muted) and
cuts a still per shot; the HTML contact sheet loops each card over its own seconds. With an
existing `work/captions.json` the preview follows the real caption-anchored cut and shows the
caption plate; otherwise it falls back to the caption-free durationHint preview.

Limits enforced by `packages/pipeline/episodes/plan.ts` and `schema.ts`: `targetDuration`
**25–55 s**, 8–26 shots, final episode ≤ **55 s** (QA spec matches).

**True-Loop-Regel (hart, User-Vorgabe):** Jede Wissens-Walter-Folge muss nahtlos loopen — Bild und Ton.
`episode:timeline` hängt an den letzten Shot automatisch 0,8 s Loop-Back auf S01 an
(`scene.frozenFrame = 0` → Remotion `<Freeze frame={0}>`), Frame 0 bleibt captionsfrei → letzter Frame =
erster Frame; `loopSeamQa: true` prüft SSIM ≥ 0,99. Audio: letzte Zeile läuft direkt in die erste
Zeile zurück, Musikbett als nahtloser Crossfade-Loop in Episodenlänge (kein Fade-out, kein Dead
Air, kein Klick). Details:
`content/bible/look.md`; Format-Strategie im Kanal-Wiki (`docs/wiki/format-strategy.md`),
Kanal-Automatisierung im geteilten Wiki (`../../wiki/channel-automation.md`), Einstieg:
`../../wiki/index.md` (erst dort lesen, dann nur die nötigen Seiten — Context sparen).

## Channels & accounts

See `../../packages/platforms/tools/channel/README.md`. Quick start:

```bash
npm run channel:list
npm run channel:assets -- wissens-walter          # avatar/banner + setup-brief.html
npm run channel:launch -- wissens-walter --site brief
npm run channel:setup -- wissens-walter --platform youtube
npm run channel:check -- wissens-walter
```

Dependencies are installed once at the repo root via npm workspaces (`npm install`); do not run `npm install` inside the channel folder.

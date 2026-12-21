# Wissens-Walter

German knowledge Shorts factory (YouTube Shorts · Instagram Reels · TikTok). Format:
„Der wahre Grund" / Mythos-Check, 35–45 s (hard cap **55 s**), host persona **Wissens-Walter**.
Derived from the `pumper-papst` factory; same episode pipeline, own look, voice, channel and accounts.

## Layout

```text
channels/<slug>/        channel.json, assets/ (avatar + banner), setup-brief.html
content/bible/          look.md (style suffix), walter/ (6 character refs + prompts/)
content/library/audio/  music + sfx copied from the library
docs/wiki/index.md      Kanal-Wiki (OKF-v0.3-Einstieg) + Look-, Stimmen-, Kommentar-, Quellen- und Episoden-Konzepte + log.md
episodes/<id>-<slug>/   content.md (creative source) + script.md, spoken.md, prompts.md, upload.md, work/
src/                    factory code (episodes, images, audio, captions, render, qa, upload)
tools/channel/          channel registry, Chrome launcher, setup wizard, asset generator
tools/gemini-cdp/       Gemini web via Chrome CDP (image generation: gemini.mjs gen, shotgen.mjs)
tools/*-upload/         YouTube Studio / Instagram / TikTok Studio web upload via Playwright CDP
```

## Episode pipeline

```bash
npm run episodes                                   # status of all episodes
npm run episode:check -- 001                       # validate plan + files
npm run episode:prompts -- 001                     # prompts.md from plan
SHOT_REFS_MAX=2 node tools/gemini-cdp/shotgen.mjs 001 01 a   # one raw image (Gemini CDP, port 9222)
npm run episode:images -- 001 --manual             # list missing raw images
npm run contact -- 001                             # work/shots/contact.html
node tools/ww-contact-preview.mjs 001              # contact-preview.png (fast visual QA)
npm run pick -- 001 01a 02a …                      # human G2 picks -> picked/
npm run episode:voice -- 001                       # after raw VO exists (ElevenLabs, new voice ID)
npm run episode:timeline -- 001                    # work/episode.json
npm run episode:build -- 001                       # render + mix + qa -> final.mp4
```

`node tools/ww-plan-from-content.mjs 001` rebuilds `work/plan.json` + `spoken.md` from
`episodes/<id>-<slug>/content.md`; `node tools/ww-ref-prompts.mjs` extracts the character
reference prompts into `content/bible/walter/prompts/`.

Limits enforced by `src/episodes/plan.ts` and `schema.ts`: `targetDuration` **25–55 s**,
8–26 shots, final episode ≤ **55 s** (QA spec matches).

**True-Loop-Regel (hart, User-Vorgabe):** Jede Wissens-Walter-Folge muss nahtlos loopen — Bild und Ton.
`episode:timeline` hängt an den letzten Shot automatisch 0,8 s Loop-Back auf das S01-Pick (`static`,
Scale 1,0) an, S01 muss mit `zoomIn` bei Scale 1,0 öffnen, Frame 0 bleibt captionsfrei → letzter Frame =
erster Frame. Audio: letzte Zeile läuft direkt in die erste Zeile zurück, Musikbett als nahtloser
Crossfade-Loop in Episodenlänge (kein Fade-out, kein Dead Air, kein Klick). Details:
`content/bible/look.md`; Format-Strategie und Kanal-Automatisierung im geteilten Wiki
(`../../wiki/format-strategy.md`, `../../wiki/channel-automation.md`), Einstieg:
`../../wiki/index.md` (erst dort lesen, dann nur die nötigen Seiten — Context sparen).

## Channels & accounts

See `tools/channel/README.md`. Quick start:

```bash
npm run channel:list
npm run channel:assets -- wissens-walter          # avatar/banner + setup-brief.html
npm run channel:launch -- wissens-walter --site brief
npm run channel:setup -- wissens-walter --platform youtube
npm run channel:check -- wissens-walter
```

`node_modules` is currently a directory junction to `..\..\channels\pumper-papst\node_modules`
(same dependency set); run `npm install` here if the two projects should diverge.

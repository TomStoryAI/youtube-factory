# Deep Build Lab

Englischer Tech-Shorts-Kanal ([@deepbuildlab](https://www.youtube.com/@deepbuildlab)):
„Deep dives into how we actually build with DeepSeek.“ Kein Gesicht, keine Figur — echte
Evidenz aus diesem Repo (Messwerte, Logs, Code, redigierte Captures) plus typisierte
Remotion-Szenen im Look „Pine & Paper“.

**Unofficial. Not affiliated with DeepSeek.** KI-generierte Inhalte werden gekennzeichnet.

## Aufbau

```text
channels/deepbuildlab/
  channel.json              slug deepbuildlab, Handle @deepbuildlab, Plattformen status todo
  content/bible/look.md     Look-Bibel Pine & Paper (Palette, Typo, Szenen, Hybrid-Regel, Redaktion)
  content/voice.md          Voice-Bibel (Englisch, eleven_v4, Voice-ID nach G3)
  content/comments/voice.md Kommentar-Ton (englisch, hilfsbereit, kein Hype)
  content/library/audio/    Musik/SFX + SOURCES.md
  docs/wiki/                OKF-v0.3-Kanal-Wiki (index.md, look-pine-and-paper.md, log.md)
  episodes/<id>-<slug>/     Episoden (script, spoken, prompts, upload, work/, final.mp4 lokal)
  src/                      Kanal-Code: Szenen/Captures, Render, Kontaktbogen, Episoden-CLIs
  tools/                    Evidenz-Tools (measure-context); Upload/Channel-Tools shared unter ../../packages/platforms/tools/
```

Das channel-spezifische Wissen liegt in [`docs/wiki/index.md`](docs/wiki/index.md); das
geteilte Wissen aller Kanäle im [`wiki/index.md`](../../wiki/index.md). Erst `index.md`
lesen, dann nur die nötigen Seiten.

## Pipeline & Gates

Format: 25–40 s, 8–18 Plan-Shots, 0,8 s Loop-Back, 1080×1920, 30 fps, H.264/AAC 48 kHz,
−14 LUFS ±1, True Peak ≤ −1 dBTP. Jede Episode zeigt eine echte Evidenz, einen Takeaway
und einen Loop.

1. `npm run episode:new -- 001 "<Title>"` — Episode scaffolden
2. Skript, Plan-Shots (`capture` oder `scene`) und Evidenz schreiben → **G1** (Hook/Skript/Evidenz)
3. `npm run episode:assets -- 001`, `npm run episode:contact -- 001` → Stills/Kontaktbogen → **G2** (Assets)
4. Voice (ElevenLabs) → `npm run episode:voice -- 001 --force --max-pause 0.35` →
   `npm run episode:captions -- 001` → **G3** (Voice)
5. `npm run episode:timeline -- 001 --force`, `npm run episode:build -- 001 --force` inkl.
   Loop-Seam-QA → **G4** (Cut/QA)
6. Release erst nach Kanalanlage + `channelId` in `channel.json` + ausdrücklichem „go“ → **G5**

Weitere Befehle: `npm run episodes`, `npm run episode:check -- 001`,
`npm run episode:prompts -- 001`, `npm run qa -- 001`, `npm run episode:release`,
`npm run episode:instagram:web`, `npm run episode:tiktok`, `npm run dashboard`.
Im Repo-Root prüft `npm run wiki:check` alle Wikis inklusive `repo:`-Quellen.

## Lokale Daten

Nicht committen (per `.gitignore`): `node_modules/`, `build/`, `.cache/`, `episodes/*/final.mp4`,
`work/audio/vo/*.mp3`, `work/shots/raw/`, `work/shots/picked/`, `work/shots/stills/`,
`work/captures/`, `.secrets/`. Abhängigkeiten kommen aus dem Root-`node_modules` (npm workspaces); im Kanalordner kein `npm install` ausführen.

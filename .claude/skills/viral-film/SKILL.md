---
name: viral-film
description: Use on Clanker Studio (channels/renderbots) and other channels of the manager whenever a new film is wanted ("make a banger", "next video", "pump out a film") or when asked which films worked and which theories hold. Runs the fixed fourteen-stage pipeline from our own numbers and the market to idea, council, build, checks, release on three platforms and the verdict on the theory.
---

# Viral film

One command knows the order, the state and the limits. Run it in the repo root and do what it says until it says `finished`:

```bash
npm run viral -- renderbots              # theories, their standing, checklist of the newest episode
npm run viral -- renderbots 034          # checklist of one episode and the next step
npm run viral -- renderbots 034 go       # does the next step, or names the file that is yours to write
```

Start a film by making `channels/renderbots/episodes/<next number>-<short-title>/work/`, then repeat `go`.

| Stage | Who | Done when |
|---|---|---|
| learn | machine | own stay rates are read, theories judged, properties ranked (`stay`, `lab`, `loop`) |
| scout | machine | fresh trends, and films far above their own channel's normal (`trends`, `rivals`) |
| idea | you | `ideas.json`: ten ideas with ten mechanisms, each with first second, `stake` in the first picture and surprise |
| pick | council, then you | both advisers attacked them; `pick` and `why` are written |
| bet | you | `bet.json`: `idea`, `levers`, `fresh`, `views24h`, `theory` (an id from `content/theories.json`), `forecast` (percent that will stay) |
| opening | you, then the blind jury | `work/opening.mp4`, two seconds with sound, is not in the bottom third of our openings |
| build | you | test-first in `tools/<film>/`; the result is `final.mp4` |
| check | machine | size, length, loudness, treble, loop, first second; hard limits stop, hints warn |
| senses | machine | the blind judge of look and sound, mean of four rounds: close enough to films the owner likes (`content/taste.json`) |
| council | council, then you | they saw this very file; `taken` and `rejected` with reasons are in `council.json` |
| cover | machine | `thumbnail.jpg` from `cover.json`; look at it |
| release | machine | public on YouTube (`upload.json`, `upload.md`); a second film within 20 hours needs `--second` and the owner's order |
| spread | machine | TikTok and Instagram |
| judge | machine | first reading after 2 hours, the one that counts after 24; `better` says whether we improve |

## What the machine cannot do

- **See.** Before `check`, look at a contact sheet of the whole film, and at every contact (squeeze, hit, grip) picture by picture. Measure collisions in the film's own test, but never use the test to argue away what somebody sees.
- **Compare first pictures.** `learn` prints a sheet with the first second of every film, best one left. Look at it before you write ideas.
- **Promise.** No stage makes a film go viral. The pipeline makes every film a clean test, so that the next one is better.
- **Judge late.** Marks are fixed in `packages/platforms/tools/lab/rules.mjs` before any film goes out. Never move them for a film.

## Before you start

- Order of the owner and limits: `.claude/rules/manager.md`. What we know: `wiki/film-pipeline.md`, `wiki/geld-verdienen.md`.
- What the owner likes and hates, and the order of work that saves rounds: `channels/renderbots/docs/wiki/geschmack.md`. Read it before writing ideas.
- How our films are built: `channels/renderbots/docs/wiki/index.md`, only the page of the closest relative.
- New lessons go into the wiki, a new guess into `channels/<channel>/content/theories.json` with an empty `tests`. Never into this skill.
- Private numbers stay on the screen and in `.cache/`.

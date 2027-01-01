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
| opening | you | `work/opening.mp4`, two seconds with sound. The machine lays four pictures side by side; `opening.json` answers three questions: does the cause move by 0.4 s, is a first result finished by 1.9 s, is the next bigger thing in the picture? Two times no: rebuild, or name the `experiment` |
| build | you | test-first in `tools/<film>/`; the result is `final.mp4` |
| check | machine | size, length, loudness, treble, loop, first second; hard limits stop, hints warn |
| senses | a subagent that did not build it | every second seen in large pictures, no grave fault (3) open: `npm run senses -- <channel> <episode> --eyes report.json`. The owner's word beats it |
| council | council, then you | they saw this very file; `taken` and `rejected` with reasons are in `council.json` |
| cover | machine | `thumbnail.jpg` from `cover.json`; look at it |
| release | machine | public on YouTube (`upload.json`, `upload.md`); a second film within 20 hours needs `--second` and the owner's order |
| spread | machine | TikTok and Instagram |
| judge | machine | first reading after 2 hours, the one that counts after 24; `better` says whether we improve |

## What the machine cannot do

- **See.** Before the 4K render, a subagent that did not build the film looks at all of it: sheets of every second, then every contact, limb, ear, nose, letter and shadow enlarged. It lists second, fault, weight 1 to 3 and the smallest fix. On 2027-01-01 it found in three films what their builders had called clean. Measure collisions in the film's own test, but never use the test to argue away what somebody sees.
- **Compare first pictures.** `learn` prints a sheet with the first second of every film, best one left. Look at it before you write ideas.
- **Promise.** No stage makes a film go viral. The pipeline makes every film a clean test, so that the next one is better.
- **Judge late.** Marks are fixed in `packages/platforms/tools/lab/rules.mjs` before any film goes out. Never move them for a film.

## Before you start

- Order of the owner and limits: `.claude/rules/manager.md`. What we know: `wiki/film-pipeline.md`, `wiki/geld-verdienen.md`.
- What the owner likes and hates, and the order of work that saves rounds: `channels/renderbots/docs/wiki/geschmack.md`. Read it before writing ideas.
- How our films are built: `channels/renderbots/docs/wiki/index.md`, only the page of the closest relative.
- New lessons go into the wiki, a new guess into `channels/<channel>/content/theories.json` with an empty `tests`. Never into this skill.
- Private numbers stay on the screen and in `.cache/`.

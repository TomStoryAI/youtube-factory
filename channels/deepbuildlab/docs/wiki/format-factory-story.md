---
type: Workflow Rule
title: "Format: Factory story"
description: Deep Build Lab erzählt, wie die Factory entsteht. Zielgruppe, Aufbau einer Folge, Quellen und Regeln; ab Folge 007.
tags: [deepbuildlab, format, hook, script, agentic-engineering]
sources:
  - id: feedback
    resource: chat:2026-12-29
  - id: ep007
    resource: repo:channels/deepbuildlab/episodes/007-my-first-commit-had-no-code/script.md
generated:
  by: claude-code/claude-opus-5-6
  at: "2026-12-29T07:59:40Z"
status: draft
---

# Format: Factory story

The owner, 2026-12-29: "it should be meta shit about the factory. how we set it up first and then build it. A channel that will attract
viewers from matt pocock. [...] Where are we doing agentic engineering where is it helping us. Where didnt it help?"

- **First line = what we build** (the owner, 2026-12-30): in words a stranger knows, with the thing at work in the first picture. Numbers come after that.
  Second line: the turn. Each film names one guess from `content/theories.json`.
- **Show how it works** (the owner, 2026-12-30): one message per film, and the picture is the thing we built, running. Say who does which part. Show good
  engineering; our mistakes are not the story unless the owner asks for one.
- **Every episode stands alone** (the owner, 2026-12-31): the viewer has perhaps never seen the channel. A hook that everyone understands, one idea, then told in general,
  plain words ("a little helper on your computer", not "our bot on localhost"). Technical terms and measurements go into the script file and the description.
- **Hook: somebody wants something and is stopped** in the first second, large and close. A diagram is never the first picture (the owner and both advisers,
  2026-12-30). Explain the parts only after that.
- **One concept per film** (the owner, 2026-12-30: "a learning or so or a concept we can describe"): the parts of a machine are not enough. Say why it is
  built like that, and end on one rule that stands still, large enough for a screenshot.
- **Free area:** YouTube, TikTok and Instagram cover the bottom and the right edge. Nothing important below pixel 1560 or right of 1010; stage and captions
  in `tools/gsap/factory.tsx` and `src/render/CaptionOverlay.tsx` already keep to it.
- **Viewers:** working developers who already know specs, tracer bullets, feedback loops and skills. Do not lecture them, but a film must also work without these words.
  Show what happened when we did it.
- **Subject:** the factory itself. Setting it up, building it, what helped, what did not. Failures count as much as wins.
- **Proof:** the original line from a commit, spec, ADR or wiki page stands in the picture, and the link stands in the description.

| Seconds | What happens |
|---|---|
| 0 to 3 | A contradiction in one line, the picture already moves |
| 3 to 9 | Something visibly happens or breaks. No setup, no explanation |
| 9 to 22 | The turn, with an original line from the repo |
| 22 to 32 | One prompt, rule or question to copy, large enough for a screenshot |
| End | Half a sentence that runs into the first line |

Event first: a test that is explained before anything happens loses the viewers.

## Rules

- Commit times are not working times. Say "the same morning", not "in 13 minutes".
- Say "agent" for the early weeks: DeepSeek and Claude both worked on the code.
- Name what we do not know in `script.md` and in the description. "After that" is not "because of that".
- Viewers do not know our channels. Say "our first show", not its name.

## Building the film

- `tools/gsap/factory.tsx` is the stage: water, divers, slabs, headlines. Since 010: `robot()` in orange = the agent,
  `human()` = the diver in white. Until 009: orange diver = the human, green = the agent, coral = the critic.
- All moments hang on the spoken lines (`s[3]`, `cue(3, 'audience')`). Without a voice they come from `plan.json`, afterwards from
  `episode.json`: record, run `episode:animate` again, and the film follows. Until then draft captions are drawn into the picture.
- `node tools/gsap/pictures.mjs` first: it collects the real pictures. `ffmpeg -ss 0` on a still picture gives an empty file without an error.
- Two moves of the same thing must not overlap in time, otherwise the later one wins without a warning and a moment is missing in the film.

## Council, 2026-12-29

Taken: do not explain tracer bullets, show the ugly artefact at second 3, show the line from the spec.
Rejected: "900 Green Tests. 199 Views.", because the repo had about 640 tests when that show ended.

The first version of 007 to 009 (three AI mishaps) is parked in `docs/ideas/caught/`.

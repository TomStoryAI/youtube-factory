# How we changed the animation style

Episode 005, "I Made Opus DeepSeek's Boss", exists twice: first in **Remotion** (December 24), then in **GSAP**
(December 27). Script, voice, word timing, colours, font and diver are the same. Only the way the pictures are made
changed, so the two can be compared directly. All numbers: `work/evidence/style-change.json`.

## In short

- The redo used Claude tokens worth **$10.94** at API list prices. **Nobody paid that:** the work ran on a subscription. It took about **an hour of Claude's working time**. The voice cost nothing, the old
  recording was reused.
- Of that token value, **$7.08 went into search and setup and $3.86 into building the film** once the look was chosen. The first part does not come back with the next episode in this look.
- The new film has **no hard cuts (the old one: 10)** and changes almost five times as much from picture to picture.
- The price: **798 lines of code for one video.** The old terminal scene has 98 lines and filled 4 of the 10 shots.
- **Whether more people watch is unknown.** The new version goes live on YouTube on December 27 at 19:00. The old one is private there, but still scheduled on TikTok for December 28.

## What we did, step by step

| Step | What was asked | What happened | Time | Cost |
|---|---|---|---|---|
| 1. Check | Can the latest episode be redone in a nicer look? | Script and word times were in the repo, so the picture could change alone. The voice file was missing on this computer. | 1 min | $1.03 |
| 2. Three prototypes | Three versions, "MUCH smoother", slides that flow, switches between 2D and 3D | The same first 18.6 seconds in Three.js, p5.js and GSAP, 693 lines, 11 of the 20 minutes were rendering | 20 min | $2.82 |
| 3. Our colours | The third one, without motion blur, in the channel's colours | Neon out, petrol water and yellow line in. The style guide forbids glow. Two price bars popped through a board and were retimed. | 11 min | $1.73 |
| 4. New engine | Build it | GSAP became a selectable engine of the pipeline, with tests | 3 min | $1.34 |
| 5. The film | | Five more scenes, the diver, the loop, checks | 16 min | $1.91 |
| 6. Voice and final | Update, download the voice | Original recording found in ElevenLabs, sounds rebuilt, loudness fixed | 8 min | $1.83 |
| Summaries | | The conversation got too long twice and was condensed | | $0.28 |
| **Finished film** | | | **59 min** | **$10.94** |
| Afterwards | Release | Security review, push, upload, old version set to private | not measured | $2.10 |

Time is Claude's working time including rendering, without the waiting for answers.

## Where the money went

| Part | Tokens | Cost | Share |
|---|---|---|---|
| Storing the conversation (cache write) | 0.64 million | $5.10 | 40 % |
| Reading it again (cache read) | 22.2 million | $4.44 | 35 % |
| Writing: code, checks, answers | 0.16 million | $3.23 | 25 % |

Whole session including the release, without the two summaries. **Three quarters is context, not code.** The conversation grew
to 359,000 tokens. Every picture, log and file that Claude looks at is paid for again with every later answer.

These are list prices. On a subscription nothing is billed per token; the work counts against the usage limit instead.

**The first version:** its cost is unknown. It was made on another computer and that history is not here. There,
`node work/evidence/session-cost.mjs <transcript.jsonl>` gives the same table.

## The two versions side by side

| | Remotion (old) | GSAP (new) |
|---|---|---|
| How a film is written | A list of shots in `plan.json` picks finished scenes ("acts") | One program per film, `tools/gsap/e005.tsx` |
| Picture | Flat vector drawing (SVG) | HTML boxes in CSS 3D, plus the diver from Remotion |
| Camera | Fixed | Turns, tilts and moves without a stop |
| From shot to shot | Hard cut | Every scene turns into the next one |
| Hard cuts | 10 | 0 |
| Change per picture (median, 0 to 255) | 0.31 | 1.47 |
| Pictures with almost no movement | 65 % | 15 % |
| Repeated pictures of 2,136 | 46 | 0 |
| Pictures per second when made | 30 | 60 |
| Code for this film | 98 new lines, plus a library of 1,977 lines shared by all episodes | 798 lines, only for this film |
| Render time, 2,137 pictures | 305 s in one go (4 tabs) | 214 s pictures, then 163 s captions, sound and checks |
| Film without sound | 17 MB, standard quality | 52 MB, higher quality setting |

- **Fair or not:** the comparison film of the old version was rendered at 60 pictures per second. The uploaded one had 30, so
  part of what looks smoother comes from the frame rate, which would have been possible in Remotion too.
- **Render time, measured fairly:** the new look takes 112 ms per picture, the old one 97 ms: **16 % more**. Same 107 moments, one
  browser tab, the same Chrome, two rounds in turns, no other render running (`work/evidence/render-time.mjs`). The two times in
  the table are no ranking: other programs were running, and the two used a different number of browser tabs.
- **More movement is not automatically better.** It shows that the goal "smoother, no cuts" was met, nothing else.

## Ease of use

| | Remotion | GSAP |
|---|---|---|
| First film in this look | slow, the library has to exist | slow, everything is new |
| Next episode | fast: fill in the plan, maybe one new scene | slow: a new program, though parts can be copied |
| Change one word on a card | change the plan | change the code |
| Change the timing | follows the plan by itself | headlines follow, most movements have fixed seconds and must be moved by hand |
| See a change | Remotion Studio | `episode:animate -- 006 play`, live in the browser |
| Who can do it | anyone who can fill in a list | somebody has to write and check animation code |

`tools/gsap/kit.tsx` is a first step against the weak spot: slabs, headlines and landings from 005 as reusable parts.

## What to look out for with a different animation

1. **Keep everything else.** Same script, voice and word times. Otherwise nobody can say what made the difference.
2. **Time decides everything.** A picture may depend only on the second `t`. No random numbers without a fixed start, no
   `Date.now()`, no animation that runs by itself. Otherwise pictures flicker or repeat.
3. **Prototypes first, in the same seconds.** Three times 18 seconds cost $2.82. The wrong look for a whole film costs more.
4. **Check the style guide before choosing.** All three prototypes were neon, which our look forbids. The colours were an
   extra round for $1.73.
5. **The loop.** Water, bubbles and camera must be back where they started at the end. Use whole swings.
6. **Reading comes before 3D.** Tilted text and text made of particles is hard to read. A card must be flat when it matters.
7. **Look at moving pictures, not only stills.** The bars that popped through a board showed up only in the picture-by-picture check.
8. **Voice and film belong together.** Shortening pauses made the voice half a second too short for the captions.
9. **Memory.** Two renders at once crashed Chrome with 16 GB. One after the other.
10. **Keep raw files.** Voice and sounds existed only on the other computer. That cost a search and new sounds.
11. **Start a new conversation for the film** once the look is chosen. The cost is mostly context.

## Which one when

| Use | When |
|---|---|
| **Remotion** | Regular episodes, lists, numbers, terminals; when it has to be ready today |
| **GSAP** | Cards, figures and explanations that should flow; an episode that matters |
| **p5.js** | Light, sparks, swarms; not for small text |
| **Three.js** | Real rooms, camera flights, objects with light and shadow |

## What we do not know

- Whether the new look holds more viewers. Both versions never ran against each other.
- What the first version cost.
- What the next GSAP film costs. Without search and setup, 005 would have been about $4. That is one film, not an average.

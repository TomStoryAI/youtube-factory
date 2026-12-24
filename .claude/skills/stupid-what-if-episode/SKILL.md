---
name: stupid-what-if-episode
description: Use when writing or changing an episode of Stupid What If (channels/stupidwhatif), the English drawn comedy Shorts about stupid what-if questions with Dave. Turns one question into script, plan.json and an animated preview without drawing anything.
---

# Stupid What If: make an episode

You write jokes and fill in a data file. The kit draws and animates everything. **Never write
animation code for an episode.** Work in `channels/stupidwhatif/`.

## Read first (only these)

1. `docs/wiki/humor.md`: what is funny here, and what is not
2. `docs/CATALOG.md`: every word you may use (things, sets, poses, faces, moves)
3. `episodes/003-one-fart-forever/work/plan.json`: the model episode; copy its shape

## Steps

Do them in this order. One step at a time.

0. **Research.** `npm run trends`, then read `docs/wiki/what-hits.md`. Never skip this step.
1. **Idea.** The human names a question, or you offer three from `content/ideas.md` and wait.
2. **Folder.** `npm run episode:new -- 002 "Short Title"`
3. **Script.** Fill the table in `script.md`: 9 or 10 rows, one spoken line and one picture joke per
   row, 80 to 90 words in total. Build it like this:
   - Row 1: the question, at most 14 words, starts with "What if".
   - Row 1 needs a picture that is absurd without sound.
   - Row 2: already the first joke. No rules, no explanation. Put times on the `card`, not in the voice.
   - Middle: jumps in time or size. Every row is stupider than the one before.
   - Row before last: the reveal. It explains something visible since row 1.
   - Last row: ends on "So..." and runs into the first line again.
4. **Spoken text.** Put the same lines into `spoken.md`, one per line, numbers as words.
5. **Plan.** One shot per row in `work/plan.json`. Template:

```json
{
  "id": "03",
  "beat": "Day 1",
  "scriptLine": "Day one. Dave eats the emergency food.",
  "keywords": ["Day one"],
  "source": "scene",
  "durationHint": 4.2,
  "scene": {
    "kind": "cartoon",
    "props": {
      "set": "kitchen",
      "card": "DAY 1",
      "fig": "Fig. 2: Rationing",
      "dave": {
        "at": "center", "pose": "eat", "face": "eating", "holds": "spoon",
        "change": { "at": 0.7, "pose": "stand", "face": "smug" }
      },
      "things": [
        { "what": "can", "at": "left", "label": "BEANS", "count": 6, "enter": "drop" }
      ]
    }
  }
}
```

   - `durationHint`: words divided by 2.6, in seconds. `targetDuration`: the sum of all hints plus 1.
   - All times (`change.at`, `when`, `goWhen`, `saysWhen`) are parts of the shot: 0 start, 1 end.
     Put a change where the punch word falls, usually 0.6 to 0.75.
   - `label` needs a thing that shows text; the catalogue says which ones do.
6. **Check.** `npm run cartoon:check -- 002`. Fix every line it prints. Repeat until it says `cartoon ok`.
7. **Preview.** `npm run episode:contact -- 002`, then open
   `episodes/<folder>/work/shots/contact.html` in the human's browser.
8. **Look at it** if you can see pictures: nothing covered, faces visible, labels readable.
   If you cannot see pictures, say so to the human.
9. **Stop: gates G1 and G2.** Show the script table and the preview. Wait for an explicit yes.
10. **Voice, sound, captions, build, upload:** follow `episode-factory` from Stage 3 on, with all its
    gates. Voice and sounds: `content/voice.md`.

## A thing is missing

First try an existing thing with a `label` or a `face`; that is often funnier. If it is really needed:
add one entry in `src/cartoon/things.tsx` (the comment at the top is the recipe), at most two new things
per episode. Then run `npm run catalog`, look at `docs/catalog/things.png`, and run `npm test`.

## Never

- Change `theme.ts`, `Dave.tsx`, `Face.tsx` or `Cartoon.tsx` for a single episode. That is the style.
- Switch off a check, or say a step passed without its output.
- Publish, post or log in anywhere without the human's explicit yes.

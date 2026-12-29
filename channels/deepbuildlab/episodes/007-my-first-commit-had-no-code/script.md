# My First Commit Had No Code

**Episode 007** · 9:16 · about 34 s (96 words) · English · Deep Build Lab · burned-in captions

**Part of the factory story:** how we set it up before we built it.

**The one message:** plan so that the agent can finish without you. **To copy:** "What can you finish without me? Put a fake there and run it end to end."

## Script

| # | Time | Voice | On screen | Picture |
|---|---|---|---|---|
| 01 | 0.0 | My first commit had no code. | My first commit: / no code | The real first commit, huge: three text files, 675 lines, "0 lines of code". It already starts to tip over |
| 02 | 2.1 | Then came the worst video I ever made. Fifteen colored cards and a beep. | 15 cards / and a beep | The dry run plays full screen: flat cards with numbers, the beep is really heard |
| 03 | 7.0 | Fake on purpose. Everything ran, before anything was real. | Everything ran. / Nothing was real | The cards travel through a pipe with three stations, a green light at each one |
| 04 | 10.2 | The plan came first. Six hundred seventy-five lines. | The plan: / 675 lines | Back in time: the plan unrolls like a sea chart, the pipe is drawn on it |
| 05 | 13.0 | One line changed everything: it has to run without any human assets. | "Without any / human assets" | The original line from the plan, large and marked |
| 06 | 17.2 | So the agent didn't wait for me. It built the factory while I made the pictures. | Agent builds. / I make pictures | Two lanes side by side: the diver paints, the pipe grows on its own |
| 07 | 22.8 | That same morning, the first real cut came out. | Same morning: / the real one | The cards in the pipe are swapped for real pictures, one after the other |
| 08 | 26.0 | So ask your agent: what can you finish without me? Put a fake there, and run it end to end. | Copy this / prompt | The prompt is typed, large enough for a screenshot. The repo name stands small below |
| 09 | 33.0 | That's why | My first commit: / no code | The sea chart rolls up and becomes the first commit again |

The last line runs straight into the first: "That's why / My first commit had no code."

Times are estimates at 171 words per minute until the voice is recorded.

## Evidence

- First commit `df23715`, 2026-12-10 08:13: a spec (182 lines), a plan (423) and the script of the first film (70). 675 lines, no code.
- The plan, task 11: "renders 58 s of numbered solid-color stills, mixes a synthetic VO tone, and passes `qa` without any human assets",
  with 15 stills. Commit `b2fef11`, 08:26.
- The plan, architecture: "Content tasks first, so the human can start generating while the code is built."
- First real cut: commit `e8d08b3`, 09:39 the same morning. These are the times of the commits. How long the work before them took is not logged,
  so the film says "that same morning" and not "in 13 minutes".
- "Changed everything" is the narrator's opinion. "Agent", not "Claude": which model wrote this early code is not certain.
- `npm run channel:new` still gives every new channel a 4 second dry run (README).

## Notes

- Format: `docs/wiki/format-factory-story.md`. Look: `content/bible/look.md`, soft GSAP film as in 005 and 006.
- Voice: Marcus (`content/voice.md`), not recorded yet. Sound: at most four quiet, matching sounds, no gags.

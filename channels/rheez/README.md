# Rheez

A realistic space opera. Rheez, a battle-worn lion creature and hired gun, runs from the loss of his friend Veeman by choosing violence.

**Not a YouTube channel yet.** The handle `@rheez` is taken (checked 2026-12-29). Free that day: `@thedeepgoeson`, `@theghostofveeman`,
`@violenceisnotadestination`, `@rheezsaga`. Once the human has picked a name: `channel.json` and the rest from `templates/channel`.

| Where | What |
|---|---|
| `trailers/` | The saved trailers, the highest number is the newest. Local only, never committed |
| `episodes/000-trailer/trailer.md` | Script of the trailer |
| `episodes/000-trailer/script.md`, `shot-plan.md` | Script and shots of episode 1 |
| `episodes/000-trailer/preview/` | Everything that draws the trailer and calculates its sound |
| `episodes/000-trailer/old/` | Earlier scripts |

Draw the trailer, inside `episodes/000-trailer`: `node preview/trailer-sound.mjs`, then `node preview/render.mjs film trailer`.
The film lands in `preview/out/`.

Standing rules of the human: never create voices without a yes, no spending without a yes, never music that sounds like Halo, no church ships, no blue aliens.

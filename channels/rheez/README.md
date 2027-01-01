# Rheez

A realistic space opera. Rheez, a battle-worn lion creature and hired gun, runs from the loss of his friend Veeman by choosing violence.

**On YouTube:** the trailer belongs on [@TomStorAIStudios](https://www.youtube.com/@TomStorAIStudios), the channel of the owner for stories of every kind
(the owner, 2027-01-01). The snowman Tuli for little children is there too, so every Rheez film is marked "not made for kids".

| Where | What |
|---|---|
| `LESSONS.md` | What 27 versions of the trailer taught us |
| `trailers/` | The saved trailers, the highest number is the newest. Never on main; the owner gets some of them on the branch `rheez-trailer` |
| `episodes/000-trailer/trailer.md` | Script of the trailer |
| `episodes/000-trailer/script.md`, `shot-plan.md` | Script and shots of episode 1 |
| `episodes/000-trailer/preview/` | Everything that draws the trailer and calculates its sound |
| `episodes/000-trailer/old/` | Earlier scripts |

Draw the trailer, inside `episodes/000-trailer`: `node preview/trailer-sound.mjs`, then `node preview/render.mjs film trailer`.
The film lands in `preview/out/`.

Standing rules of the human: never create voices without a yes, no spending without a yes, never music that sounds like Halo, no church ships, no blue aliens.

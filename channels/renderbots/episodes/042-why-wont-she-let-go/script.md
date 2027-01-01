# Why Won't She Let Go? 🌙

9:16, 21.0 s, 4K, no voice, no words on the picture. Second version: in the first one her free paw went through her ear.

| Time | Picture | Sound |
| --- | --- | --- |
| 0.0–1.9 | A giant cat hangs by the tail of a tiny kitten that sleeps on the moon. The tail slips, the moon jolts, a ball of wool rolls off, falls past her nose and lands far below beside the Statue of Liberty | Two harp notes, then down the strings with the wool, a very small thud |
| 1.9–3.4 | So that is how high it is. A butterfly comes | A cradle song begins |
| 3.4–5.0 | It sits down on the horn of the moon. She holds a hundred metres of cat, but this is too much: the moon tips, the kitten slides | A small tap, slowly down the harp |
| 5.0–7.4 | She swings to one side and back, and rocks the kitten into the middle again | Two big soft winds, the harp down and up |
| 7.4–10.2 | The moon sinks, the town comes up, the famous lady stands beside her | The whole song, a real purr |
| 10.2–12.2 | Two soft feet. The thud makes the lady wobble, and she leans over. One paw lets go of the tail and stops her | Two cushions, three deep strings to and fro, slowly down, a soft catch |
| 12.2–14.35 | Saved! But the tail slips out of the other paw. Toes spread, eyes wide: the moon leaves with the kitten. She looks at the lady, she looks at the moon | A scale that climbs and does not end |
| 14.35–15.75 | She lets the lady go, jumps and has the tail. The lady lies down under her feet | Wind, a catch, a very big cushion, dust |
| 15.75–18.7 | The torch still burns. A pigeon sits down on the lady | Two small coos |
| 18.7–21.0 | Up again to the first picture | The song asks for its beginning |

**The surprise:** The one who seems to be saved is the one who saves, and she cannot save both.

**What is real:** Nothing, it is a sketch with a written ending.

**What this film tests:** `hanging-on`. Fixed before the release of the first version: at least 62 % stay holds, at most 58 % is wrong. Own forecast 62 %.

**What is measured:** `npx vitest run tools/hang` looks every 0.05 s whether an arm, a paw or a toe is in an ear or in the head, or a hand is hidden behind one
of them, and proves it with a paw that is put into the ear on purpose. `node tools/hang/render.mjs hang measure` finds the gaps to the houses, the lady and the wool.

Build in `channels/renderbots`: `node tools/hang/make.mjs`, then copy `build/race/hang/final.mp4` here.

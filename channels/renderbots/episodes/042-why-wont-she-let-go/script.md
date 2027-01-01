# Why Won't She Let Go? 🌙

9:16, 20.6 s, 4K, no voice, no words on the picture. Second version: in the first one her free paw went through her ear.

| Time | Picture | Sound |
| --- | --- | --- |
| 0.0–1.6 | A giant cat hangs by the tail of a tiny kitten that sleeps on the moon. The tail slips, the moon jolts, a ball of wool rolls off, falls past her nose, the camera dives after it, and it lands far below beside the Statue of Liberty | Two harp notes, then down the strings with the wool, a very small thud |
| 1.6–3.4 | So that is how high it is. A butterfly comes | A cradle song begins |
| 3.4–5.0 | It sits down on the horn of the moon. She holds a hundred metres of cat, but this is too much: the moon tips, the kitten slides | A small tap, slowly down the harp |
| 5.0–7.4 | She swings to one side and back, and rocks the kitten into the middle again | Two big soft winds, the harp down and up |
| 7.4–10.2 | The moon sinks, the town comes up, the famous lady stands beside her | The whole song, a real purr |
| 10.2–12.05 | Two soft feet. The thud makes the lady wobble, and she leans over. The camera looks at the lady, a paw comes into the picture from the side and stops her | Two cushions, three deep strings to and fro, slowly down, a soft catch |
| 12.05–13.95 | Saved! But close up the tail slides through the other paw and out at the top. The paw shuts on nothing, opens, stretches, and the moon leaves with the kitten into the blue sky. One look at the lady | A scale that climbs, a soft breath for the tail, the harp says "oh" in two notes, the scale climbs on and does not end |
| 13.95–15.35 | She lets the lady go, jumps and has the tail, with one paw. The lady lies down under her feet | Wind, a catch, a very big cushion, dust |
| 15.35–18.3 | The torch still burns, the wool hops away. A pigeon sits down on the lady | Two small coos |
| 18.3–20.6 | Up again to the first picture | The song asks for its beginning |

**The surprise:** The one who seems to be saved is the one who saves, and she cannot save both.

**What is real:** Nothing, it is a sketch with a written ending.

**What this film tests:** `hanging-on`. Fixed before the release of the first version: at least 62 % stay holds, at most 58 % is wrong. Own forecast 62 %.

**What is measured:** `npx vitest run tools/hang` looks every 0.05 s whether an arm, a paw or a toe is in an ear or in the head, or a hand is hidden behind one
of them, and proves it with a paw that is put into the ear on purpose. Every 1/60 s it projects her free arm and the ear beside it into the camera and keeps a visible gap between them;
the swing of the version before fails there. So the arm passes the ear only while her head is outside the picture, and the lady falls past in front of the arm. It also holds every paw well away from the tips of her ears, keeps her arms at one length, the tail inside
her fists and the end of it out of her reach, with a gap that grows to more than the length of her paw. `node tools/hang/render.mjs hang measure` finds the gaps to the houses, the lady and the wool.

Build in `channels/renderbots`: `node tools/hang/make.mjs`, then copy `build/race/hang/final.mp4` here.

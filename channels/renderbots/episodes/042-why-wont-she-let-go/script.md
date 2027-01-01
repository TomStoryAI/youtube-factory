# Why Won't She Let Go? 🌙

9:16, 21.9 s, 4K, no voice, no words on the picture. Third version: in the first one her free paw went through her ear, in the second one her free arm was as long as a hose.

| Time | Picture | Sound |
| --- | --- | --- |
| 0.0–1.6 | A giant cat hangs by the tail of a tiny kitten that sleeps on the moon. The tail slips, the moon jolts, a ball of wool rolls off, falls past her nose, the camera dives after it, and it lands far below beside the Statue of Liberty | Two harp notes, then down the strings with the wool, a very small thud |
| 1.6–3.4 | So that is how high it is. A butterfly comes | A cradle song begins |
| 3.4–5.0 | It sits down on the horn of the moon. She holds a hundred metres of cat, but this is too much: the moon tips, the kitten slides | A small tap, slowly down the harp |
| 5.0–7.4 | She swings to one side and back, and rocks the kitten into the middle again | Two big soft winds, the harp down and up |
| 7.4–10.2 | The moon sinks, the town comes up, the famous lady stands beside her | The whole song, a real purr |
| 10.2–12.45 | Two soft feet. The thud scares the pigeon out of the lady's crown and makes her wobble, and she leans over. The camera looks at the lady, then back: the cat leans out with her hip, one foot in the air, and a short paw stops her; it gives a little | Two cushions, three deep strings to and fro, slowly down, a soft catch |
| 12.45–14.2 | Saved! But close up the tail slides through the other paw and out at the top. The paw shuts on nothing, opens, stretches, and the moon leaves with the kitten into the blue sky. One look at the lady | A scale that climbs, a soft breath for the tail, the harp says "oh" in two notes, the scale climbs on and does not end |
| 14.2–15.6 | She lets the lady go, jumps and has the tail, with one paw. The lady lies down under her feet | Wind, a catch, a very big cushion, dust |
| 15.6–16.75 | The torch still burns, the wool hops away. The camera rests and the dust is gone, then the pigeon sits down on the end of her base (16.62): it dips, the torch jumps up at once | A tap, a soft tok, a deep string |
| 16.75–19.4 | That is enough: the lady swings up again like a toy that always stands, rocks to and fro, and the pigeon is thrown up and sits down in her crown. Her eyes look up at it | Up the harp, three soft cushions, always quieter, a chord, two small coos |
| 19.4–21.9 | Up again to the first picture | The song asks for its beginning |

**The surprise:** The one who seems to be saved is the one who saves, and she cannot save both. And then the smallest one puts the biggest one on her feet.

**What is real:** Nothing, it is a sketch with a written ending.

**What this film tests:** `hanging-on`. Fixed before the release of the first version: at least 62 % stay holds, at most 58 % is wrong. Own forecast 62 %.

**What is measured:** `npx vitest run tools/hang` looks every 0.05 s whether an arm, a paw or a toe is in an ear or in the head, or a hand is hidden behind one
of them, and proves it with a paw that is put into the ear on purpose. Every 1/60 s it projects her free arm and the ear beside it into the camera and keeps a visible gap between them;
the swing of the version before fails there. Her free arm is at most 0.6 of her height from the fingertips to the shoulder, with one bend and never a sharp one; the long arms behind her head fail this on purpose. Long and short arm change places only while neither of them is in the picture, and the lady falls past in front of the arm. The paw stays on the lady within half a hundredth as long as it stops her. At the end she stands exactly as in the first picture, and for half a second all of her is seen. It also holds every paw well away from the tips of her ears, keeps her arms at one length, the tail inside
her fists and the end of it out of her reach, with a gap that grows to more than the length of her paw. `node tools/hang/render.mjs hang measure` finds the gaps to the houses, the lady and the wool.

Build in `channels/renderbots`: `node tools/hang/make.mjs`, then copy `build/race/hang/final.mp4` here.

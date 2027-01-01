# Start here: Rheez on another computer

For Claude on the desktop computer. Read this first, then `episodes/000-trailer/trailer.md` and `episodes/000-trailer/real-video.md`.
Written 2026-12-29, when the work moved from the laptop.

## The job now

Render the trailer as lifelike film with **Wan 2.2 image-to-video on this computer**, free of charge. Start with one test shot and show it to the human.

1. Look at the machine: `nvidia-smi`, memory, free disk space. The laptop had 8 GB on the graphics card and 16 GB of memory. The size of the files below
   was picked for that. With more memory on the card take larger versions (Q5, Q6, Q8 or fp8) and a larger picture.
2. Show the human the exact downloads (file, source, size) and wait for a yes. They said they want to try Wan here; the files are not downloaded yet.
3. Set up ComfyUI in its own folder outside this repo.
4. Test shot: `episodes/000-trailer/preview/assets/real-calm.jpg`, prompt in `real-video.md`. Compare it with the clip Gemini made from the same picture (in the Gemini account of the human).
   Second test: `real-raise.jpg`, his shout.
5. If the human likes it: the short war shots first (`real-armada`, `real-skim`, `real-clash`, `real-panic`), then the rest.

| Download | GB | From |
|---|---|---|
| ComfyUI_windows_portable_nvidia.7z (v0.50.0) | 1.97 | github.com/Comfy-Org/ComfyUI |
| ComfyUI-GGUF (small add-on) | 0 | github.com/city96/ComfyUI-GGUF |
| Wan2.2-I2V-A14B HighNoise Q4_K_S and LowNoise Q4_K_S | 8.75 each | huggingface.co/QuantStack/Wan2.2-I2V-A14B-GGUF |
| Wan2.1_VAE.safetensors | 0.25 | same place, folder VAE |
| umt5-xxl-encoder-Q4_K_M.gguf | 3.66 | huggingface.co/city96/umt5-xxl-encoder-gguf |
| the two wan2.2_i2v_A14b 4step LoRAs (high, low) | 0.63 and 0.74 | huggingface.co/lightx2v/Wan2.2-Distill-Loras |

## Where things are

- `trailers/`: all saved trailers, the highest number is the newest.
- `episodes/000-trailer/preview/`: `trailer-film.mjs` is the cut list with all times, `trailer.html` draws, `trailer-sound.mjs` makes the sound, `assets/` has the pictures and voices.
- Drawing needs the youtube-factory repo around this folder (`channels/rheez`) with `npm install` in the root of the repo, Node 22 or newer and Chrome. For Wan alone the pictures are enough.
- Then, inside `episodes/000-trailer`: `node preview/trailer-sound.mjs`, then `node preview/render.mjs film trailer`.

## Rules of the human

- Realistic, like Hollywood, no slop. No spending without a clear yes. Never create voices without a clear yes. Rheez speaks very deep, slow and heavy.
- Change exactly what they name in the last version and leave the rest. Never restructure on your own.
- Rheez: sits upright and proud (since trailer 16), sand coloured reptile scales on the arms, messy mane, horn plates, broken fang, orange eyes, scratched bronze armour.
- The war is ships, cut very fast, without Rheez himself. Since trailer 20 also three short moments: rich aliens, the money that goes to Rheez, a father holding his child (all aliens). No humans, no blue aliens, no churches, no medieval things, nothing that looks like a Star Destroyer.
- His ship is always the same: brown, two engines, bent wings, closed cockpit without a glass dome or a window above him.
- Guns fire held beams, never single shots. One finger taps at a time, never the whole hand. No tears. The split screen of trailer 19 stays as it is.
  Warships like Wing Commander: rough, two big, four small, fighter jets.
- Total calm while he says "Violence.", the beat hits after it. The music may have a bit of the feeling of Halo and Star Wars (their wish for trailer 16), but the melody is always our own, never a copy.
- His voice is chosen: `episodes/000-trailer/voice.md`. The trailer uses it since trailer 14.
- Since trailer 15 nearly every scene is filmed with Wan 2.2 on the desktop computer. The filmed clips and their tools stay in `C:/Programmierung/wan`, `clips/clips.json` there says which clip belongs to which cut. Render with `CLIPS=C:/Programmierung/wan/clips`.
- Trailer 16 has 60 pictures a second. The three claw taps come from `taps.py`, the flight out of his eye from `eyecam16.py`, pictures between pictures from `rife.mjs`, all in `C:/Programmierung/wan`. The orchestra is VSCO 2 Community Edition (public domain, CC0), it lies in `C:/Programmierung/wan/download-orchestra`; `orchestra.mjs` plays it.
- The repo is public: never commit films, raw pictures, voices, tokens or private data. Commit and push only when asked.
- Trailer 27 is approved ("THIS. IS. IT.", 2027-01-01). It goes out on @TomStorAIStudios. What we learned: `LESSONS.md`.
- Use simple English.
- **Wan clips stutter:** nearly every Wan clip steps short, long, short, long. Measure it with `pace.py <clip>`, then `smooth()` in `jobs60.py` evens it out. Do this for every new clip.
- `cut.py` runs on the graphics card about thirteen times faster than on the processor. Use `CPU=1` only while Wan is filming.
- Trailer 17 is cut on the beat: `BEAT`, `SHOTS` and `HITS` in `trailer-film.mjs` are read by the sound and copied by the pictures (`battle17.py`, `gun17.py`). In `C:/Programmierung/wan`: `bolts.py` lays moving lasers, flashes and sparks over any clip, `out17.py` makes the zoom out of his eye with the tear, `taps17.py` the claws, `jobs17.py` the cut lists, `steady.py` takes small hops out of a clip.
- Never let the picture model paint lasers: they stand still. Ask for ships without shots and draw the shots with `bolts.py`.
- If a ship in a Wan clip flies backwards, play the clip backwards.
- Sound of the war: recordings of the Sonniss GDC 2026 bundle in `C:/Programmierung/wan/download-sonniss/sounds`. Free inside a finished film, but the files must never go into this repo or be passed on.
- Trailer 20, tools in `C:/Programmierung/wan`: `battle20.py` (war and asteroid with beams), `hunt20.py` (the chase into the lens), `boom20.py` (its explosion, which goes on in his pupil), `zoom20.py` (pupil, face, window, ship from outside), `lamps20.py` (the cabin lights up), `claw20.py` (one finger), `eye20.py` (the eye with moving mane), `clips20.py` (writes `clips/clips.json`).
- Trailer 21, tools in the same folder: `claw21.py` (the first taps, one finger turns around its own knuckle), `eye21.py` (the fall into the eye without a stop), `boom21.py` (he flies through the explosion), `zoom21.py` (short way out of the eye, the ship flares up), `keyface21` data in `split21.py` (his mouth follows the sounds of the word), `fly21.py` (flight into the asteroid in one shot), `battle21.py` (their beams), `clips21.py`.
- Trailer 22, tools in the same folder: `claw22.py` (the same taps with clean outlines), `eye22.py` (the war in his pupil already moves when we fall in), `battle22.py` (first war second at a calmer drift), `zoom22.py` and `calm22.py` (out of his eye, then three hard cuts), `split22.py`, `fly22.py` and `dive22.py` (close asteroid, explosion of light), `clips22.py`, `checkfilm22.py`, `grow.py` (how fast a picture grows; a zoom that brakes and speeds up again looks wrong).
- Trailer 23, tools in the same folder: `wake23.py` (one camera move: dark ship, lamps, through the window, he turns, controls start; the turn is filmed as turning away and played backwards, so it ends on his real face), `fly23.py` and `battle23.py` (the asteroid in one shot of six beats with two rails of fire), `split23.py` (only the fade at its start is new), `clips23.py`, `checkfilm23.py`. No scene out of his eye any more.
- Trailer 24, tools in the same folder: `wake24.py` (wake23 with eight seconds in the cabin; the camera glides on to him and never stops, the head turn uses four times finer pictures), `eye24.py` and `eyefit24.py` (his face and eye are one still, only the mane is filmed, so the eye cannot grow), `split24.py` (the line of light opens the picture like two doors; before, two faces lay over each other and it looked like a stutter), `clips24.py`, `jump24.py` (does a clip move evenly).
- Trailer 25, tools in the same folder: `gpu25.py` (his ship with real depth out of its two pictures, fire with depth, bloom; on the graphics card), `rush25.py` (the last shot from behind: the asteroid bursts into 54 pieces and he dives in), `out25.py` (front of the last shot, and out of the explosion in one move into the quiet scene), `beam25.py` and `strike25.py` (guns and shake), `sky25.py` and `wake25.py` (the quiet scene with only sky behind his ship; before, a second ship peeked out behind it), `mix25.py`, `clips25.py`, `night25.sh`, `post25.sh`, `film25.sh`.
- Trailer 26, tools in the same folder: `new26/ship.js`, `page.html`, `render26.mjs` (his ship as a solid 3D body, measured out of its two photos and painted with them, drawn with three.js in a hidden Chrome, 14 pictures in between for every picture), `ship26.py` (moves, beams in space, muzzle fire), `turn26.py` (front of the last shot, and the turns out of the explosion), `rush26.py` (the asteroid fills the picture, the beams cut glowing trenches through it, it cracks and bursts, he dives in), `mix26.py`, `clips26.py`, `film26.sh`. Before, the ship was a photo pressed into a relief: that was the warbling.
- Trailer 27, same folder: `rush27.py` (he flies one clean line into the asteroid with one slow roll; several rolls in a second look like a ragdoll) and the turn of his head in the cabin: `new27/hold.py` (takes the drift of wall and armour out of the filmed turn), `him27.py` (body and cabin are one still picture, the time is laid along the true way of his head), `stab27.py` (no bobbing), `calmface27.py` (wrinkles and fur stop swimming), `wake27.py` (light: no flash, only real buttons light up, one slow rise), `mix27.py`, `clips27.py`, `film27.sh`, `join27.sh` (only the changed parts are drawn again). Measure with `new27/warble.py`: trailer 26 had 0.239, trailer 27 has 0.078.
- Long jobs belong in the background from the start. A command that hits its time limit freezes its Python jobs, and they never go on.
- The machine music of the war is one unbroken piece since trailer 26. Only its loudness changes, and it glides. A jump to another place of a track is heard as a hiccup.
- Never run three picture jobs at once on the graphics card: its memory fills up and everything stands still. Do not end a job the hard way while another one draws, the other one crashes.
- Stopping a background job on this computer can leave its Python process alive, and it keeps the graphics card full. Check with `nvidia-smi` and end only your own process.
- Music and effects are measured apart with `MUSIC=0` or `NOISE=0` before `node preview/trailer-sound.mjs`.
- The user loves these, do not touch them: the fast war scenes of trailer 20, the first taps (the big brown hand, one finger, bronze cuff on the right), the music of the ending.

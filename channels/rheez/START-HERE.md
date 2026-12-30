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
- The war is only ships, without Rheez himself and without moral scenes (since trailer 16). No humans, no blue aliens, no churches, no medieval things.
  Warships like Wing Commander: rough, two big, four small, fighter jets.
- Total calm while he says "Violence.", the beat hits after it. The music may have a bit of the feeling of Halo and Star Wars (their wish for trailer 16), but the melody is always our own, never a copy.
- His voice is chosen: `episodes/000-trailer/voice.md`. The trailer uses it since trailer 14.
- Since trailer 15 nearly every scene is filmed with Wan 2.2 on the desktop computer. The filmed clips and their tools stay in `C:/Programmierung/wan`, `clips/clips.json` there says which clip belongs to which cut. Render with `CLIPS=C:/Programmierung/wan/clips`.
- Trailer 16 has 60 pictures a second. The three claw taps come from `taps.py`, the flight out of his eye from `eyecam16.py`, pictures between pictures from `rife.mjs`, all in `C:/Programmierung/wan`. The orchestra is VSCO 2 Community Edition (public domain, CC0), it lies in `C:/Programmierung/wan/download-orchestra`; `orchestra.mjs` plays it.
- The repo is public: never commit films, raw pictures, voices, tokens or private data. Commit and push only when asked.
- YouTube name still open: @rheez is taken; free on 2026-12-29: @thedeepgoeson, @theghostofveeman, @violenceisnotadestination, @rheezsaga.
- Use simple English.
- **Wan clips stutter:** nearly every Wan clip steps short, long, short, long. Measure it with `pace.py <clip>`, then `smooth()` in `jobs60.py` evens it out. Do this for every new clip.
- `cut.py` runs on the graphics card about thirteen times faster than on the processor. Use `CPU=1` only while Wan is filming.
- Trailer 17 is cut on the beat: `BEAT`, `SHOTS` and `HITS` in `trailer-film.mjs` are read by the sound and copied by the pictures (`battle17.py`, `gun17.py`). In `C:/Programmierung/wan`: `bolts.py` lays moving lasers, flashes and sparks over any clip, `out17.py` makes the zoom out of his eye with the tear, `taps17.py` the claws, `jobs17.py` the cut lists, `steady.py` takes small hops out of a clip.
- Never let the picture model paint lasers: they stand still. Ask for ships without shots and draw the shots with `bolts.py`.
- If a ship in a Wan clip flies backwards, play the clip backwards.
- Sound of the war: recordings of the Sonniss GDC 2026 bundle in `C:/Programmierung/wan/download-sonniss/sounds`. Free inside a finished film, but the files must never go into this repo or be passed on.

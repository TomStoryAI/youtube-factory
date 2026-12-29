# From pictures to a really moving film, without extra money (checked 2026-12-29)

| Way | Quality | Cost | Limit |
|---|---|---|---|
| 1. Gemini "Video erstellen" (Gemini Omni), in the plan we already use | best of the free ways | nothing extra | 3 to 10 seconds a clip, shared usage limit: refills every five hours, plus a weekly limit |
| 2. Wan 2.2 14B on this computer (RTX 3070 Laptop, 8 GB; 16 GB RAM), compressed (GGUF Q4), 4 steps, ComfyUI | good, below way 1 | nothing | none, but slow and only about 480p before enlarging. Not tested here yet |

Order: hero shots of Rheez with way 1, the short war shots with way 2 if way 1 runs out.

Way 2 needs these downloads, about 25 GB: ComfyUI_windows_portable_nvidia.7z 1.97 (github.com/Comfy-Org/ComfyUI), the small node city96/ComfyUI-GGUF,
Wan2.2-I2V-A14B HighNoise and LowNoise Q4_K_S 8.75 each and Wan2.1_VAE 0.25 (huggingface.co/QuantStack), umt5-xxl-encoder-Q4_K_M 3.66
(huggingface.co/city96), the two 4-step LoRAs 0.63 and 0.74 (huggingface.co/lightx2v/Wan2.2-Distill-Loras).

Rules: every clip starts from our own picture, keeps its place and length in the cut, and is used without its own sound. Never a new voice.

First test: `preview/assets/real-calm.jpg`. "Animate this exact picture. He breathes slowly and heavily, the mane moves a little, he blinks once, slowly lifts
his eyes to the camera, his claws scrape once over the console, the lamp behind him flickers, dust floats. Slow push in. His mouth stays closed, no speech, no music."

## Tested on 2026-12-29 (way 1)

- 10 seconds at 1280x720, ready after about a minute, whatever length the text asks for. We cut out the best part.
- One clip costs 22 % of the five-hour limit and 1 % of the weekly limit: four clips every five hours.
- Test 1, calm cockpit (chat a098cb55449ed354): starts exactly with our picture, he keeps his face, lifts his eyes, slow push in.
- Test 2, his shout (chat cba00dbc3e11894d): breath, shout, closed mouth, then the fist. Our timing for the word has to be fitted to his mouth.
- The clips still lie only in Gemini, nothing is saved here yet. Their own sound is not used.

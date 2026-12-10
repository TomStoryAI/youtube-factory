# Episode 001 — voice-over

- **Source:** `audio/001/vo/source.mp3` — ElevenLabs read of `script.md`, 68.36 s, 128 kbps, 44.1 kHz mono.
- **Processed:** `audio/001/vo/vo.mp3` — 56.86 s. Leading/trailing silence removed and pauses tightened to 0.2 s with ffmpeg `silenceremove`; **voice speed unchanged**.
- **Captions:** whisper.cpp 1.5.5 (`small`, German) word timings, grouped at 4 words / 1.2 s / 150 ms pause. Whisper's text was corrected against the script: `Bezeps → Bizeps`, `legday → Leg Day`, `skipt → skippt`, `pumpt → pump`. The final "Wheymen." was inaudible to Whisper and was added manually at 55.93–56.66 s.
- **License:** ElevenLabs free tier is testing/non-commercial; move to a paid plan before monetization (spec risk note).

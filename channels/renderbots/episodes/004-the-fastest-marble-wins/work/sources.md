# Sources — Episode 004

- Test of 2026-12-24. Task: `tools/arena/fast.md`. Physics: `tools/arena/fast_sim.py`, Blender 4.5.9. Answers: `work/evidence/answers/`, results: `work/evidence/fast.json`.
- Claude Haiku 5.5, Sonnet 5.6 and Opus 5.6, medium effort, Claude Code, no tools, three tries each. No answer was dropped or repeated.
- Seconds: Opus 2.483, 2.484, 2.481. Sonnet 2.491, 2.517, 2.625. Haiku 2.897, 2.927, 3.099. Filmed: haiku-1, opus-3, sonnet-1.
- With coarser physics steps every time is the same within 2 milliseconds; the order of the best tries does not change.
- Checked before asking: an own straight track needs 3.54 s, an own curve 2.55 s, a track with a gap gets stuck.
- Three tries show a direction, not a general ranking.

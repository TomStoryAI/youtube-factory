"""Runs inside Blender: renders the given frames of the open .blend.

blender -b scene.blend -P render_frames.py -- OUTDIR 1,25,49        single frames
blender -b scene.blend -P render_frames.py -- OUTDIR 1-744:2:0      every 2nd frame, starting at offset 0
"""
import os
import sys

import bpy

out, spec = sys.argv[sys.argv.index("--") + 1:][:2]
if "-" in spec:
    rng, step, off = (spec.split(":") + ["1", "0"])[:3]
    a, b = map(int, rng.split("-"))
    frames = range(a + int(off), b + 1, int(step))
else:
    frames = [int(x) for x in spec.split(",")]
sc = bpy.context.scene
for f in frames:
    path = os.path.join(out, f"f_{f:04d}.png")
    sc.frame_set(f)
    sc.render.filepath = path
    bpy.ops.render.render(write_still=True)
print("DONE", len(list(frames)))

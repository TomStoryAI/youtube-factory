"""Renders the playroom along the path of the gliding camera; pictures that exist are kept.

blender -b --factory-startup -P plate_playroom.py -- FIRST STEP [FOLDER]        every STEP-th picture from FIRST (three at a time: 0 3, 1 3, 2 3)
Writes sets/spielzimmer/glide/NNN_room.png and NNN_window.png (white where the window is open).
"""
import os
import pathlib
import sys
import time

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy

import glide_playroom as gp
import set_playroom as sp

OUT = pathlib.Path(__file__).resolve().parents[2] / "sets/spielzimmer/glide"


def shoot(sc, i, kind):
    sp.VIEWS["now"] = gp.VIEWS[i]
    sp.aim(sc, "now")
    path = OUT / f"{i:03d}_{kind}.png"
    tmp = OUT / f"{i:03d}_{kind}.part.png"
    sc.render.filepath = str(tmp)
    bpy.ops.render.render(write_still=True)
    os.replace(tmp, path)


def main():
    global OUT
    a = sys.argv[sys.argv.index("--") + 1:]
    first, step = int(a[0]), int(a[1])
    OUT = pathlib.Path(a[2]) if a[2:] else OUT
    OUT.mkdir(parents=True, exist_ok=True)
    mine = list(range(first, len(gp.VIEWS), step))
    sc = sp.build()
    sc.eevee.taa_render_samples = 48
    t = time.time()
    todo = [i for i in mine if not (OUT / f"{i:03d}_room.png").exists()]
    for i in todo:
        shoot(sc, i, "room")
    sc.use_nodes = False
    sc.eevee.taa_render_samples = 8
    sp.mask(sc, ("Sky",))
    for i in [i for i in mine if not (OUT / f"{i:03d}_window.png").exists()]:
        shoot(sc, i, "window")
    print(f"PLATES DONE {len(todo)} in {time.time() - t:.0f} s")


if __name__ == "__main__":
    main()

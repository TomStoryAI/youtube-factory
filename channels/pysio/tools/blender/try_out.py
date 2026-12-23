"""Single moments of a scene in one go, also while room pictures are still missing (then only the drawn things are seen).

blender -b --factory-startup -P try_out.py -- SCENE.py OUT.png COLS PART:t,t ...
"""
import os
import pathlib
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
import numpy as np

import rooms
import studio

W, H = 640, 360


def main():
    a = sys.argv[sys.argv.index("--") + 1:]
    scene, out, cols = studio.load_scene(a[0]), pathlib.Path(a[1]).resolve(), int(a[2])
    want = [(p, float(t)) for p, ts in (s.split(":") for s in a[3:]) for t in ts.split(",")]
    sc = studio.fresh([W, H], 6, see_through=False)
    M = studio.paints(scene)
    keep = set(bpy.data.objects)
    rows = -(-len(want) // cols)
    sheet = np.ones((rows * H, cols * W, 4), np.float32)
    for i, (part, t) in enumerate(want):
        p = scene.PARTS[part]
        t = round(t * 24) / 24
        v = p.view(t)
        rooms.build(v, M, drawn_only=not all(f.exists() for f in rooms.sources(v)))
        p.draw(t, M)
        tmp = out.with_suffix(f".{i}.png")
        studio.shoot(sc, tmp)
        im = bpy.data.images.load(str(tmp))
        q = np.empty(W * H * 4, np.float32)
        im.pixels.foreach_get(q)
        y, x = rows - 1 - i // cols, i % cols
        sheet[y * H:(y + 1) * H, x * W:(x + 1) * W] = q.reshape(H, W, 4)
        bpy.data.images.remove(im)
        tmp.unlink()
        studio.throw_away([o for o in bpy.data.objects if o not in keep])
    im = bpy.data.images.new("sheet", cols * W, rows * H)
    im.pixels.foreach_set(sheet.ravel())
    im.filepath_raw, im.file_format = str(out), "PNG"
    im.save()
    print("JOB DONE", out)


if __name__ == "__main__":
    main()

"""Test pictures of the cat, inside Blender: run.py look.py OUT [names]"""
import pathlib
import sys
import time

HERE = pathlib.Path(__file__).resolve().parent
sys.path[:0] = [str(HERE), str(HERE.parents[2] / "onebenchonelife/tools/blender")]
import bpy  # noqa: E402
import cast  # noqa: E402
import cat as C  # noqa: E402
import moods as M  # noqa: E402
import stage  # noqa: E402

a = sys.argv[sys.argv.index("--") + 1:]
out = pathlib.Path(a[0])
out.mkdir(parents=True, exist_ok=True)
cast.fresh()
st = stage.build({**M.GOLD, "bench": dict(colour=M.GREEN, wear=.3), "tree": None, "grass_density": .6})
t0 = time.time()
cats = [C.Cat(.36, tag="a"), C.Cat(.36, tag="b", old=1, thin=.9), C.Cat(.19, tag="c", kitten=1)]
print("TIMING cats", round(time.time() - t0, 1))
stage.picture(720, 24, .5, M.GOLD)
Z = stage.SEAT
SHOTS = dict(          # width of the picture in metres, height of its middle, then the three cats
    sit=(1.35, .66, [(C.SIT, (-.33, 0, Z), 12, {}), (C.SIT, (.10, 0, Z), -14, dict(lid=.32, sad=1, ears=.4)), (C.SIT, (.47, 0, Z), -10, dict(lid=0, pupil=.85))]),
    lie=(1.35, .60, [(C.LOAF, (-.38, 0, Z), 40, {}), (C.SLEEP, (.12, 0, Z), 62, dict(lid=1)), (C.CURL, (.50, 0, Z), 0, dict(lid=1))]),
    walk=(1.35, .25, [(C.walk(C.STAND, .2), (-.35, -.5, 0), 90, {}), (C.walk(C.STAND, .6), (.25, -.5, 0), 60, dict(sad=.6, lid=.2)), (C.STAND, (.5, -.7, 0), 20, {})]),
    face=(.50, .74, [(C.SIT, (-.11, 0, Z), 8, dict(lid=.10, sad=1)), (C.SIT, (.13, .1, Z), -8, dict(lid=.35, sad=1)), (C.SIT, (.9, 0, Z), 0, {})]),
)
for name in a[1:] or SHOTS:
    wide, middle, row = SHOTS[name]
    for c, (p, at, yaw, more) in zip(cats, row):
        c.pose(p, .4, at, yaw, blink=False, **more)
    stage.view(st, wide, 0)
    bpy.context.scene.render.resolution_y = 720
    st.cam.data.shift_y = (middle - 1.42) / wide
    bpy.context.scene.render.filepath = str(out / f"{name}.jpg")
    t0 = time.time()
    bpy.ops.render.render(write_still=True)
    print("TIMING", name, round(time.time() - t0, 1))

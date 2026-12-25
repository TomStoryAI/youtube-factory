"""Channel art: the raccoon's portrait (square) and all four animals side by side (banner).

python guard.py blender -b --factory-startup --python art.py -- <folder>
"""
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).parent))
from clay import *  # noqa: E402,F403

import bpy  # noqa: E402

out = pathlib.Path(sys.argv[sys.argv.index("--") + 1])
F = Clay(1, lambda t: (0, -9, 2.2, 0, 0, 1.55), fov=30)
F.node().box((0, 6, 0), (60, 1, 60), "#f2b84b", 0.05)
F.node().box((0, 0, -0.5), (60, 14, 1), "#e59d35", 0.05)
grin = dict(lids=lambda t: 0.0, walk=lambda t: 0)
Animal(F, "raccoon", at=(0, 0, 0), arms=((78, -14), (78, -14)), look=(0.9, 0.1), mouth=lambda t: 0, brows=lambda t: 1, show=lambda t: t < 1, **grin)
pie = F.node(at=(0, -1.0, 0.72), size=1.9, show=lambda t: t < 1)
for part in ("pie_dish", "pie_filling", "pie_lattice", "pie_crust"):
    pie.prop(part)
second = lambda t: t >= 1          # noqa: E731
Animal(F, "raccoon", at=(-5.2, 0, 0), heading=30, arms=((60, 5), (40, 5)), look=(0.9, 0), show=second, seed=1, **grin)
Animal(F, "mouse", at=(-3.3, -0.8, 0), heading=20, size=0.8, arms=((70, -14), (70, -14)), look=(0.8, 0.3), show=second, seed=2, **grin)
Animal(F, "gull", at=(3.4, -0.6, 0), heading=-20, look=(-0.8, 0), arms=((0, 40), (0, 40)), show=second, seed=3, **grin)
Animal(F, "cat", at=(5.2, 0, 0), heading=-28, look=(-0.9, 0), lids=lambda t: 0.45, brows=lambda t: 1, show=second, seed=4, walk=lambda t: 0)
s = F.scene
s.render.engine = "BLENDER_EEVEE_NEXT"
s.eevee.taa_render_samples = 64
s.view_settings.view_transform = "Standard"
s.render.image_settings.file_format = "PNG"
for t, name, w, h, cam in ((0.5, "avatar", 1080, 1080, (0, -7.4, 2.1, 0, 0, 1.45)), (1.5, "banner-back", 2048, 1152, (0, -26, 3.2, 0, 0, 1.35))):
    F.camera = lambda t, cam=cam: cam
    F.pose(t)
    F.aim(t)
    s.render.resolution_x, s.render.resolution_y = w, h
    s.render.filepath = str(out / f"{name}.png")
    bpy.ops.render.render(write_still=True)

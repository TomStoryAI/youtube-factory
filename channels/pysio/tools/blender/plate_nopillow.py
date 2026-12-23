"""The bed view (picture 120 of the gliding camera) without the pillow, for the moment he lifts it.

blender -b ../../sets/schlafzimmer/scene_bedroom.blend -P plate_nopillow.py        writes sets/schlafzimmer/glide/leer_room.png
"""
import os
import pathlib
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy

from plate_views import SHOTS

AWAY = ("Pysio_", "Dino", "Block", "Roof", "Pawn", "Board", "Fields", "Blanket", "Flake", "Carrot", "Pillow")
sc = bpy.context.scene
sc.frame_set(SHOTS["bed"])
for o in sc.objects:
    if o.name.startswith(AWAY) or o.type == "CURVE":
        o.hide_render = True
sc.eevee.taa_render_samples = 48
sc.render.filepath = str(pathlib.Path(__file__).resolve().parents[2] / "sets/schlafzimmer/glide/leer_room.png")
bpy.ops.render.render(write_still=True)
print("PLATES DONE")

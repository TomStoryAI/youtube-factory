"""Black and white masks for the room pictures, from the same 3D set and cameras as plate.py.

blender -b scene_bedroom.blend -P masks.py -- OUTDIR
<view>_window.png    white where one looks out of the window (drawn trees and falling snow lie behind it)
stairs_front.png     white where door arch, wall, post and the upper steps stand in front of him
"""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bmesh
import bpy

from plate_views import SHOTS
from set_bedroom import STEP_H

OUTSIDE = ("Sky", "Outside")
FRONT = ("DoorArch", "Wall", "Newel", "Trunks", "RingBeams", "Ceiling", "Skirting", "Steps", "Garland")
GONE = ("Pysio_", "Dino", "Block", "Roof", "Pawn", "Board", "Fields", "Blanket", "Flake")
LAST_FREE = 8               # he is still in front of the steps up to this one

out = os.path.abspath(sys.argv[sys.argv.index("--") + 1])
sc = bpy.context.scene
sc.use_nodes = False
sc.view_settings.view_transform = "Standard"
sc.eevee.taa_render_samples = 16
w = sc.world and sc.world.node_tree and sc.world.node_tree.nodes.get("Background")
if w:
    w.inputs[1].default_value = 0


def flat(v):
    m = bpy.data.materials.new(f"flat{v}")
    m.use_nodes = True
    t = m.node_tree
    t.nodes.clear()
    e, o = t.nodes.new("ShaderNodeEmission"), t.nodes.new("ShaderNodeOutputMaterial")
    e.inputs[0].default_value = (v, v, v, 1)
    t.links.new(e.outputs[0], o.inputs[0])
    return m


WHITE, BLACK = flat(1), flat(0)


def shoot(name, view, white, hide=GONE):
    for o in sc.objects:
        o.hide_render = o.type != "MESH" or o.name.startswith(hide)
        if o.type != "MESH":
            continue
        m = WHITE if o.name.startswith(white) else BLACK
        o.data.materials.clear()
        o.data.materials.append(m)
        o.data.polygons.foreach_set("material_index", [0] * len(o.data.polygons))
    sc.frame_set(SHOTS[view])
    sc.render.filepath = os.path.join(out, name + ".png")
    bpy.ops.render.render(write_still=True)


for v in ("bed", "room"):
    shoot(v + "_window", v, OUTSIDE)

bm = bmesh.new()
steps = bpy.data.objects["Steps"]
bm.from_mesh(steps.data)
low = (LAST_FREE + 1.4) * STEP_H
bmesh.ops.delete(bm, geom=[f for f in bm.faces if max((steps.matrix_world @ q.co).z for q in f.verts) < low], context="FACES")
bm.to_mesh(steps.data)
shoot("stairs_front", "stairs", FRONT, GONE + ("ShaftWall", "ShaftTop", "Rail", "Floor", "Rug", "Bed", "Mattress", "Pillow", "Carrot", "Sky", "Outside", "Window"))

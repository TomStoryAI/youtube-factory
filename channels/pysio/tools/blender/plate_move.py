"""The room filmed by a camera that glides from the wide view to the bed: still pictures plus their masks, one for every picture of the film.

blender -b scene_bedroom.blend -P plate_move.py -- OUTDIR first last [step]        (pictures that exist are kept; 0 0 writes only cams.json)
Picture 0 is the view `room`, picture LAST the view `bed` (plate_views.py). Without Pysio, blanket, toys and carrot.
NNN_room.png the picture, NNN_window / NNN_front / NNN_pillow.png raw masks (white on black), cams.json the cameras.
masks_ready.py turns the raw masks into the see-through pictures that scene_drawn.py loads.
"""
import json
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bmesh
import bpy
from mathutils import Matrix

from parts import BED_GLIDE, RATE
from plate_views import SHOTS
from timing import ease

LAST = round(BED_GLIDE * RATE)
AWAY = ("Pysio_", "Dino", "Block", "Roof", "Pawn", "Board", "Fields", "Blanket", "Flake", "Carrot")

a = sys.argv[sys.argv.index("--") + 1:]
out, first, last, step = os.path.abspath(a[0]), int(a[1]), int(a[2]), int((a + [1])[3])
sc = bpy.context.scene

ends = []
for v in ("room", "bed"):
    sc.frame_set(SHOTS[v])
    ends.append((sc.camera.matrix_world.copy(), sc.camera.data.lens))
cam = bpy.data.objects.new("Glide", sc.camera.data.copy())
cam.data.animation_data_clear()
sc.collection.objects.link(cam)
sc.camera = cam


def place(i):
    k = ease(i / LAST)
    (m0, l0), (m1, l1) = ends
    q = m0.to_quaternion().slerp(m1.to_quaternion(), k)
    m = Matrix.Translation(m0.translation.lerp(m1.translation, k)) @ q.to_matrix().to_4x4()
    cam.matrix_world = m
    cam.data.lens = l0 + (l1 - l0) * k
    return m, cam.data.lens


if first == 0:
    cams = []
    for i in range(LAST + 1):
        m, lens = place(i)
        cams.append(dict(p=list(m.translation), R=[list(r) for r in m.to_3x3().transposed()], lens=lens))
    with open(os.path.join(out, "cams.json"), "w") as f:
        json.dump(cams, f)


def film(kind):
    for i in range(first, last + 1, step):
        path, tmp = (os.path.join(out, f"{i:03d}_{kind}{end}.png") for end in ("", ".part"))
        if os.path.exists(path):
            continue
        place(i)
        sc.render.filepath = tmp
        bpy.ops.render.render(write_still=True)
        os.replace(tmp, path)


for o in sc.objects:
    if o.name.startswith(AWAY) or o.type == "CURVE":
        o.hide_render = True
sc.eevee.taa_render_samples = 48
film("room")

# ---------------------------------------------------------------- masks: flat white on black
sc.use_nodes = False
sc.view_settings.view_transform = "Standard"
sc.eevee.taa_render_samples = 8
bg = sc.world and sc.world.node_tree and sc.world.node_tree.nodes.get("Background")
if bg:
    bg.inputs[1].default_value = 0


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
bed = bpy.data.objects["BedFrame"]
me = bed.data.copy()
foot = bpy.data.objects.new("FootOfBed", me)
sc.collection.objects.link(foot)
foot.matrix_world = bed.matrix_world.copy()
bm = bmesh.new()
bm.from_mesh(me)
bmesh.ops.delete(bm, geom=[f for f in bm.faces if min(v.co.x for v in f.verts) < 1.22], context="FACES")
bm.to_mesh(me)
for o in sc.objects:
    if o.type == "MESH":
        o.data.materials.clear()
        o.data.materials.append(BLACK)
        o.data.polygons.foreach_set("material_index", [0] * len(o.data.polygons))
shown = [o for o in sc.objects if o.type == "MESH" and not o.hide_render]


def mask(kind, white, only=False):
    for o in shown:
        w = o.name.startswith(white)
        o.data.materials[0] = WHITE if w else BLACK
        o.hide_render = only and not w
    film(kind)


mask("window", ("Sky", "Outside"))
mask("front", ("FootOfBed",), True)
mask("pillow", ("Pillow",))

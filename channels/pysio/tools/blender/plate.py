"""Renders the room as a still background, without Pysio, blanket and toys.

blender -b scene_bedroom.blend -P plate.py -- OUTDIR
Writes bed.png, room.png, stairs.png and bed_front.png (white where the foot of the bed covers him).
"""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy

from plate_views import SHOTS

AWAY = ("Pysio_", "Dino", "Block", "Roof", "Pawn", "Board", "Fields", "Blanket", "Flake")

out = os.path.abspath(sys.argv[sys.argv.index("--") + 1])
sc = bpy.context.scene
for o in sc.objects:
    if o.name.startswith(AWAY):
        o.hide_render = True
sc.eevee.taa_render_samples = 48
for name, frame in SHOTS.items():
    sc.frame_set(frame)
    sc.render.filepath = os.path.join(out, name + ".png")
    bpy.ops.render.render(write_still=True)

# the foot of the bed alone, white on black
bed = bpy.data.objects["BedFrame"]
me = bed.data.copy()
front = bpy.data.objects.new("BedFront", me)
sc.collection.objects.link(front)
front.matrix_world = bed.matrix_world.copy()
import bmesh

bm = bmesh.new()
bm.from_mesh(me)
bmesh.ops.delete(bm, geom=[f for f in bm.faces if min(v.co.x for v in f.verts) < 1.22], context="FACES")
bm.to_mesh(me)
m = bpy.data.materials.new("mask")
m.use_nodes = True
m.node_tree.nodes.clear()
em = m.node_tree.nodes.new("ShaderNodeEmission")
ou = m.node_tree.nodes.new("ShaderNodeOutputMaterial")
m.node_tree.links.new(em.outputs[0], ou.inputs[0])
me.materials.clear()
me.materials.append(m)
for o in sc.objects:
    if o != front:
        o.hide_render = True
sc.use_nodes = False
sc.frame_set(SHOTS["bed"])
sc.render.filepath = os.path.join(out, "bed_front.png")
bpy.ops.render.render(write_still=True)

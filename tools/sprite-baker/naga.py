"""blender -b art_src/Naga.blend -P tools/sprite-baker/naga.py

Animate the model's rigid groups for the sprite baker without editing the source.
"""
from math import pi, sin
from pathlib import Path

import bpy


def pose(group_obj, t, clip):
    group = group_obj.name
    wave = sin(2 * pi * t)
    lift = sin(pi * t)
    if group == "Coil":
        if clip == "run":
            group_obj.rotation_euler.z += 0.18 * wave
        return
    side = 1 if group == "Left arm" else -1 if group == "Right arm" else 0
    if clip in ("idle", "run"):
        group_obj.location.x += (0.19 if clip == "run" else 0.06) * wave
        group_obj.location.z += 0.08 * sin(4 * pi * t if clip == "run" else 2 * pi * t)
        group_obj.rotation_euler.x += side * 0.2 * wave
    elif clip == "spit":
        group_obj.location.y += 0.42 * lift - 0.58 * t**4
        group_obj.location.z += 0.22 * lift - 0.24 * t**4
        group_obj.rotation_euler.y += side * 0.6 * lift
        if group == "Mask":
            group_obj.rotation_euler.x -= 0.25 * lift
    elif clip == "hit":
        group_obj.location.y += 0.38 * lift
        group_obj.location.z -= 0.21 * lift
    elif clip == "death":
        group_obj.location.z -= 2.55 * t**2
        group_obj.location.y -= 0.72 * t
        group_obj.rotation_euler.x += 1.1 * t if group == "Mask" else 0


for group_obj in bpy.data.objects["Character"].children:
    base = group_obj.matrix_basis.copy()
    anim = group_obj.animation_data_create()
    for name, length in [("idle", 36), ("run", 16), ("spit", 10), ("hit", 6), ("death", 16)]:
        for frame in range(length + 1):
            group_obj.matrix_basis = base
            pose(group_obj, frame / length, name)
            for path in ("location", "rotation_euler"):
                group_obj.keyframe_insert(data_path=path, frame=frame)
        action = anim.action
        anim.action = None
        track = anim.nla_tracks.new()
        track.name = name
        track.strips.new(name, 0, action)
        track.mute = True
    group_obj.matrix_basis = base

# Use the source viewport palette. glTF cannot export the studio shaders.
for material in bpy.data.materials:
    color = material.diffuse_color[:]
    material.use_nodes = True
    nodes = material.node_tree.nodes
    nodes.clear()
    shader = nodes.new("ShaderNodeBsdfPrincipled")
    shader.inputs["Base Color"].default_value = color
    output = nodes.new("ShaderNodeOutputMaterial")
    material.node_tree.links.new(shader.outputs[0], output.inputs["Surface"])

root = bpy.data.objects["Character"]
bpy.ops.object.select_all(action="DESELECT")
for part in [root, *root.children_recursive]:
    part.select_set(True)
bpy.ops.export_scene.gltf(
    filepath=str(Path(bpy.data.filepath).with_suffix(".glb")),
    export_animation_mode="NLA_TRACKS", export_frame_range=False, export_apply=True, use_selection=True,
)

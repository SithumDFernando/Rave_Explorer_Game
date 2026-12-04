"""Export the complete facility and create an independent character-scale review."""
import hashlib
import json
from pathlib import Path
import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parent
assert bpy.app.background, "Run in a separate background Blender process."
bpy.ops.wm.open_mainfile(filepath=str(ROOT/'facility_master_greybox.blend'))
scene = bpy.context.scene
scene.frame_set(1)
roofs = next(c for c in bpy.data.collections if c.name.startswith('Roofs'))
roofs.hide_viewport = False
bpy.ops.object.select_all(action='DESELECT')
meshes = [o for o in scene.objects if o.type == 'MESH']
for obj in meshes:
    obj.select_set(True)
bpy.ops.export_scene.gltf(
    filepath=str(ROOT/'facility_master.glb'), use_selection=True,
    export_apply=True, export_extras=True, export_animations=True,
    export_animation_mode='ACTIONS',
)
expected = {o.name for o in meshes}
boxes = json.loads((ROOT/'collision_boxes.json').read_text())
assert all(b['name'] in expected for b in boxes)
assert len(boxes) == sum(o.rigid_body is not None for o in meshes)

# Validate a fresh import so coordinate conversion and packaged textures are exercised.
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(ROOT/'facility_master.glb'))
imported = {o.name for o in bpy.context.scene.objects if o.type == 'MESH'}
assert imported == expected, (expected-imported, imported-expected)
assert all(image.packed_file for image in bpy.data.images if image.source == 'FILE')
report = {
    'meshCount': len(imported), 'colliderCount': len(boxes),
    'roundTripMeshNames': 'passed', 'embeddedTextures': 'passed',
    'sha256': hashlib.sha256((ROOT/'facility_master.glb').read_bytes()).hexdigest(),
    'validationScope': 'Blender export and reimport',
}
(ROOT/'export_validation.json').write_text(json.dumps(report,indent=2)+'\n')

bpy.ops.wm.open_mainfile(filepath=str(ROOT/'facility_master_greybox.blend'))
scene = bpy.context.scene
next(c for c in bpy.data.collections if c.name.startswith('Roofs')).hide_viewport = False
before = set(scene.objects)
character = ROOT.parents[1]/'models'/'Rave_Rebuilt_V1.glb'
bpy.ops.import_scene.gltf(filepath=str(character))
new_objects = set(scene.objects)-before
for obj in new_objects:
    if obj.animation_data:
        obj.animation_data_clear()
scene.frame_set(1)
bpy.context.view_layer.update()
graph = bpy.context.evaluated_depsgraph_get()
points = []
for obj in new_objects:
    # Blender's glTF importer creates a hidden shape for displaying bones.
    if obj.type != 'MESH' or not obj.visible_get() or obj.hide_render:
        continue
    evaluated = obj.evaluated_get(graph)
    mesh = evaluated.to_mesh()
    points.extend(evaluated.matrix_world @ vertex.co for vertex in mesh.vertices)
    evaluated.to_mesh_clear()
height = max(p.z for p in points)-min(p.z for p in points)
offset = Vector((0,4,-min(p.z for p in points)))
for obj in new_objects:
    if obj.parent not in new_objects:
        obj.location += offset
scene.camera = bpy.data.objects['02 · S01 bay and door']
scene.world.use_nodes = True
scene.world.node_tree.nodes['Background'].inputs['Strength'].default_value = .15
scene.render.filepath = str(ROOT/'rave_scale_review.png')
bpy.context.preferences.filepaths.save_version = 0
bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/'facility_scale_review.blend'))
bpy.ops.render.render(write_still=True)
report['raveRestPoseHeightMeters'] = round(height,4)
(ROOT/'export_validation.json').write_text(json.dumps(report,indent=2)+'\n')
print(json.dumps(report))

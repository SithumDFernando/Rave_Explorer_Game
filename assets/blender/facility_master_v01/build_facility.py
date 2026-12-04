"""Build in background Blender with --factory-startup --python build_facility.py."""

import json
from pathlib import Path

import bpy
from mathutils import Vector
import numpy as np


ROOT = Path(__file__).resolve().parent
scene = bpy.context.scene
assert bpy.app.background, "Build this scene in a separate background Blender process."
assert all(obj.name in {"Cube", "Camera", "Light"} for obj in scene.objects), "Use a factory scene."
for obj in tuple(scene.objects):
    bpy.data.objects.remove(obj, do_unlink=True)
scene.unit_settings.system = 'METRIC'
scene.render.image_settings.file_format = 'PNG'
scene.render.resolution_x = 1080
scene.render.resolution_y = 720
scene.render.resolution_percentage = 100
scene.render.engine = 'CYCLES'
scene.cycles.samples = 12
scene.cycles.use_denoising = True


def group(name, parent=None):
    result = bpy.data.collections.new(name)
    (parent or scene.collection).children.link(result)
    return result


def material(name, color, roughness=.7, metal=0, pattern=None, glow=0):
    mat = bpy.data.materials.new(name)
    mat.diffuse_color = (*color, 1)
    mat.use_nodes = True
    nodes = mat.node_tree.nodes
    pbr = nodes.get('Principled BSDF')
    pbr.inputs['Base Color'].default_value = (*color, 1)
    pbr.inputs['Roughness'].default_value = roughness
    pbr.inputs['Metallic'].default_value = metal
    if glow:
        pbr.inputs['Emission Color'].default_value = (*color, 1)
        pbr.inputs['Emission Strength'].default_value = glow
    if pattern:
        size = 256
        row, col = np.indices((size, size))
        rng = np.random.default_rng(2027)
        value = 1 + rng.normal(0, .033, (size, size))
        if pattern == 'tile':
            seam = np.minimum(row % 128, col % 128) < 2
            value[seam] *= .54
            value[~seam] += .035 * ((row[~seam] // 128 + col[~seam] // 128) % 2)
        elif pattern == 'paint':
            value[(row % 128) < 2] *= .63
        else:
            value += rng.uniform(-.09, .09, (size, 1))
        image = bpy.data.images.new(name + ' · 256 px', size, size)
        rgba = np.ones((size, size, 4), dtype=np.float32)
        rgba[:, :, :3] = np.clip(value[:, :, None] * color, 0, 1)
        image.pixels.foreach_set(rgba.ravel())
        image.pack()
        tex = nodes.new('ShaderNodeTexImage')
        tex.image = image
        mat.node_tree.links.new(tex.outputs['Color'], pbr.inputs['Base Color'])
    return mat


floor = material('Composite · 2 m tile', (.32, .36, .37), pattern='tile')
pale = material('Ceramic-coated panels', (.69, .72, .69), pattern='paint')
metal = material('Graphite steel', (.095, .12, .14), .5, .4, 'brush')
alloy = material('Brushed alloy', (.37, .43, .45), .42, .64, 'brush')
ochre = material('Industrial ochre', (.51, .25, .07), .61, .18)
amber = material('Amber standby', (1, .42, .11), glow=3)
cool = material('Cool diffuser', (.50, .76, 1), glow=3)
green = material('Garden leaf', (.16, .29, .09))
water = material('Irrigation water', (.055, .19, .19), .18, .35)
earth = material('Mountain rock and soil', (.19, .22, .15), pattern='brush')

sectors = {
    'S01': group('S01 · Activation chamber and link'),
    'S02': group('S02 · Atrium and freight approach'),
    'S03': group('S03 · Industrial hall'),
    'S04': group('S04 · Security transit'),
    'S05': group('S05 · Forgotten gardens'),
    'S06': group('S06 · Research wing'),
    'S07': group('S07 · Central core'),
    'S08': group('S08 · Exterior threshold'),
}
roofs = group('Roofs · toggle for cutaway')
review = group('Review cameras and lighting')
kit = group('Kit · S01 door and 4 m bay', sectors['S01'])
meshes = {}
colliders = []


def vector(x, y, z):
    return Vector((x, -z, y))


def box(collection, name, bounds, mat, *, solid=True, bevel=0):
    """Bounds are game-space x min/max, z min/max, y min/max."""
    x, X, z, Z, y, Y = bounds
    assert x < X and z < Z and y < Y, (name, bounds)
    size = tuple(round(v, 5) for v in (X-x, Z-z, Y-y))
    key = (*size, mat.name)
    if key not in meshes:
        a, b, c = (d / 2 for d in size)
        vertices = [
            (-a,-b,-c), (a,-b,-c), (a,b,-c), (-a,b,-c),
            (-a,-b,c), (a,-b,c), (a,b,c), (-a,b,c),
        ]
        mesh = bpy.data.meshes.new(mat.name + ' panel')
        mesh.from_pydata(vertices, [], [
            (3,2,1,0), (4,5,6,7), (0,1,5,4), (1,2,6,5), (2,3,7,6), (3,0,4,7),
        ])
        mesh.update()
        uv = mesh.uv_layers.new()
        for poly in mesh.polygons:
            axes = (0, 1) if abs(poly.normal.z) > .5 else ((1, 2) if abs(poly.normal.x) > .5 else (0, 2))
            for index in poly.loop_indices:
                point = vertices[mesh.loops[index].vertex_index]
                uv.data[index].uv = tuple((point[i] + size[i] / 2) / 4 for i in axes)
        mesh.materials.append(mat)
        meshes[key] = mesh
    obj = bpy.data.objects.new(name, meshes[key])
    collection.objects.link(obj)
    obj.location = vector((x+X)/2, (y+Y)/2, (z+Z)/2)
    if bevel:
        edge = obj.modifiers.new('Machined edges', 'BEVEL')
        edge.width = bevel
        edge.segments = 2
        obj.modifiers.new('Weighted normals', 'WEIGHTED_NORMAL')
    if solid:
        obj['collider'] = 'box'
        colliders.append((obj, bounds))
    return obj


def deck(collection, name, rect, level, mat=floor):
    return box(collection, name, (*rect, level-.25, level), mat)


def wall(collection, name, side, at, start, end, bottom, top, cuts, mat):
    """Split the wall around full-height or raised portal apertures."""
    depth = .25
    interval = (at, at+depth) if side in 'NW' else (at-depth, at)

    def piece(a, b, low, high):
        if b-a > .001 and high-low > .001:
            rect = (a,b,*interval) if side in 'NS' else (*interval,a,b)
            box(collection, name, (*rect, low, high), mat)

    cursor = start
    for a, b, low, high in sorted(cuts):
        assert start <= a < b <= end and bottom <= low < high <= top
        piece(cursor,a,bottom,top)
        piece(a,b,bottom,low)
        piece(a,b,high,top)
        cursor = b
    piece(cursor,end,bottom,top)


def room(code, rect, bottom, top, cuts, mat=pale, cap=.5, floor_parts=None):
    col = sectors[code]
    x, X, z, Z = rect
    for part in floor_parts or (rect,):
        deck(col, 'Floor', part, bottom)
    box(roofs, code + ' roof', (*rect, top, top+cap), metal)
    for side, at, a, b in [('N',z,x,X), ('S',Z,x,X), ('W',x,z,Z), ('E',X,z,Z)]:
        wall(col, side+' wall', side, at, a, b, bottom, top, cuts.get(side, []), mat)
    return col


def stair(col, name, x, X, south, north, start, finish, count):
    step = (south-north)/count
    for i in range(count):
        y = start + (finish-start)*(i+1)/count
        z = south-step*i
        deck(col, name, (x,X,z-step,z), y)
        for edge in (x, X-.1):
            box(col, name+' edge guard', (edge,edge+.1,z-step,z,y,y+1.1), metal)


def light(name, pos, target, power, tint, size):
    data = bpy.data.lights.new(name, 'AREA')
    data.energy = power
    data.color = tint
    data.shape = 'DISK'
    data.size = size
    obj = bpy.data.objects.new(name, data)
    review.objects.link(obj)
    obj.location = vector(*pos)
    obj.rotation_euler = (vector(*target)-obj.location).to_track_quat('-Z','Y').to_euler()


s01 = room('S01', (-6,6,-6,6), 0, 4, {'N':[(-3.15,3.15,0,4)]})
for idx, rect in enumerate([(-2,2,-10,-6),(-2,12,-14,-10),(8,12,-20,-14)]):
    deck(s01, 'Link deck', rect, 0)
    box(roofs, 'Link roof', (*rect,4,4.25), metal)
for rect in [(-2.25,-2,-14,-6), (2,2.25,-10,-6), (2.25,12.25,-10,-9.75),
             (-2,8,-14.25,-14), (12,12.25,-20,-10), (7.75,8,-20,-14)]:
    box(s01, 'Link baffle', (*rect,0,4), pale)
box(s01, 'Cradle plinth', (2,5,0,2,0,.42), metal)
box(s01, 'Cradle back', (4.55,5,.15,1.85,.42,2.5), alloy, bevel=.08)
box(s01, 'Boot console', (-3.5,-2.5,-4.75,-4,0,1.6), metal, bevel=.10)
box(s01, 'Console display', (-3.38,-2.62,-4.65,-4.12,1.6,1.63), cool, solid=False)

# The aperture stays 3 × 4 m. Fasten the trim outside the clear passage.
for a,b in [(-1.79,-1.5),(1.5,1.79)]:
    box(kit, 'Door pocket trim', (a,b,-5.88,-5.61,0,4), metal, bevel=.03)
    box(kit, 'Sill status lamp', (a+.06,b-.06,-5.61,-5.58,.13,.26), amber, solid=False)
for a,b in [(-3.15,-1.5),(1.5,3.15)]:
    box(kit, 'Room-side pocket skin', (a,b,-5.87,-5.75,0,4), pale)
    box(kit, 'Corridor-side pocket skin', (a,b,-6.25,-6.13,0,4), metal)
for a,b,label,dx in [(-1.5,0,'L',-1.6),(0,1.5,'R',1.6)]:
    leaf = box(kit, 'Door leaf '+label, (a,b,-6.09,-5.91,.04,3.96), alloy, bevel=.025)
    leaf.keyframe_insert('location', frame=1)
    leaf.location.x += dx
    leaf.keyframe_insert('location', frame=36)
    leaf['travel_m'] = dx
box(kit, 'Payload-independent service control', (-2.01,-1.81,-5.74,-5.59,1.2,1.54), metal, bevel=.03)
box(kit, 'Standby inset', (-1.97,-1.85,-5.59,-5.57,1.39,1.47), amber, solid=False)
for x in (-6,-2):
    box(kit, 'Bay main rib', (x,x+.15,-5.62,-5.31,0,3.99), metal, bevel=.025)
for y, Y in [(0,.28),(.32,1.13),(1.26,2.52),(2.57,3.67)]:
    box(kit, 'Bay panel', (-5.8,-2.09,-5.71,-5.60,y,Y), pale, bevel=.015)
box(kit, 'Bay utility channel', (-5.8,-2.09,-5.75,-5.68,1.13,1.26), alloy, bevel=.01)
box(kit, 'Bay ceiling light frame', (-5.85,-2,-5.5,-5.22,3.70,3.98), metal, bevel=.018)
box(kit, 'Bay diffuser', (-5.70,-2.15,-5.45,-5.26,3.665,3.70), amber, solid=False)
light('Wake room bounce', (0,3.7,1),(0,0,-4),260,(1,.79,.58),3)
light('Door and bay task light', (-3.6,3.5,-4.7),(-3.8,1.4,-5.6),130,(1,.76,.46),2.4)

s02 = room('S02', (-14,34,-68,-20), -8, 19,
           {'S':[(8,12,0,4),(18,24,-8,-4)]})
deck(s02, 'Entry balcony', (4,16,-28,-20), 0)
deck(s02, 'East landing', (16,30,-26,-22), 0)
stair(s02, 'Court stair', 26, 30, -26, -54, 0, -8, 32)
for rect in [(4,16,-28,-27.88),(4,4.12,-28,-20),(15.88,16,-28,-26),
             (15.88,16,-22,-20),(16,26,-26,-25.88),(16,30,-22.12,-22),(29.88,30,-26,-22),
             (4,8,-20.12,-20),(12,16,-20.12,-20)]:
    box(s02, 'Overlook guard', (*rect,0,1.15), alloy)
box(s02, 'Tower spine', (11.5,16.5,-47,-42,-8,18.75), metal)
deck(s02, 'Bridge', (-14,34,-46.7,-42.3), 4.25, alloy)
for z in (-46.7,-42.43):
    box(s02, 'Bridge guard', (-14,34,z,z+.13,4.25,5.35), alloy)
for z in range(-65,-22,4):
    for x in (-13.75,33.25):
        box(s02, 'Atrium bay rib', (x,x+.5,z,z+.42,-8,18.99), metal)
for rect in [(18,24,-20,-11),(24,36,-15,-11)]:
    deck(s02, 'Freight deck', rect, -8)
    box(roofs, 'Freight roof', (*rect,-4,-3.75), metal)
for rect in [(17.75,18,-20,-11),(24,24.25,-20,-15),(24,36,-15.25,-15),
             (18,36,-11,-10.75)]:
    box(s02, 'Freight passage skin', (*rect,-8,-4), ochre)

s03 = room('S03', (36,76,-40,4), -8, 4, {'N':[(52,60,-8,-3)], 'W':[(-15,-11,-8,-4)]}, alloy)
deck(s03, 'Observation catwalk', (38,61,-22,-18), -4, metal)
stair(s03, 'Catwalk access', 59, 61, -6, -18, -8, -4, 20)
for rect in [(38,61,-22,-21.9),(38,59,-18.1,-18),(38,38.1,-22,-18)]:
    box(s03, 'Catwalk guard', (*rect,-4,-2.9), alloy)
box(s03, 'Conveyor body', (46,69,-31,-28,-8,-6.7), metal)
for x in (48,56,64):
    box(s03, 'Manipulator pedestal', (x,x+1,-33,-32,-8,-5), ochre)

s04 = room('S04', (44,68,-88,-40), -8, 11.5,
           {'S':[(52,60,-8,-3)], 'W':[(-86,-78,8,11.5)]}, metal,
           floor_parts=[(44,68,-88,-86.5),(44,68,-77.5,-40),
                        (44,54,-86.5,-77.5),(60,68,-86.5,-77.5)])
for x in (52,55):
    box(s04, 'Rail', (x,x+.1,-77,-40,-8,-7.92), alloy)
for y in (0,8):
    deck(s04, 'Checkpoint deck' if y == 0 else 'Upper arrival', (44,54,-87,-77), y)
    for rect in [(44,54,-87,-86.9),(44,54,-77.1,-77),(53.9,54,-87,-86.5),(53.9,54,-77.5,-77)]:
        box(s04, 'Landing guard', (*rect,y,y+1.1), alloy)
lift = deck(s04, 'Cargo lift platform', (54,60,-86.5,-77.5), -8, ochre)
for frame, y in [(1,-8),(60,-8),(120,0),(160,0),(220,8)]:
    lift.location.z = y-.125
    lift.keyframe_insert('location', frame=frame)
lift['stops_m'] = [-8,0,8]
for x,z in [(60,-86.5),(60,-77.85),(54,-86.85),(54,-77.5)]:
    box(s04, 'Lift guide', (x,x+.3,z,z+.3,-8,11.49), alloy)

s05 = room('S05', (12,44,-104,-74), 8, 19.5,
           {'E':[(-86,-78,8,11.5)], 'W':[(-92,-84,8,12)]})
box(s05, 'Irrigation channel blockout', (18,39,-97,-95,8,8.15), water, solid=False)
box(s05, 'Tree planter', (21,28,-101,-97,8,8.75), earth)
box(s05, 'Preserved tree trunk proxy', (24,25,-99.5,-98.5,8.75,14.8), earth)
for rect, y,Y in [((21,28,-101,-97),13.7,16),((22,27,-100.6,-97.4),16,17.4)]:
    box(s05, 'Tree canopy volume', (*rect,y,Y), green)

s06 = room('S06', (-28,12,-108,-74), 8, 15.5,
           {'E':[(-92,-84,8,12)], 'N':[(-4,4,8,12)]})
box(s06, 'Decon return', (7,7.25,-95,-85,8,12.5), alloy)
for x in (-22,-17,-12):
    box(s06, 'Archive rack', (x,x+2,-93,-86,8,11.2), alloy)
box(s06, 'Observation panel proxy', (-24,-11,-103,-102.75,8,12), water)
box(s06, 'Evidence console', (-16,-13,-101,-100,8,9.5), metal)

s07 = room('S07', (-14,14,-144,-108), 8, 23.5,
           {'S':[(-4,4,8,12)], 'N':[(4,10,12,16)]})
box(s07, 'Entry baffle', (-7,4,-112,-111.5,8,13.25), metal)
box(s07, 'Core spine', (-6,2,-138,-124,8,23.49), alloy)
stair(s07, 'Core ascent', 4, 10, -120, -136, 8, 12, 24)
deck(s07, 'Final gate landing', (4,10,-144,-136), 12, alloy)
for x in (4,9.9):
    box(s07, 'Final deck guard', (x,x+.1,-144,-136,12,13.1), metal)

s08 = sectors['S08']
for rect in [(4,10,-148,-144),(4,16,-152,-148)]:
    deck(s08, 'Vestibule floor', rect, 12)
    box(roofs, 'Exit canopy', (*rect,16,16.25), metal)
for rect in [(4,4.25,-152,-144),(9.75,10,-148,-144),(4,11,-152,-151.75),
             (10,16,-148.25,-148),(15.75,16,-152,-148)]:
    box(s08, 'Opaque vestibule return', (*rect,12,16), pale)
deck(s08, 'Terrace approach', (11,36,-199,-152), 12, earth)
deck(s08, 'Reverse overlook', (27,44,-205,-196), 11.75, earth)
box(s08, 'Terrain massing', (-40,60,-220,-152,3,11.5), earth)
for x,z in [(-29,-189),(-15,-172),(2,-204),(45,-177),(49,-208),(-22,-211)]:
    box(s08, 'Tree trunk proxy', (x,x+.45,z,z+.45,11.5,15), earth)
    box(s08, 'Forest canopy proxy', (x-1.6,x+2.15,z-1.6,z+2.15,14,18.7), green)


def camera(name, eye, target, lens, ortho=None):
    data = bpy.data.cameras.new(name)
    data.lens = lens
    data.clip_start = .1
    data.clip_end = 250
    if ortho:
        data.type = 'ORTHO'
        data.ortho_scale = ortho
    obj = bpy.data.objects.new(name, data)
    review.objects.link(obj)
    obj.location = vector(*eye)
    obj.rotation_euler = (vector(*target)-obj.location).to_track_quat('-Z','Y').to_euler()
    return obj


overview = camera('01 · Full facility cutaway', (92,92,-48), (15,0,-108), 35, 279)
door_view = camera('02 · S01 bay and door', (-4.7,2.35,1.65),(-2.1,1.85,-5.5), 27)
camera('03 · Balcony overlook', (10,2.4,-21), (17,0,-47), 29)
camera('04 · Reverse overlook', (35,14,-200), (9,16,-111), 35)

# Blender collides against the visible solid blocks. Export the same bounds for
# a future worldState registration pass so the render and physics agree.
scene.frame_set(1)
for obj, _ in colliders:
    bpy.context.view_layer.objects.active = obj
    bpy.ops.rigidbody.object_add()
    obj.rigid_body.type = 'PASSIVE'
    obj.rigid_body.collision_shape = 'BOX'
    obj.rigid_body.use_margin = False
    if obj in (lift,) or obj.name.startswith('Door leaf'):
        obj.rigid_body.kinematic = True
scene.frame_end = 220

collision_data = []
for obj, (x, X, z, Z, y, Y) in colliders:
    record = dict(name=obj.name, minX=x, maxX=X, minY=y, maxY=Y, minZ=z, maxZ=Z, surface='metal')
    if 'travel_m' in obj:
        record['travelX'] = obj['travel_m']
    if obj == lift:
        record['stopsY'] = list(obj['stops_m'])
    collision_data.append(record)
assert len(collision_data) == sum(obj.rigid_body is not None for obj in scene.objects)

# Save a material-colored cutaway view. Roofs can be enabled from the Outliner.
scene.camera = overview
roofs.hide_viewport = True
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type == 'VIEW_3D':
            space = area.spaces.active
            space.clip_end = 500
            space.shading.color_type = 'MATERIAL'
            space.region_3d.view_distance = 177
            space.region_3d.view_location = vector(14,0,-103)
            space.region_3d.view_rotation = overview.rotation_euler.to_quaternion()

bpy.context.preferences.filepaths.save_version = 0
bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/'facility_master_greybox.blend'))
(ROOT/'collision_boxes.json').write_text(json.dumps(collision_data, indent=2)+'\n', encoding='utf-8')

# Export the trial assembly in local space. Its root marks the S01 threshold.
origin = vector(0,0,-6)
root = bpy.data.objects.new('S01 door and bay · threshold origin', None)
kit.objects.link(root)
bpy.ops.object.select_all(action='DESELECT')
root.select_set(True)
for obj in list(kit.objects):
    if obj == root:
        continue
    obj.parent = root
    if obj.animation_data is None:
        obj.location -= origin
    else:
        for frame in (1,36):
            scene.frame_set(frame)
            obj.location -= origin
            obj.keyframe_insert('location', frame=frame)
    obj.select_set(True)
scene.frame_set(1)
bpy.ops.export_scene.gltf(filepath=str(ROOT/'s01_bay_and_door.glb'), use_selection=True,
                          export_apply=True, export_animations=True,
                          export_animation_mode='ACTIVE_ACTIONS',
                          export_nla_strips_merged_animation_name='Open bay door')
root.location = origin
scene.camera = overview
roofs.hide_render = True
scene.render.engine = 'BLENDER_WORKBENCH'
scene.display.shading.color_type = 'MATERIAL'
scene.display.shading.light = 'STUDIO'
scene.display.shading.show_cavity = True
scene.display.shading.cavity_type = 'BOTH'
scene.render.filepath = str(ROOT/'facility_cutaway.png')
bpy.ops.render.render(write_still=True)

print(f'Facility complete: {len(collision_data)} collision boxes')

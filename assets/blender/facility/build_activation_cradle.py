"""Build the standalone HR01 Blender source and GLB from the S01 cradle studies."""
from math import pi
from pathlib import Path

import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[3]
SOURCE = ROOT / "assets/blender/facility"
EXPORT = ROOT / "assets/models/facility"

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.unit_settings.system = "METRIC"
kit = bpy.data.collections.new("HR01 | Activation Cradle")
scene.collection.children.link(kit)

def place(obj, parent=None):
    for collection in list(obj.users_collection):
        collection.objects.unlink(obj)
    kit.objects.link(obj)
    obj.parent = parent
    return obj

def empty(name, position, parent=None):
    obj = place(bpy.data.objects.new(name, None), parent)
    obj.location = position
    obj.empty_display_size = .12
    return obj

asset = empty("HR01_ActivationCradle", (0, 0, 0))
kit.asset_mark()
kit.asset_data.description = "Upright Rave service cradle with a floor-level placement origin."

def material(name, color, metallic, roughness, emission=0):
    mat = bpy.data.materials.new(name)
    mat.diffuse_color = (*color, 1)
    mat.use_nodes = True
    shader = next(n for n in mat.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    shader.inputs["Base Color"].default_value = (*color, 1)
    shader.inputs["Metallic"].default_value = metallic
    shader.inputs["Roughness"].default_value = roughness
    shader.inputs["Emission Color"].default_value = (*color, 1)
    shader.inputs["Emission Strength"].default_value = emission
    return mat

graphite = material("Graphite powder coat", (.067, .059, .052), .56, .39)
enamel = material("Warm gray enamel", (.35, .31, .25), .4, .42)
steel = material("Machined edge steel", (.19, .16, .13), .77, .34)
rubber = material("Dark cradle pads", (.025, .022, .019), .12, .69)
bronze = material("Aged bronze couplings", (.24, .14, .067), .72, .38)
amber = material("Amber status diffuser", (1, .37, .061), .23, .3, 2.5)

def finish(obj, name, mat, bevel, parent):
    obj.name = name
    place(obj, parent)
    obj.data.materials.append(mat)
    if bevel:
        mod = obj.modifiers.new("Edge bevels", "BEVEL")
        mod.width = bevel
        mod.segments = 3
        normals = obj.modifiers.new("Weighted normals", "WEIGHTED_NORMAL")
        normals.keep_sharp = True
    return obj

def mesh(name, verts, faces, mat, bevel=.015):
    geom = bpy.data.meshes.new(name)
    geom.from_pydata(verts, [], faces)
    geom.update()
    obj = bpy.data.objects.new(name, geom)
    return finish(obj, name, mat, bevel, asset)

def box(name, pos, dims, mat, bevel=.018, parent=asset):
    bpy.ops.mesh.primitive_cube_add(size=1, location=pos)
    obj = bpy.context.object
    obj.dimensions = dims
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    return finish(obj, name, mat, bevel, parent)

def cylinder(name, pos, radius, length, mat, axis="Z", parent=asset):
    bpy.ops.mesh.primitive_cylinder_add(vertices=16, radius=radius, depth=length, location=pos)
    obj = finish(bpy.context.object, name, mat, .004, parent)
    if axis == "Y":
        obj.rotation_euler.x = pi / 2
    elif axis == "X":
        obj.rotation_euler.y = pi / 2
    for poly in obj.data.polygons:
        poly.use_smooth = len(poly.vertices) == 4
    return obj

def perimeter(x0, x1, y0, y1, cut):
    return [(x0+cut,y0),(x1-cut,y0),(x1,y0+cut),(x1,y1-cut),
            (x1-cut,y1),(x0+cut,y1),(x0,y1-cut),(x0,y0+cut)]

def plinth(name, lower, upper, z0, z1, mat):
    verts = [(x,y,z) for ring,z in ((lower,z0),(upper,z1)) for x,y in ring]
    faces = [tuple(reversed(range(8))), tuple(range(8,16))]
    faces += [(i,(i+1)%8,(i+1)%8+8,i+8) for i in range(8)]
    mesh(name, verts, faces, mat)

base = perimeter(-1.10, 1.10, -.86, .62, .24)
plinth("Foundation skid", base, base, 0, .073, graphite)
plinth("Sloped platform skirt", base, perimeter(-1.01,1.01,-.70,.55,.22), .07,.25, steel)
for x in (-.66,.66):
    bezel = box("Foot level lamp bezel", (x,-.791,.151), (.24,.052,.102), graphite)
    bezel.rotation_euler.x = -.73
    lamp = box("Foot level amber lamp", (x,-.811,.159), (.183,.026,.059), amber, .009)
    lamp.rotation_euler.x = -.73

def portal(name, outer, inner, front, rear, mat):
    verts = [(x,y,z) for y in (front,rear) for ring in (outer,inner) for x,z in ring]
    faces = []
    for i in range(8):
        j = (i+1)%8
        faces += [(i,j,j+8,i+8), (16+i,24+i,24+j,16+j),
                  (i,16+i,16+j,j), (8+i,8+j,24+j,24+i)]
    mesh(name, verts, faces, mat)

outer = perimeter(-.83,.83,.245,2.96,.26)
opening = perimeter(-.65,.65,.40,2.77,.20)
liner = perimeter(-.60,.60,.46,2.72,.18)
portal("Octagonal enclosure frame", outer, opening, -.24,.49, graphite)
portal("Machined inner rim", opening, liner, -.252,-.117, steel)
box("Rear service enclosure", (0,.412,1.58), (1.42,.37,2.53), graphite,.10)
box("Recessed inner backplate", (0,.198,1.58), (1.23,.135,2.34), enamel,.096)
box("Central service pad", (0,.094,1.54), (.59,.095,1.64), rubber,.056)
box("Head clearance pad", (0,.081,2.40), (.63,.125,.19), rubber,.049)
box("Upper task light housing", (0,-.005,2.731), (.55,.257,.085), graphite)
box("Upper amber downlight", (0,-.006,2.685), (.44,.130,.023), amber,.009)
box("Standing tray", (0,-.285,.345), (1.13,.83,.205), steel,.077)
box("Tray edge plate", (0,-.644,.389), (.56,.135,.095), enamel,.024)
for x in (-.245,.245):
    box("Boot tread pad", (x,-.33,.451), (.335,.515,.036), rubber,.023)
    for y in (-.50,-.415,-.33,-.245,-.16):
        box("Boot tread insert", (x,y,.471), (.265,.024,.012), steel,.004)

def cheek(name, center):
    profile = [(-.46,.251),(.39,.251),(.39,2.186),(-.16,2.186),(-.395,1.928)]
    verts = [(x,y,z) for x in (center-.111,center+.111) for y,z in profile]
    faces = [tuple(reversed(range(5))), tuple(range(5,10))]
    faces += [(i,(i+1)%5,(i+1)%5+5,i+5) for i in range(5)]
    mesh(name, verts, faces, enamel,.029)

for side, sign in (("L",-1),("R",1)):
    x = sign*.832
    cheek(f"Tapered outer service column {side}", x)
    box("Vertical lamp pocket", (x,-.435,1.557), (.109,.05,.40), graphite)
    box("Amber column indicator", (x,-.469,1.557), (.050,.025,.32), amber,.008)
    box("Lower intake housing", (x,-.468,.545), (.145,.03,.27), rubber,.008)
    for i in range(6):
        box("Lower intake louver", (x,-.489,.448+i*.039), (.121,.025,.017), steel,.004)
    cylinder("Latch rail", (sign*.590,.004,1.49), .041, 1.90, steel)
    for height, label in ((.82,"Lower"),(1.98,"Upper")):
        cylinder("Latch hinge", (sign*.603,-.065,height), .088,.22, bronze,"Z")
        pivot = empty(f"{label}_Latch_{side}_Pivot", (sign*.603,-.065,height), asset)
        box("Latch housing", (-sign*.062,-.092,0), (.265,.265,.188), graphite,.036,pivot)
        box("Latch pad", (-sign*.166,-.102,0), (.078,.196,.14), rubber,.020,pivot)
        box("Latch machine plate", (-sign*.051,-.229,0), (.175,.014,.104), enamel,.009,pivot)
    outer_x = sign*.952
    box("Side access cover", (outer_x,.035,1.18), (.032,.47,1.15), graphite,.023)
    for y in (-.14,.21):
        for z in (.708,1.653):
            cylinder("Access fastener", (sign*.97,y,z), .023,.025, steel,"X")

def line(name, points):
    spline = bpy.data.curves.new(name,"CURVE")
    spline.dimensions = "3D"
    spline.resolution_u = 10
    spline.bevel_depth = .033
    spline.bevel_resolution = 3
    path = spline.splines.new("BEZIER")
    path.bezier_points.add(len(points)-1)
    for point, co in zip(path.bezier_points, points):
        point.co = co
        point.handle_left_type = point.handle_right_type = "AUTO"
    obj = place(bpy.data.objects.new(name,spline),asset)
    obj.data.materials.append(graphite)
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.convert(target="MESH")

box("Rear coupler plate", (.27,.619,.92), (.69,.12,.94), steel,.047)
for i in range(3):
    x = .06+i*.176
    line("Rear service conduit", [(x,.657,1.26),(x,.754,1.23),(x,.823,1.10),(x,.826,.45),(x,.756,.33)])
    cylinder("Upper service union", (x,.668,1.26), .057,.084,bronze,"Y")
    cylinder("Lower service union", (x,.757,.34), .052,.095,bronze)
box("Recessed rear conduit guard", (.27,.608,.33), (.71,.259,.158), graphite,.041)

# Local boxes in Blender axes. GLTF extras survive export and the viewer reads them
# in model-relative Three.js coordinates. The center bay stays open at the front.
for name, center, size in (
    ("Base", (0,-.12,.126),(2.2,1.48,.252)),
    ("Tray", (0,-.285,.355),(1.13,.83,.23)),
    ("Rear", (0,.52,1.60),(1.45,.77,2.85)),
    ("Left", (-.788,-.015,1.23),(.35,.89,1.96)),
    ("Right", (.788,-.015,1.23),(.35,.89,1.96)),
    ("Left_upper", (-.71,.105,2.42),(.25,.73,.44)),
    ("Right_upper", (.71,.105,2.42),(.25,.73,.44)),
    ("Crown", (0,.11,2.81),(1.27,.72,.30)),
    ("Rear_conduits", (.27,.744,.788),(.51,.24,1.06)),
    # 0.79 m clear between latch guides for Rave's 0.72 m collision diameter.
    ("Left_latch_low", (-.53,-.20,.82),(.27,.29,.19)),
    ("Right_latch_low", (.53,-.20,.82),(.27,.29,.19)),
    ("Left_latch_high", (-.53,-.20,1.98),(.27,.29,.19)),
    ("Right_latch_high", (.53,-.20,1.98),(.27,.29,.19)),
):
    coll = empty("COL_" + name, center, asset)
    coll["collisionSize"] = [size[0],size[2],size[1]]
    coll.empty_display_size = .045

for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type == "VIEW_3D":
            space = area.spaces.active
            space.shading.color_type = "MATERIAL"
            space.overlay.show_extras = False
            space.region_3d.view_rotation = Vector((-3,5,-1.6)).to_track_quat("-Z","Y")
            space.region_3d.view_location = (0,0,1.42)
            space.region_3d.view_distance = 5.4
bpy.ops.object.select_all(action="DESELECT")
bpy.context.view_layer.objects.active = asset

EXPORT.mkdir(parents=True, exist_ok=True)
bpy.context.preferences.filepaths.save_version = 0
bpy.ops.wm.save_as_mainfile(filepath=str(SOURCE / "rave_activation_cradle.blend"))
bpy.ops.export_scene.gltf(filepath=str(EXPORT / "rave_activation_cradle.glb"),
                          export_format="GLB", export_apply=True, export_extras=True)

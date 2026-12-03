import bpy
import math

blend_path = r"assets\blender\rave_v0.blend"
bpy.ops.wm.open_mainfile(filepath=blend_path)

rig = bpy.data.objects['Rave_Rig']
bpy.context.view_layer.objects.active = rig
bpy.ops.object.mode_set(mode='POSE')

def rad(deg):
    return math.radians(deg)

def reset_pose():
    for pb in rig.pose.bones:
        pb.location = (0.0, 0.0, 0.0)
        pb.rotation_euler = (0.0, 0.0, 0.0)
        pb.scale = (1.0, 1.0, 1.0)

def set_curled_fingers_R():
    rig.pose.bones['Thumb1.R'].rotation_euler = (rad(20), rad(-20), rad(10))
    rig.pose.bones['Thumb2.R'].rotation_euler = (0, 0, rad(15))
    for finger, base in [('Index', 18), ('Middle', 22), ('Ring', 25), ('Pinky', 28)]:
        rig.pose.bones[f'{finger}1.R'].rotation_euler = (0, 0, rad(base))
        rig.pose.bones[f'{finger}2.R'].rotation_euler = (0, 0, rad(base-7))
        rig.pose.bones[f'{finger}3.R'].rotation_euler = (0, 0, rad(base))

def set_wave_fingers_L(spread_curl=1.0):
    rig.pose.bones['Thumb1.L'].rotation_euler = (rad(15), rad(20), rad(-10))
    rig.pose.bones['Thumb2.L'].rotation_euler = (0, 0, rad(-10))
    for finger in ['Index', 'Middle', 'Ring', 'Pinky']:
        rig.pose.bones[f'{finger}1.L'].rotation_euler = (0, 0, rad(-10 * spread_curl))
        rig.pose.bones[f'{finger}2.L'].rotation_euler = (0, 0, rad(-12 * spread_curl))
        rig.pose.bones[f'{finger}3.L'].rotation_euler = (0, 0, rad(-8 * spread_curl))

def set_idle_fingers_L():
    rig.pose.bones['Thumb1.L'].rotation_euler = (rad(20), rad(20), rad(-10))
    rig.pose.bones['Thumb2.L'].rotation_euler = (0, 0, rad(-15))
    for finger, base in [('Index', -18), ('Middle', -22), ('Ring', -25), ('Pinky', -28)]:
        rig.pose.bones[f'{finger}1.L'].rotation_euler = (0, 0, rad(base))
        rig.pose.bones[f'{finger}2.L'].rotation_euler = (0, 0, rad(base-7))
        rig.pose.bones[f'{finger}3.L'].rotation_euler = (0, 0, rad(base))

def apply_static_base():
    reset_pose()
    rig.pose.bones['Pelvis'].location = (0, 0, 0)
    rig.pose.bones['Pelvis'].rotation_euler = (0, 0, 0)
    rig.pose.bones['Spine'].rotation_euler = (0, 0, 0)
    rig.pose.bones['Chest'].rotation_euler = (0, 0, 0)
    rig.pose.bones['Neck'].rotation_euler = (0, 0, 0)
    rig.pose.bones['Head'].rotation_euler = (rad(-1.5), 0, rad(1.5))
    rig.pose.bones['EarFlap.L'].rotation_euler = (rad(2.5), 0, 0)
    rig.pose.bones['EarFlap.R'].rotation_euler = (rad(2.5), 0, 0)

    for side in ['L', 'R']:
        for part in ['Thigh', 'Shin', 'Foot', 'Toe']:
            rig.pose.bones[f'{part}.{side}'].location = (0, 0, 0)
            rig.pose.bones[f'{part}.{side}'].rotation_euler = (0, 0, 0)

    rig.pose.bones['UpperArm.R'].rotation_euler = (rad(6), 0, rad(67))
    rig.pose.bones['Forearm.R'].rotation_euler = (rad(12), rad(-30), 0)
    rig.pose.bones['Hand.R'].rotation_euler = (0, rad(-40), 0)
    set_curled_fingers_R()

ALL_BONES = [
    'Pelvis', 'Spine', 'Chest', 'Neck', 'Head', 'EarFlap.L', 'EarFlap.R',
    'Clavicle.L', 'UpperArm.L', 'Forearm.L', 'Hand.L',
    'Clavicle.R', 'UpperArm.R', 'Forearm.R', 'Hand.R',
    'Thigh.L', 'Shin.L', 'Foot.L', 'Toe.L',
    'Thigh.R', 'Shin.R', 'Foot.R', 'Toe.R',
] + [f'{f}{i}.{s}' for s in ('L', 'R') for f in ('Index', 'Middle', 'Ring', 'Pinky') for i in (1, 2, 3)] \
  + [f'Thumb{i}.{s}' for s in ('L', 'R') for i in (1, 2)]

def key_all(frame):
    for name in ALL_BONES:
        pb = rig.pose.bones[name]
        pb.keyframe_insert(data_path='location', frame=frame)
        pb.keyframe_insert(data_path='rotation_euler', frame=frame)

if 'Wave' in bpy.data.actions:
    bpy.data.actions.remove(bpy.data.actions['Wave'])

wave_act = bpy.data.actions.new(name='Wave')
wave_act.use_fake_user = True
rig.animation_data.action = wave_act

# Frame 1: Resting neutral pose matching Idle
apply_static_base()
rig.pose.bones['UpperArm.L'].rotation_euler = (rad(6), 0, rad(-67))
rig.pose.bones['Forearm.L'].rotation_euler = (rad(12), rad(30), 0)
rig.pose.bones['Hand.L'].rotation_euler = (0, rad(40), 0)
set_idle_fingers_L()
key_all(1)

# Frame 12: Raise Left Arm to shoulder/head level, open hand
apply_static_base()
rig.pose.bones['UpperArm.L'].rotation_euler = (rad(10), rad(-25), rad(-25))
rig.pose.bones['Forearm.L'].rotation_euler = (rad(10), rad(10), rad(110))
rig.pose.bones['Hand.L'].rotation_euler = (0, rad(10), 0)
set_wave_fingers_L(1.0)
key_all(12)

# Frame 20: Wave wrist outwards (Left)
apply_static_base()
rig.pose.bones['UpperArm.L'].rotation_euler = (rad(10), rad(-25), rad(-25))
rig.pose.bones['Forearm.L'].rotation_euler = (rad(10), rad(10), rad(120))
rig.pose.bones['Hand.L'].rotation_euler = (0, rad(28), rad(-15))
set_wave_fingers_L(1.0)
key_all(20)

# Frame 28: Wave wrist inwards (Right)
apply_static_base()
rig.pose.bones['UpperArm.L'].rotation_euler = (rad(10), rad(-25), rad(-25))
rig.pose.bones['Forearm.L'].rotation_euler = (rad(10), rad(10), rad(102))
rig.pose.bones['Hand.L'].rotation_euler = (0, rad(-18), rad(15))
set_wave_fingers_L(1.0)
key_all(28)

# Frame 36: Wave wrist outwards (Left)
apply_static_base()
rig.pose.bones['UpperArm.L'].rotation_euler = (rad(10), rad(-25), rad(-25))
rig.pose.bones['Forearm.L'].rotation_euler = (rad(10), rad(10), rad(120))
rig.pose.bones['Hand.L'].rotation_euler = (0, rad(28), rad(-15))
set_wave_fingers_L(1.0)
key_all(36)

# Frame 42: Wave wrist inwards (Right)
apply_static_base()
rig.pose.bones['UpperArm.L'].rotation_euler = (rad(10), rad(-25), rad(-25))
rig.pose.bones['Forearm.L'].rotation_euler = (rad(10), rad(10), rad(105))
rig.pose.bones['Hand.L'].rotation_euler = (0, rad(-10), rad(10))
set_wave_fingers_L(1.0)
key_all(42)

# Frame 49: Return smoothly to Resting neutral pose matching Idle
apply_static_base()
rig.pose.bones['UpperArm.L'].rotation_euler = (rad(6), 0, rad(-67))
rig.pose.bones['Forearm.L'].rotation_euler = (rad(12), rad(30), 0)
rig.pose.bones['Hand.L'].rotation_euler = (0, rad(40), 0)
set_idle_fingers_L()
key_all(49)

for layer in wave_act.layers:
    for strip in layer.strips:
        for cbag in strip.channelbags:
            for fc in cbag.fcurves:
                for kp in fc.keyframe_points:
                    kp.interpolation = 'BEZIER'
                    kp.handle_left_type = 'AUTO_CLAMPED'
                    kp.handle_right_type = 'AUTO_CLAMPED'

rig.animation_data.action = bpy.data.actions['Idle']
bpy.context.scene.frame_set(1)
bpy.ops.object.mode_set(mode='OBJECT')
bpy.ops.wm.save_mainfile()
print("Saved clean Wave action to blend file.")

# Now re-export GLB
export_path = r"assets\models\Rave_Rigged.glb"
bpy.ops.export_scene.gltf(
    filepath=export_path,
    export_format='GLB',
    export_animations=True,
    export_animation_mode='ACTIONS',
    export_def_bones=True,
    export_bake_animation=True,
)
print("Re-exported GLB successfully.")

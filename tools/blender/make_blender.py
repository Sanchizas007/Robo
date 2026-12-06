import json
from math import atan2, cos, degrees, pi, radians, sin, sqrt
from pathlib import Path

import bpy
from mathutils import Matrix, Vector

here = Path(__file__).resolve().parent
tiles = json.loads((here / "tiles.json").read_text())

CENTER = 49.5
GROUND = 126
CANVAS = 192
CAMERA_Y = 82
FPS = 24

# Joint locations are the pivots in the approved 100×128 sprite.
joints = {
    "root": (49.5, 126), "pelvis": (49.5, 75), "torso": (51, 72), "neck": (50.5, 48),
    "head": (50.5, 46), "antenna": (30.2, 17), "pack": (28.1, 51),
    "arm_near": (41.6, 52.8), "forearm_near": (29.9, 66.3), "hand_near": (27.9, 80.8),
    "arm_far": (63.8, 53.5), "forearm_far": (61.9, 68.4), "hand_far": (68, 80.7),
    "thigh_near": (44, 78.5), "shin_near": (42, 95.2), "foot_near": (34.8, 113.3),
    "thigh_far": (58, 80), "shin_far": (63.1, 95.1), "foot_far": (61.2, 113.3),
}
parents = {
    "root": None, "pelvis": "root", "torso": "pelvis", "neck": "torso", "head": "neck",
    "antenna": "head", "pack": "torso", "arm_near": "torso", "forearm_near": "arm_near",
    "hand_near": "forearm_near", "arm_far": "torso", "forearm_far": "arm_far",
    "hand_far": "forearm_far", "thigh_near": "pelvis", "shin_near": "thigh_near",
    "foot_near": "shin_near", "thigh_far": "pelvis", "shin_far": "thigh_far", "foot_far": "shin_far",
}
tails = {
    "root": (49.5, 112), "pelvis": (49.5, 64), "torso": (47, 54), "neck": (50.5, 43),
    "head": (61, 33), "antenna": (27, 6), "pack": (25, 58),
    "arm_near": joints["forearm_near"], "forearm_near": joints["hand_near"], "hand_near": (28, 90),
    "arm_far": joints["forearm_far"], "forearm_far": joints["hand_far"], "hand_far": (69, 88),
    "thigh_near": joints["shin_near"], "shin_near": joints["foot_near"], "foot_near": (45, 121),
    "thigh_far": joints["shin_far"], "shin_far": joints["foot_far"], "foot_far": (71, 121),
}


def point(pixel, z=0):
    x, y = pixel
    return Vector((x - CENTER, GROUND - y, z))


bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.name = "Pixel Robot · Анимации"
scene.render.engine = "BLENDER_EEVEE_NEXT"
scene.eevee.taa_render_samples = 12
scene.render.resolution_x = CANVAS
scene.render.resolution_y = CANVAS
scene.render.resolution_percentage = 100
scene.render.fps = FPS
scene.render.film_transparent = True
scene.render.image_settings.file_format = "PNG"
scene.render.image_settings.color_mode = "RGBA"
scene.view_settings.view_transform = "Standard"
scene.view_settings.look = "None"
scene.render.image_settings.color_depth = "8"
scene.world = bpy.data.worlds.new("Studio")
scene.world.color = (.045, .053, .075)

character = bpy.data.collections.new("Робот · 2D риг")
scene.collection.children.link(character)
art_collection = bpy.data.collections.new("Спрайты")
character.children.link(art_collection)
rig_data = bpy.data.armatures.new("Pixel Robot")
rig = bpy.data.objects.new("Robot · Pose Rig", rig_data)
character.objects.link(rig)
rig.show_in_front = True
rig_data.display_type = "STICK"
bpy.context.view_layer.objects.active = rig
rig.select_set(True)
bpy.ops.object.mode_set(mode="EDIT")
for name, parent in parents.items():
    bone = rig_data.edit_bones.new(name)
    bone.head = point(joints[name])
    bone.tail = point(tails[name])
    bone.align_roll(Vector((0, 0, 1)))
    if parent:
        bone.parent = rig_data.edit_bones[parent]
    bone.use_deform = False
bpy.ops.object.mode_set(mode="OBJECT")
pose_bones = rig.pose.bones
for bone in pose_bones:
    bone.rotation_mode = "XYZ"
    bone.lock_rotation = (True, True, False)
    if bone.name not in {"root", "pelvis"}:
        bone.lock_location = (True, True, True)
    if bone.name != "root":
        bone.lock_scale = (True, True, True)

for name, members in {
    "01 Body": ["root", "pelvis", "torso", "head", "neck", "pack", "antenna"],
    "02 Near arm": ["arm_near", "forearm_near", "hand_near"],
    "03 Far arm": ["arm_far", "forearm_far", "hand_far"],
    "04 Near leg": ["thigh_near", "shin_near", "foot_near"],
    "05 Far leg": ["thigh_far", "shin_far", "foot_far"],
}.items():
    group = rig_data.collections.new(name)
    for member in members:
        group.assign(rig_data.bones[member])

pose_bones["root"]["impact_flash"] = 0.0
pose_bones["root"].id_properties_ui("impact_flash").update(min=0, max=1, description="Impact tint")


def material_for(name):
    image = bpy.data.images.load(str(here / "tiles" / f"{name}.png"))
    image.name = name
    image.pack()
    material = bpy.data.materials.new(name)
    material.use_nodes = True
    material.surface_render_method = "DITHERED"
    nodes = material.node_tree.nodes
    nodes.clear()
    output = nodes.new("ShaderNodeOutputMaterial")
    image_node = nodes.new("ShaderNodeTexImage")
    image_node.image = image
    image_node.interpolation = "Closest"
    image_node.extension = "CLIP"
    tint = nodes.new("ShaderNodeMixRGB")
    tint.inputs[2].default_value = (1.0, .48, .28, 1.0)
    driver = tint.inputs[0].driver_add("default_value").driver
    variable = driver.variables.new()
    variable.name = "flash"
    variable.type = "SINGLE_PROP"
    variable.targets[0].id = rig
    variable.targets[0].data_path = 'pose.bones["root"]["impact_flash"]'
    driver.expression = "flash"
    unlit = nodes.new("ShaderNodeEmission")
    transparent = nodes.new("ShaderNodeBsdfTransparent")
    cutout = nodes.new("ShaderNodeMath")
    cutout.operation = "GREATER_THAN"
    cutout.inputs[1].default_value = .499
    mix = nodes.new("ShaderNodeMixShader")
    image_node.location = (-660, 100)
    tint.location = (-440, 120)
    cutout.location = (-420, -160)
    unlit.location = (-215, 130)
    transparent.location = (-215, -10)
    mix.location = (0, 130)
    output.location = (195, 130)
    link = material.node_tree.links.new
    link(image_node.outputs["Color"], tint.inputs[1])
    link(image_node.outputs["Alpha"], cutout.inputs[0])
    link(tint.outputs[0], unlit.inputs[0])
    link(cutout.outputs[0], mix.inputs[0])
    link(transparent.outputs[0], mix.inputs[1])
    link(unlit.outputs[0], mix.inputs[2])
    link(mix.outputs[0], output.inputs["Surface"])
    return material


sprite_objects = {}
for tile in tiles:
    name, x, y, z = [tile[key] for key in ("name", "x", "y", "z")]
    right, bottom = x + tile["width"], y + tile["height"]
    vertices = [point(pixel, z) for pixel in [(x, bottom), (right, bottom), (right, y), (x, y)]]
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(vertices, [], [(0, 1, 2, 3)])
    uv = mesh.uv_layers.new().data
    for index, coord in enumerate([(0, 0), (1, 0), (1, 1), (0, 1)]):
        uv[index].uv = coord
    obj = bpy.data.objects.new(name, mesh)
    art_collection.objects.link(obj)
    obj.data.materials.append(material_for(name))
    obj.parent = rig
    obj.parent_type = "BONE"
    obj.parent_bone = tile["bone"]
    obj.matrix_parent_inverse = Matrix.Identity(4)
    obj.matrix_world = Matrix.Identity(4)
    sprite_objects[name] = obj

camera = bpy.data.objects.new("Camera · Orthographic", bpy.data.cameras.new("Camera · Pixel"))
scene.collection.objects.link(camera)
camera.location = (0, CAMERA_Y, 400)
camera.data.type = "ORTHO"
camera.data.ortho_scale = CANVAS
camera.data.clip_end = 1000
camera.hide_select = True
scene.camera = camera

# Pose channels are screen-facing. Positive angles rotate counterclockwise.
def pose(shift=(0, 0), rise=0, hips=(0, 0), waist=0, chest=0, head=0, antenna=0,
         arms=(0, 0, 0, 0, 0, 0), near=(0, 0, 0), far=(0, 0, 0),
         width=1.0, flash=0.0):
    return (*shift, rise, *hips, waist, chest, head, antenna, *arms, *near, *far, width, flash)


def tween(keys, time, smooth=True):
    for (first, left), (last, right) in zip(keys, keys[1:]):
        if time <= last:
            weight = max(0, (time - first) / (last - first))
            if smooth:
                weight = weight * weight * (3 - 2 * weight)
            return tuple(a + (b - a) * weight for a, b in zip(left, right))
    return keys[-1][1]


def wrap(angle):
    return (angle + pi) % (2 * pi) - pi


def angle(vector):
    return atan2(vector.y, vector.x)


def rotate(vector, rotation):
    return Vector((vector.x * cos(rotation) - vector.y * sin(rotation),
                   vector.x * sin(rotation) + vector.y * cos(rotation)))


def solve_leg(side, hips_offset, waist, foot_delta):
    hip, knee, ankle = [point(joints[f"{part}_{side}"]).to_2d() for part in ("thigh", "shin", "foot")]
    center = point(joints["pelvis"]).to_2d()
    hip_position = center + hips_offset + rotate(hip - center, waist)
    qx, qy, foot_pitch = foot_delta
    # Keep the visible contact point on the ground when a boot rocks.
    contact_offset = Vector((8 if foot_pitch < 0 else -4, -10.5))
    rocking_shift = contact_offset - rotate(contact_offset, radians(foot_pitch))
    target = ankle + Vector((qx, qy)) + rocking_shift
    upper_length = (knee - hip).length
    lower_length = (ankle - knee).length
    delta = target - hip_position
    direction = delta.normalized()
    distance = max(abs(upper_length - lower_length) + .01,
                   min(delta.length, upper_length + lower_length - .01))
    along = (upper_length**2 - lower_length**2 + distance**2) / (2 * distance)
    outside = sqrt(max(0, upper_length**2 - along**2))
    bend = Vector((-direction.y, direction.x))
    solved_knee = hip_position + direction * along + bend * outside
    solved_ankle = hip_position + direction * distance
    upper_turn = wrap(angle(solved_knee - hip_position) - angle(knee - hip))
    lower_turn = wrap(angle(solved_ankle - solved_knee) - angle(ankle - knee))
    return (wrap(upper_turn - waist), wrap(lower_turn - upper_turn),
            wrap(radians(foot_pitch) - lower_turn))


def apply_pose(state, facing):
    x, y, rise, hx, hy, waist, chest, head, antenna, sn, en, hn, sf, ef, hf, nx, ny, na, fx, fy, fa, width, flash = state
    waist_angle = radians(waist)
    pose_bones["root"].location = (x, y + rise, 0)
    pose_bones["root"].scale = (width * facing, 1, 1)
    pose_bones["root"]["impact_flash"] = flash
    pose_bones["pelvis"].location = (hx, hy, 0)
    for name, value in {
        "pelvis": waist, "torso": chest, "head": head, "antenna": antenna,
        "arm_near": sn, "forearm_near": en, "hand_near": hn,
        "arm_far": sf, "forearm_far": ef, "hand_far": hf,
    }.items():
        pose_bones[name].rotation_euler.z = radians(value)
    for side, foot in (("near", (nx, ny, na)), ("far", (fx, fy, fa))):
        for bone, turn in zip(("thigh", "shin", "foot"), solve_leg(side, Vector((hx, hy)), waist_angle, foot)):
            pose_bones[f"{bone}_{side}"].rotation_euler.z = turn


# The eight stride poses share one phase curve and alternate the load-bearing leg.
stride = [
    (0.0, (16, 1, 4)), (.125, (8, 0, 0)), (.25, (-2, 0, 0)), (.375, (-12, 0, -5)),
    (.5, (-16, 3, -25)), (.625, (-12, 12, -36)), (.75, (0, 14, -17)),
    (.875, (12, 6, 5)), (1.0, (16, 1, 4)),
]


def run(frame):
    cycle = (frame - 1) / 16
    phase = cycle % 1.0
    leg_states = []
    for side, offset in (("near", 0.0), ("far", .5)):
        leg_phase = (phase + offset) % 1.0
        x, y, pitch = tween(stride, leg_phase, smooth=False)
        leg_states.append((x + joints[f"thigh_{side}"][0] - joints[f"foot_{side}"][0], y, pitch))
    swing = cos(2 * pi * phase)
    bounce = -3.3 - 2.5 * sin(4 * pi * phase + .45)
    far_swing = -swing
    return pose(hips=(.8 * sin(4*pi*phase), bounce), waist=3.5*swing, chest=-14-2*swing,
                head=8+2.5*swing, antenna=-4*sin(4*pi*phase), near=leg_states[0], far=leg_states[1],
                arms=(40-48*swing, 42-14*swing, -18+8*swing,
                      19-43*far_swing, 41-12*far_swing, -14+6*far_swing))


# At least one foot remains in contact throughout this low, alternating gait.
crouch_step = [
    (0.0, (9, 0, 2)), (.125, (4, 0, 0)), (.25, (-1, 0, 0)),
    (.375, (-7, 0, 0)), (.5, (-11, 0, -8)), (.625, (-8, 4, -17)),
    (.75, (-1, 7, -8)), (.875, (7, 4, 3)), (1.0, (9, 0, 2)),
]


def crouch_walk(frame):
    phase = ((frame - 1) / 24) % 1.0
    swing = cos(2 * pi * phase)
    feet = []
    for side, offset in (("near", 0.0), ("far", .5)):
        x, y, pitch = tween(crouch_step, (phase + offset) % 1.0, smooth=False)
        base = joints[f"thigh_{side}"][0] - joints[f"foot_{side}"][0] - 5
        feet.append((x + base, y, pitch))
    return pose(hips=(-5 + .9 * swing, -16 + 1.3 * cos(4*pi*phase)),
                waist=3 + 2*swing, chest=-17 - 2*swing, head=12 + swing,
                antenna=2*sin(4*pi*phase), near=feet[0], far=feet[1],
                arms=(38-12*swing, 35+5*swing, -13, 26+13*swing, 30-4*swing, -8))


crouch = [
    (1, pose()),
    (4, pose(hips=(1, 2), chest=-4, head=3, arms=(2, 6, 0, 0, 5, 0))),
    (9, pose(hips=(-5, -16), waist=4, chest=-20, head=13, antenna=3,
             arms=(43, 36, -17, 25, 29, -10))),
    (13, pose(hips=(-6, -18), waist=3, chest=-18, head=13, arms=(42, 34, -14, 24, 30, -8))),
    (18, pose(hips=(-6, -17), waist=3, chest=-18, head=13, arms=(42, 34, -14, 24, 30, -8))),
    (22, pose(hips=(-2, -6), chest=-9, head=7, arms=(15, 15, -7, 9, 12, -5))),
    (26, pose()),
]
jump = [
    (1, pose()),
    (5, pose(hips=(-3, -12), chest=-15, head=11, arms=(-10, 20, -5, -17, 18, -4))),
    (7, pose(hips=(-2, -9), chest=-16, head=12, arms=(-14, 20, -2, -10, 21, -5))),
    (9, pose(rise=9, hips=(0, 1), chest=-6, head=10, near=(6, 0, -24), far=(-7, 1, -24),
             arms=(64, 40, -17, 46, 32, -13))),
    (14, pose(rise=28, hips=(1, 3), waist=4, chest=-17, head=11, near=(22, 21, 3), far=(-11, 14, -20),
              arms=(103, 45, -17, 20, 36, -11))),
    (18, pose(rise=36, hips=(1, 2), waist=3, chest=-15, head=11, near=(18, 23, 6), far=(-9, 18, -12),
              arms=(93, 51, -18, 42, 42, -12))),
    (22, pose(rise=29, hips=(0, 2), chest=-7, head=5, near=(13, 12, 1), far=(-6, 8, -6),
              arms=(53, 34, -14, 34, 29, -9))),
    (26, pose(rise=13, hips=(0, 0), chest=-3, head=1, near=(4, 1, 5), far=(-2, 1, -1),
              arms=(28, 23, -7, 18, 23, -6))),
    (29, pose(hips=(-2, -9), waist=2, chest=-13, head=6, arms=(25, 29, -12, 15, 19, -8))),
    (34, pose()),
]
raise_hands = [
    (1, pose()),
    (5, pose(hips=(-1, -2), chest=3, head=-3,
             arms=(15, 24, -10, 10, 22, -8))),
    (10, pose(hips=(-2, -1), waist=1, chest=4, head=4, antenna=-4,
              arms=(116, 38, -15, 102, 38, -10))),
    (14, pose(hips=(-2, 1), waist=1, chest=5, head=6, antenna=-3,
              arms=(139, 20, -15, 134, 19, -10))),
    (19, pose(hips=(-2, 1), waist=1, chest=5, head=5, antenna=-3,
              arms=(136, 22, -12, 130, 21, -7))),
    (24, pose(hips=(-1, -2), chest=3, head=-2,
              arms=(70, 41, -9, 51, 30, -8))),
    (29, pose()),
]
turn = [
    (1, pose()),
    (4, pose(shift=(1, 0), hips=(1, -3), waist=-5, chest=-4, head=6,
             arms=(8, 15, -7, 19, 15, -8), near=(3, 1, 2), far=(-2, 0, 0))),
    (7, pose(hips=(0, -2), waist=6, chest=7, head=-10, width=.72,
             arms=(29, 16, -7, 21, 23, -9), near=(5, 0, 0), far=(-6, 2, -5))),
    (8, pose(hips=(0, -2), waist=3, chest=4, head=-4, width=.72,
             arms=(23, 18, -7, 16, 22, -9), near=(5, 0, 0), far=(-6, 2, -5))),
    (11, pose(shift=(-2, 0), hips=(0, -4), waist=4, chest=-4, head=7, width=.96,
              arms=(14, 20, -5, 0, 11, -4), near=(1, 2, 0), far=(-1, 0, 0))),
    (16, pose()),
]
hit = [
    (1, pose()),
    (2, pose(shift=(-3, 0), hips=(-1, -1), waist=3, chest=12, head=11,
             arms=(-14, 19, 9, 52, 27, -18), near=(0, 1, 0), flash=.66)),
    (4, pose(shift=(-8, 0), hips=(-2, -4), waist=6, chest=19, head=13, antenna=14,
             arms=(-27, 23, 12, 68, 30, -8), near=(-6, 3, 8), far=(3, 0, 0), flash=.26)),
    (8, pose(shift=(-9, 0), hips=(-3, -7), waist=3, chest=11, head=5, antenna=-7,
             arms=(12, 26, 1, 42, 33, -15), near=(-3, 0, 0), far=(3, 0, 0))),
    (12, pose(shift=(-4, 0), hips=(-1, -3), waist=0, chest=-6, head=0, antenna=4,
              arms=(25, 14, -2, 13, 19, -9), near=(-2, 0, 0), far=(1, 0, 0))),
    (18, pose()),
]

specifications = [
    ("run", "Бег", 17, True, run, 8),
    ("crouch", "Присед", 26, False, lambda frame: tween(crouch, frame), 13),
    ("jump", "Прыжок", 34, False, lambda frame: tween(jump, frame), 18),
    ("raise_hands", "Поднятие рук", 29, False, lambda frame: tween(raise_hands, frame), 14),
    ("turn", "Разворот", 16, False, lambda frame: tween(turn, frame), 10),
    ("hit", "Реакция на попадание", 18, False, lambda frame: tween(hit, frame), 4),
    ("crouch_walk", "Ходьба в присяде", 25, True, crouch_walk, 10),
]

animation = rig.animation_data_create()
metadata = []
rotation_keys = [bone for bone in pose_bones if bone.name not in {"root", "neck", "pack"}]
next_frame = 1
for index, (key, label, length, loop, sample_pose, poster_frame) in enumerate(specifications, start=1):
    action = bpy.data.actions.new(f"{index:02d} · {label}")
    action.use_fake_user = True
    action["loop"] = loop
    action["fps"] = FPS
    animation.action = action
    for frame in range(1, length + 1):
        facing = -1 if key == "turn" and frame >= 8 else 1
        apply_pose(sample_pose(frame), facing)
        for bone in rotation_keys:
            bone.keyframe_insert(data_path="rotation_euler", index=2, frame=frame, group=bone.name)
        for axis in (0, 1):
            pose_bones["root"].keyframe_insert(data_path="location", index=axis, frame=frame, group="root")
            pose_bones["pelvis"].keyframe_insert(data_path="location", index=axis, frame=frame, group="pelvis")
        pose_bones["root"].keyframe_insert(data_path="scale", index=0, frame=frame, group="root")
        pose_bones["root"].keyframe_insert(data_path='["impact_flash"]', frame=frame, group="root")
    for curve in action.fcurves:
        for keyframe in curve.keyframe_points:
            keyframe.interpolation = "LINEAR"
            if key == "turn" and curve.data_path == 'pose.bones["root"].scale' and int(keyframe.co.x) == 7:
                keyframe.interpolation = "CONSTANT"
    animation.action = None
    beginning = next_frame
    ending = beginning + length - 1
    track = animation.nla_tracks.new()
    track.name = action.name
    strip = track.strips.new(action.name, beginning, action)
    strip.extrapolation = "NOTHING"
    strip.blend_type = "REPLACE"
    scene.timeline_markers.new(label, frame=beginning)
    metadata.append({"key": key, "label": label, "length": length, "loop": loop,
                     "beginning": beginning, "ending": ending, "poster": poster_frame})
    next_frame = ending + 7

scene.frame_start = 1
scene.frame_end = metadata[-1]["ending"]
scene.frame_set(1)
scene.view_layers[0].name = "Робот"
guide = bpy.data.texts.new("КАК ОТКРЫТЬ АНИМАЦИИ")
guide.write(
    "ПИКСЕЛЬНЫЙ РОБОТ\n\n"
    "Space запускает предпросмотр всей последовательности. Маркеры на шкале времени обозначают начало клипов.\n"
    "Каждый клип имеет отдельный Action и отдельную дорожку в NLA Editor.\n"
    "Для правки позы выберите риг, включите Overlays и откройте Pose Mode.\n"
    "Для отдельного клипа выберите его Action или войдите в Tweak Mode на его NLA-дорожке.\n\n"
    "24 кадра/с. Бег и ходьба в присяде сделаны на месте. Дубликат первого кадра замыкает каждый цикл.\n"
    "Высоту прыжка задаёт перемещение кости root по Y, реакцию на попадание поддерживает impact_flash.\n"
    "Разворот меняет направление 2D-спрайта.\n"
    "Текстуры встроены. Камера ортографическая, фон рендера прозрачный.\n"
)
layout = bpy.data.screens.get("Layout")
if layout:
    for area in layout.areas:
        if area.type == "VIEW_3D":
            space = area.spaces.active
            space.region_3d.view_perspective = "CAMERA"
            space.region_3d.view_camera_zoom = 14
            space.overlay.show_overlays = False
            space.shading.type = "MATERIAL"

bpy.ops.wm.save_as_mainfile(filepath=str(here / "robot-animations.blend"), compress=True)

# Render a deterministic 1-pixel-per-world-unit preview using the evaluated Blender matrices.
# These poses come from the same NLA sequence saved in the editable project.
timeline = []
for clip in metadata:
    sampled = []
    for local_frame in range(1, clip["length"] + 1):
        scene.frame_set(clip["beginning"] + local_frame - 1)
        depth_graph = bpy.context.evaluated_depsgraph_get()
        world = {}
        for tile in tiles:
            obj = sprite_objects[tile["name"]]
            matrix = obj.evaluated_get(depth_graph).matrix_world
            world[tile["name"]] = [matrix[row][column] for row in range(2) for column in (0, 1, 3)]
        flash = rig.evaluated_get(depth_graph).pose.bones["root"]["impact_flash"]
        sampled.append({"world": world, "flash": flash})
    timeline.append({**clip, "frames": sampled})

rest_frame = metadata[0]["ending"] + 3
scene.frame_set(rest_frame)
depth_graph = bpy.context.evaluated_depsgraph_get()
rest = {}
for tile in tiles:
    matrix = sprite_objects[tile["name"]].evaluated_get(depth_graph).matrix_world
    rest[tile["name"]] = [matrix[row][column] for row in range(2) for column in (0, 1, 3)]
(here / "motion.json").write_text(json.dumps({"fps": FPS, "canvas": CANVAS, "center": CENTER,
                                             "ground": GROUND, "camera_y": CAMERA_Y,
                                             "clips": timeline, "rest": rest}))

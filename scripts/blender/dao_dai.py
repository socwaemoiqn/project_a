"""Chín tầng đạo đài của màn tu luyện Trúc Cơ (component FoundationDais).

Mỗi tầng render riêng trên cùng một khung và cùng camera, nên game chỉ cần chồng chín ảnh trong suốt lên nhau.
Chạy: blender -b --factory-startup -P scripts/blender/dao_dai.py -- <thư mục xuất>
"""
import math
import random
import sys

import bpy

OUT = sys.argv[sys.argv.index('--') + 1]
SIDES = 16
TILT = math.radians(23)
FRAME = (1080, 960)
WIDTH = 9.2
HEIGHT = 0.4
STEP = 0.5

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene


def material(name, color, metal=0.0, rough=0.4, glow=0.0, mottle=None):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nodes = mat.node_tree.nodes
    shader = nodes['Principled BSDF']
    shader.inputs['Base Color'].default_value = (*color, 1)
    shader.inputs['Metallic'].default_value = metal
    shader.inputs['Roughness'].default_value = rough
    shader.inputs['Emission Color'].default_value = (*color, 1)
    shader.inputs['Emission Strength'].default_value = glow
    if mottle:
        noise = nodes.new('ShaderNodeTexNoise')
        noise.inputs['Scale'].default_value = 1.3
        noise.inputs['Detail'].default_value = 9
        noise.inputs['Distortion'].default_value = 1.6
        ramp = nodes.new('ShaderNodeValToRGB')
        ramp.color_ramp.elements[0].position = 0.38
        ramp.color_ramp.elements[0].color = (*color, 1)
        ramp.color_ramp.elements[1].position = 0.68
        ramp.color_ramp.elements[1].color = (*mottle, 1)
        coords = nodes.new('ShaderNodeTexCoord')
        links = mat.node_tree.links
        links.new(coords.outputs['Object'], noise.inputs['Vector'])
        links.new(noise.outputs['Fac'], ramp.inputs['Fac'])
        links.new(ramp.outputs['Color'], shader.inputs['Base Color'])
        links.new(ramp.outputs['Color'], shader.inputs['Emission Color'])
    return mat


JADE = material('jade', (0.003, 0.032, 0.036), rough=0.16, glow=0.3, mottle=(0.012, 0.15, 0.12))
STONE = material('stone', (0.004, 0.022, 0.028), rough=0.35, mottle=(0.012, 0.075, 0.07))
GOLD = material('gold', (0.95, 0.56, 0.11), metal=0.85, rough=0.26, glow=0.55)
RUNE = material('rune', (1.0, 0.72, 0.28), glow=2.2)


def prism(radius, depth, z, mat, bevel=0.03):
    bpy.ops.mesh.primitive_cylinder_add(vertices=SIDES, radius=radius, depth=depth, location=(0, 0, z), rotation=(0, 0, math.pi / SIDES))
    ob = bpy.context.object
    ob.data.materials.append(mat)
    mod = ob.modifiers.new('bevel', 'BEVEL')
    mod.width = bevel
    mod.segments = 2
    return ob


def ring(radius, thick, z, mat, sides=SIDES):
    bpy.ops.mesh.primitive_torus_add(major_radius=radius, minor_radius=thick, major_segments=sides, minor_segments=10, location=(0, 0, z), rotation=(0, 0, math.pi / SIDES))
    ob = bpy.context.object
    ob.data.materials.append(mat)
    return ob


def box(size, location, angle, mat):
    bpy.ops.mesh.primitive_cube_add(size=1, location=location, rotation=(0, 0, angle))
    ob = bpy.context.object
    ob.scale = size
    ob.data.materials.append(mat)
    return ob


def tier(index):
    random.seed(index * 7 + 3)
    radius = 4.25 - index * 0.31
    z = index * STEP
    parts = [
        prism(radius * 0.965, HEIGHT, z, JADE if index % 3 == 2 else STONE, 0.05),
        prism(radius, 0.09, z + HEIGHT / 2, JADE),
        prism(radius * 0.985, 0.07, z - HEIGHT / 2, STONE),
        ring(radius, 0.032, z + HEIGHT / 2 + 0.045, GOLD),
        ring(radius * 0.985, 0.022, z - HEIGHT / 2, GOLD),
        ring(radius * 0.84, 0.022, z + HEIGHT / 2 + 0.05, RUNE, 96),
        ring(radius * 0.6, 0.018, z + HEIGHT / 2 + 0.05, GOLD, 96),
    ]
    # Trụ vàng ở các góc và chữ triện phát sáng ở giữa mỗi mặt.
    face = radius * 0.965 * math.cos(math.pi / SIDES)
    for side in range(SIDES):
        middle = side * math.tau / SIDES
        corner = middle + math.pi / SIDES
        corner_at = radius * 0.968
        parts.append(box((0.07, 0.07, HEIGHT), (math.cos(corner) * corner_at, math.sin(corner) * corner_at, z), corner, GOLD))
        for row in range(3):
            length = random.uniform(0.07, 0.2)
            shift = random.uniform(-0.04, 0.04)
            at = face + 0.012
            x = math.cos(middle) * at - math.sin(middle) * shift
            y = math.sin(middle) * at + math.cos(middle) * shift
            parts.append(box((0.02, length, 0.026), (x, y, z + 0.09 - row * 0.085), middle, RUNE))
        parts.append(box((0.02, 0.022, 0.19), (math.cos(middle) * (face + 0.012), math.sin(middle) * (face + 0.012), z), middle, RUNE))
        # Vạch trận văn toả trên mặt đài.
        parts.append(box((radius * 0.2, 0.018, 0.012), (math.cos(middle) * radius * 0.72, math.sin(middle) * radius * 0.72, z + HEIGHT / 2 + 0.048), middle, GOLD))
    return parts


def light(name, energy, color, rotation):
    data = bpy.data.lights.new(name, 'SUN')
    data.energy = energy
    data.color = color
    ob = bpy.data.objects.new(name, data)
    ob.rotation_euler = rotation
    scene.collection.objects.link(ob)


light('key', 3.2, (1.0, 0.86, 0.62), (math.radians(48), 0, math.radians(-38)))
light('fill', 1.1, (0.45, 0.8, 0.85), (math.radians(62), 0, math.radians(55)))
light('rim', 3.0, (0.35, 0.95, 0.9), (math.radians(-55), 0, math.radians(20)))

world = bpy.data.worlds.new('w')
scene.world = world
world.use_nodes = True
back = world.node_tree.nodes['Background']
back.inputs['Color'].default_value = (0.05, 0.14, 0.16, 1)
back.inputs['Strength'].default_value = 1.0

cam = bpy.data.cameras.new('cam')
cam.type = 'ORTHO'
cam.ortho_scale = WIDTH
camera = bpy.data.objects.new('cam', cam)
scene.collection.objects.link(camera)
scene.camera = camera
# Nhìn chếch xuống, ngắm vào giữa chồng đài.
centre = 4 * STEP
camera.rotation_euler = (math.pi / 2 - TILT, 0, 0)
camera.location = (0, -20 * math.cos(TILT), centre + 20 * math.sin(TILT))

scene.render.engine = 'BLENDER_EEVEE'
scene.render.resolution_x, scene.render.resolution_y = FRAME
scene.render.film_transparent = True
scene.render.image_settings.file_format = 'WEBP'
scene.render.image_settings.color_mode = 'RGBA'
scene.render.image_settings.quality = 88
scene.view_settings.view_transform = 'Standard'

for index in range(9):
    parts = tier(index)
    scene.render.filepath = f'{OUT}/tier_{index + 1}.webp'
    bpy.ops.render.render(write_still=True)
    for part in parts:
        bpy.data.objects.remove(part, do_unlink=True)

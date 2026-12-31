"""
Đầu lâu hồn khổng lồ hiện sau lưng boss hồn đạo (và những đầu hồn nhỏ bay quanh người): một sprite sheet nền trong suốt, hàm há dần.
Liên quan: src/engine/systems/BossShroud.ts (đọc đúng lưới 4 x 2 khung này).
Chạy: blender -b --factory-startup -P scripts/blender/soul_skull.py -- <thư mục>
Chép soul_skull.png vào public/assets/effects/shroud/.
"""
import bpy, math, os, sys
import numpy as np
from mathutils import Vector

OUT = os.path.abspath(sys.argv[sys.argv.index('--') + 1])
SIZE, COLUMNS, ROWS = 384, 4, 2
FRAMES = COLUMNS * ROWS

def lin(h):
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return tuple(v / 12.92 if v <= .04045 else ((v + .055) / 1.055) ** 2.4 for v in c) + (1,)

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene

def material(name, stops):
    """Phát sáng tô bậc: hướng sáng giả từ dưới lên, cộng viền sáng ở mép."""
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    N, L = nt.nodes, nt.links
    out, emit = N.new('ShaderNodeOutputMaterial'), N.new('ShaderNodeEmission')
    geo = N.new('ShaderNodeNewGeometry')
    dot = N.new('ShaderNodeVectorMath'); dot.operation = 'DOT_PRODUCT'
    L.new(geo.outputs['Normal'], dot.inputs[0])
    dot.inputs[1].default_value = Vector((-.25, -.7, -.66)).normalized()
    lw = N.new('ShaderNodeLayerWeight'); lw.inputs['Blend'].default_value = .4
    rim = N.new('ShaderNodeMath'); rim.operation = 'MULTIPLY_ADD'
    L.new(lw.outputs['Facing'], rim.inputs[0]); rim.inputs[1].default_value = .55
    L.new(dot.outputs['Value'], rim.inputs[2])
    noise = N.new('ShaderNodeTexNoise'); noise.inputs['Scale'].default_value = 3.2; noise.inputs['Detail'].default_value = 4
    L.new(geo.outputs['Position'], noise.inputs['Vector'])
    grain = N.new('ShaderNodeMath'); grain.operation = 'MULTIPLY_ADD'
    L.new(noise.outputs['Fac'], grain.inputs[0]); grain.inputs[1].default_value = .8; grain.inputs[2].default_value = -.4
    total = N.new('ShaderNodeMath'); total.operation = 'ADD'
    L.new(rim.outputs[0], total.inputs[0]); L.new(grain.outputs[0], total.inputs[1])
    ramp = N.new('ShaderNodeValToRGB')
    el = ramp.color_ramp.elements
    while len(el) < len(stops): el.new(.5)
    for e, (p, c) in zip(el, stops):
        e.position, e.color = p, lin(c)
    L.new(total.outputs[0], ramp.inputs['Fac'])
    L.new(ramp.outputs['Color'], emit.inputs['Color'])
    L.new(emit.outputs[0], out.inputs['Surface'])
    return m

BONE = material('bone', [(0, '#160826'), (.3, '#33155c'), (.55, '#6b37b8'), (.8, '#b394ee'), (1.0, '#efe6ff')])
HOLE = material('hole', [(0, '#05010a'), (1, '#1c0833')])
FIRE = material('fire', [(0, '#c04bff'), (.5, '#f0b8ff'), (1, '#ffffff')])
HORN = material('horn', [(0, '#0d0416'), (.5, '#2a0f45'), (.85, '#7a46b8'), (1, '#d7c0ff')])

def apply(obj, mod):
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.modifier_apply(modifier=mod.name)

def ball(loc, scale, mat=BONE, detail=4):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=detail, location=loc)
    o = bpy.context.object
    o.scale = scale
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    o.data.materials.append(mat)
    return o

def cone(loc, r1, r2, depth, rot, mat=BONE, verts=8):
    bpy.ops.mesh.primitive_cone_add(vertices=verts, radius1=r1, radius2=r2, depth=depth, location=loc, rotation=rot)
    o = bpy.context.object
    o.data.materials.append(mat)
    return o

def fuse(parts, voxel=.045):
    """Gộp các khối thành một lớp vỏ liền."""
    bpy.ops.object.select_all(action='DESELECT')
    for p in parts: p.select_set(True)
    bpy.context.view_layer.objects.active = parts[0]
    bpy.ops.object.join()
    o = parts[0]
    mod = o.modifiers.new('remesh', 'REMESH'); mod.mode = 'VOXEL'; mod.voxel_size = voxel
    apply(o, mod)
    return o

def carve(target, cutter):
    mod = target.modifiers.new('cut', 'BOOLEAN'); mod.operation = 'DIFFERENCE'; mod.object = cutter; mod.solver = 'EXACT'
    apply(target, mod)
    bpy.data.objects.remove(cutter)

# Hộp sọ, gò mày, gò má và hàm trên. Mặt quay về -Y.
skull = fuse([
    ball((0, .12, .42), (1.02, 1.0, .93)),
    ball((-.46, -.66, .34), (.46, .3, .2)), ball((.46, -.66, .34), (.46, .3, .2)),
    ball((-.68, -.48, -.14), (.34, .32, .24)), ball((.68, -.48, -.14), (.34, .32, .24)),
    ball((0, -.56, -.3), (.56, .42, .36)),
])
for side in (-1, 1):
    eye = ball((side * .42, -.98, .06), (.32, .5, .25), HOLE)
    eye.rotation_euler = (0, side * -.28, 0)
    carve(skull, eye)
# Lót đen đáy hốc mắt, để hai mắt tối đều nhau.
for side in (-1, 1):
    ball((side * .42, -.8, .06), (.3, .12, .23), HOLE, 3).rotation_euler = (0, side * -.28, 0)
nose = cone((0, -1.0, -.27), .2, 0, .34, (0, 0, 0), HOLE, 3)
nose.scale = (1, 2.2, 1)
carve(skull, nose)

# Đốm hồn hoả trong hốc mắt.
eyes = [ball((side * .4, -.95, .04), (.12, .08, .1), FIRE, 3) for side in (-1, 1)]

# Sừng cong ngược ra sau và gai trán.
for side in (-1, 1):
    x, y, z, angle = side * .78, .1, .95, side * .55
    for i, radius in enumerate((.24, .18, .13, .08)):
        tip = 0 if i == 3 else radius * .7
        cone((x, y, z), radius, tip, .42, (-.25 * i, angle, 0), HORN, 10)
        x += math.sin(angle) * .34
        z += math.cos(angle) * .34
        y += .08 * i
        angle -= side * .3
for x, h in ((0, .42), (-.34, .28), (.34, .28)):
    cone((x, -.45, 1.2 - abs(x) * .3), .09, 0, h, (.5, x * .7, 0), HORN, 6)

def teeth(z, down, y=-.93, parent=None):
    out = []
    for i in range(10):
        x = (i - 4.5) * .098
        fang = i in (2, 7)
        length = .34 if fang else .17
        t = cone((x, y + (x * x) * .55, z + (-length if down else length) / 2), .052, 0, length, (math.pi if down else 0, 0, 0), BONE, 6)
        if parent: t.parent = parent
        out.append(t)
    return out

teeth(-.56, True)

# Hàm dưới quay quanh khớp ở hai bên tai.
hinge = bpy.data.objects.new('hinge', None)
scene.collection.objects.link(hinge)
hinge.location = (0, -.05, -.34)
jaw = fuse([
    ball((0, -.7, -.82), (.52, .3, .17)), ball((0, -.86, -.9), (.2, .16, .17)),
    ball((-.5, -.42, -.7), (.17, .36, .15)), ball((.5, -.42, -.7), (.17, .36, .15)),
    ball((-.62, -.14, -.5), (.13, .16, .32)), ball((.62, -.14, -.5), (.13, .16, .32)),
], .035)
bpy.context.view_layer.update()
for o in [jaw] + teeth(-.74, False, -.9):
    o.parent = hinge
    o.matrix_parent_inverse = hinge.matrix_world.inverted()

cam = bpy.data.cameras.new('cam')
cam.type, cam.ortho_scale = 'ORTHO', 4.3
camera = bpy.data.objects.new('cam', cam)
scene.collection.objects.link(camera)
camera.location = (0, -10, .45)
camera.rotation_euler = (math.pi / 2, 0, 0)
scene.camera = camera
scene.render.engine = 'BLENDER_EEVEE'
scene.render.film_transparent = True
scene.render.resolution_x = scene.render.resolution_y = SIZE
scene.render.image_settings.file_format = 'PNG'
scene.render.image_settings.color_mode = 'RGBA'
scene.view_settings.view_transform = 'Standard'

sheet = np.zeros((SIZE * ROWS, SIZE * COLUMNS, 4), dtype=np.float32)
os.makedirs(OUT, exist_ok=True)
for f in range(FRAMES):
    open_ = .5 - .5 * math.cos(f / FRAMES * math.tau)
    hinge.rotation_euler = (open_ * .55, 0, 0)
    for eye in eyes:
        k = 1 + .35 * math.sin(f / FRAMES * math.tau * 2)
        eye.scale = (k, k, k)
    scene.render.filepath = os.path.join(OUT, 'frame.png')
    bpy.ops.render.render(write_still=True)
    image = bpy.data.images.load(scene.render.filepath)
    pixels = np.array(image.pixels[:], dtype=np.float32).reshape(SIZE, SIZE, 4)
    bpy.data.images.remove(image)
    # Ảnh của Blender đếm hàng từ dưới lên.
    row, col = ROWS - 1 - f // COLUMNS, f % COLUMNS
    sheet[row * SIZE:(row + 1) * SIZE, col * SIZE:(col + 1) * SIZE] = pixels

out = bpy.data.images.new('sheet', SIZE * COLUMNS, SIZE * ROWS, alpha=True)
out.pixels = sheet.ravel()
out.filepath_raw = os.path.join(OUT, 'soul_skull.png')
out.file_format = 'PNG'
out.save()
os.remove(os.path.join(OUT, 'frame.png'))

"""
Hình tuyệt kỹ Vạn Hồn Phiên của boss hồn đạo: lá hồn phiên khổng lồ (banner.png), trụ hồn đánh vỡ được (pillar.png), bàn tay quỷ chộp từ đất (hand.png).
Liên quan: src/engine/systems/SoulBannerArt.ts (vẽ ba ảnh này), đòn `soulBanner` trong enemySpecials.ts.
Chạy: blender -b --factory-startup -P scripts/blender/soul_banner.py -- <thư mục>
Chép ba ảnh vào public/assets/effects/banner/.
"""
import bpy, math, os, random, sys
from mathutils import Vector

OUT = os.path.abspath(sys.argv[sys.argv.index('--') + 1])

def lin(h):
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return tuple(v / 12.92 if v <= .04045 else ((v + .055) / 1.055) ** 2.4 for v in c) + (1,)

def material(name, stops, grain=.4, scale=3.2):
    """Phát sáng tô bậc theo hướng sáng giả từ trên trái, thêm nhiễu và viền sáng."""
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    N, L = nt.nodes, nt.links
    out, emit = N.new('ShaderNodeOutputMaterial'), N.new('ShaderNodeEmission')
    geo = N.new('ShaderNodeNewGeometry')
    dot = N.new('ShaderNodeVectorMath'); dot.operation = 'DOT_PRODUCT'
    L.new(geo.outputs['Normal'], dot.inputs[0])
    dot.inputs[1].default_value = Vector((-.45, -.6, .66)).normalized()
    lw = N.new('ShaderNodeLayerWeight'); lw.inputs['Blend'].default_value = .4
    rim = N.new('ShaderNodeMath'); rim.operation = 'MULTIPLY_ADD'
    L.new(lw.outputs['Facing'], rim.inputs[0]); rim.inputs[1].default_value = .4
    L.new(dot.outputs['Value'], rim.inputs[2])
    noise = N.new('ShaderNodeTexNoise'); noise.inputs['Scale'].default_value = scale; noise.inputs['Detail'].default_value = 5
    L.new(geo.outputs['Position'], noise.inputs['Vector'])
    mul = N.new('ShaderNodeMath'); mul.operation = 'MULTIPLY_ADD'
    L.new(noise.outputs['Fac'], mul.inputs[0]); mul.inputs[1].default_value = grain * 2; mul.inputs[2].default_value = -grain
    total = N.new('ShaderNodeMath'); total.operation = 'ADD'
    L.new(rim.outputs[0], total.inputs[0]); L.new(mul.outputs[0], total.inputs[1])
    ramp = N.new('ShaderNodeValToRGB')
    el = ramp.color_ramp.elements
    while len(el) < len(stops): el.new(.5)
    for e, (p, c) in zip(el, stops):
        e.position, e.color = p, lin(c)
    L.new(total.outputs[0], ramp.inputs['Fac'])
    L.new(ramp.outputs['Color'], emit.inputs['Color'])
    L.new(emit.outputs[0], out.inputs['Surface'])
    return m

def reset():
    global CLOTH, BONE, SOUL, WOOD, HOLE, STONE, GHOST
    bpy.ops.wm.read_factory_settings(use_empty=True)
    random.seed(11)
    CLOTH = material('cloth', [(0, '#0b0214'), (.3, '#1c0735'), (.6, '#3a1268'), (.85, '#5d23a0'), (1, '#8a46e0')], .55, 1.4)
    BONE = material('bone', [(0, '#1b0c2c'), (.35, '#4c3a63'), (.65, '#a99abb'), (1, '#f4ecff')])
    SOUL = material('soul', [(0, '#7a2fd0'), (.45, '#c47bff'), (1, '#ffffff')], .2)
    WOOD = material('wood', [(0, '#080309'), (.4, '#1d0f1d'), (.75, '#43283c'), (1, '#8a6a80')], .5, 7)
    HOLE = material('hole', [(0, '#05010a'), (1, '#180628')], .1)
    STONE = material('stone', [(0, '#09050f'), (.35, '#1e1530'), (.65, '#40305e'), (1, '#8d78b8')], .6, 2.4)
    GHOST = material('ghost', [(0, '#1d0640'), (.35, '#4a179a'), (.6, '#8a46e0'), (.85, '#c9a2ff'), (1, '#f6ecff')], .45, 2.2)

def mesh(name, verts, faces, mat):
    data = bpy.data.meshes.new(name)
    data.from_pydata(verts, [], faces)
    data.update()
    o = bpy.data.objects.new(name, data)
    bpy.context.scene.collection.objects.link(o)
    o.data.materials.append(mat)
    return o

def ball(loc, scale, mat, detail=3):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=detail, location=loc)
    o = bpy.context.object
    o.scale = scale
    o.data.materials.append(mat)
    return o

def limb(a, b, r1, r2, mat, verts=10):
    """Đoạn côn nối hai điểm."""
    a, b = Vector(a), Vector(b)
    d = b - a
    bpy.ops.mesh.primitive_cone_add(vertices=verts, radius1=r1, radius2=r2, depth=d.length, location=(a + b) / 2)
    o = bpy.context.object
    o.rotation_euler = d.to_track_quat('Z', 'Y').to_euler()
    o.data.materials.append(mat)
    return o

def chain(path, r=.11):
    for i in range(len(path) - 1):
        a, b = Vector(path[i]), Vector(path[i + 1])
        steps = max(1, int((b - a).length / (r * 1.7)))
        for k in range(steps):
            p = a.lerp(b, (k + .5) / steps)
            bpy.ops.mesh.primitive_torus_add(major_radius=r, minor_radius=r * .28, location=p)
            o = bpy.context.object
            o.rotation_euler = (math.pi / 2, (b - a).angle(Vector((0, 0, 1))) + (.0 if k % 2 else .0), 0)
            if k % 2: o.scale = (.45, 1, 1)
            o.data.materials.append(SOUL)

def skull(loc, s):
    x, y, z = loc
    ball((x, y, z), (.42 * s, .34 * s, .4 * s), BONE)
    ball((x, y - .05 * s, z - .34 * s), (.24 * s, .2 * s, .18 * s), BONE, 2)
    for side in (-1, 1):
        ball((x + side * .17 * s, y - .29 * s, z - .02 * s), (.13 * s, .08 * s, .12 * s), HOLE)
        ball((x + side * .17 * s, y - .36 * s, z - .02 * s), (.055 * s, .04 * s, .05 * s), SOUL, 2)
    ball((x, y - .34 * s, z - .17 * s), (.05 * s, .04 * s, .09 * s), HOLE, 2)
    for i in range(-2, 3):
        limb((x + i * .07 * s, y - .25 * s, z - .34 * s), (x + i * .07 * s, y - .26 * s, z - .46 * s), .03 * s, .012 * s, BONE, 6)

def render(name, width, height, ortho, target, pitch=8):
    scene = bpy.context.scene
    cam = bpy.data.cameras.new('cam')
    cam.type, cam.ortho_scale = 'ORTHO', ortho
    camera = bpy.data.objects.new('cam', cam)
    scene.collection.objects.link(camera)
    a = math.radians(pitch)
    camera.location = Vector(target) + Vector((0, -math.cos(a), math.sin(a))) * 30
    camera.rotation_euler = (math.pi / 2 - a, 0, 0)
    scene.camera = camera
    scene.render.engine = 'BLENDER_EEVEE'
    scene.render.film_transparent = True
    scene.render.resolution_x, scene.render.resolution_y = width, height
    scene.render.image_settings.file_format = 'PNG'
    scene.render.image_settings.color_mode = 'RGBA'
    scene.view_settings.view_transform = 'Standard'
    scene.render.filepath = os.path.join(OUT, name)
    bpy.ops.render.render(write_still=True)

os.makedirs(OUT, exist_ok=True)

# ---- Lá hồn phiên: cán gỗ đen đội đầu lâu sừng, lá cờ rách lượn sóng có mặt quỷ và hồn than khóc.
reset()
limb((0, .25, 0), (0, .25, 9.2), .17, .12, WOOD)
limb((-2.5, .15, 8.1), (2.5, .15, 8.1), .11, .11, WOOD)
for side in (-1, 1):
    ball((side * 2.55, .15, 8.1), (.2, .2, .2), SOUL)
    chain([(side * 2.45, .05, 8.05), (side * 3.0, -.1, 6.4), (side * 2.75, -.1, 4.9)])
    skull((side * 2.75, -.15, 4.55), .9)
    for a, b, r in (((0, 9.3), (1.05, 9.75), .2), ((1.05, 9.75), (1.45, 10.55), .13), ((1.45, 10.55), (1.25, 11.0), .055)):
        limb((side * a[0], .1, a[1]), (side * b[0], .1, b[1]), r, r * .55, BONE)
skull((0, -.05, 9.3), 1.9)
# Lá cờ: lưới lượn sóng, mép dưới xé thành dải.
NX, NZ = 48, 40
verts, faces = [], []
tail = [random.uniform(0, 1.4) for _ in range(9)]
for i in range(NX + 1):
    u = i / NX
    x = (u - .5) * 4.4
    band = abs(math.sin(u * 8 * math.pi / 2 * 1.0))
    bottom = 2.6 - tail[int(u * 8)] + abs((u * 8) % 1 - .5) * 2.2
    for k in range(NZ + 1):
        v = k / NZ
        z = 8.05 - v * (8.05 - bottom)
        y = math.sin(u * 9 + v * 4) * .22 * (.3 + v) - .05
        verts.append((x * (1 - .06 * v), y, z))
for i in range(NX):
    for k in range(NZ):
        a = i * (NZ + 1) + k
        faces.append((a, a + NZ + 1, a + NZ + 2, a + 1))
mesh('flag', verts, faces, CLOTH)
# Viền và hoạ tiết trên cờ.
def ring(cx, cz, r, thick, count=40, y=-.45):
    for i in range(count):
        a, b = i / count * math.tau, (i + 1) / count * math.tau
        limb((cx + math.cos(a) * r, y, cz + math.sin(a) * r), (cx + math.cos(b) * r, y, cz + math.sin(b) * r), thick, thick, SOUL, 6)
ring(0, 5.6, 1.5, .045)
ring(0, 5.6, 1.72, .022)
skull((0, -.55, 5.75), 2.1)
for i in range(8):
    a = i / 8 * math.tau + .39
    limb((math.cos(a) * 1.5, -.45, 5.6 + math.sin(a) * 1.5), (math.cos(a) * 1.95, -.45, 5.6 + math.sin(a) * 1.95), .09, .008, SOUL, 6)
for x, z in ((-1.55, 7.4), (1.55, 7.4), (-1.35, 3.6), (1.35, 3.6), (0, 3.0)):
    ball((x, -.42, z), (.2, .08, .24), SOUL)
    for side in (-1, 1): ball((x + side * .07, -.52, z + .04), (.045, .03, .06), HOLE, 2)
    limb((x, -.4, z - .15), (x + random.uniform(-.3, .3), -.4, z - .75), .13, .008, SOUL, 8)
# Bệ đá và xương dưới chân cán.
for i in range(14):
    a = i / 14 * math.tau
    ball((math.cos(a) * .85, math.sin(a) * .5 + .2, .2), (.34, .3, .26 + random.random() * .2), STONE, 1)
for x in (-1.0, .1, 1.05):
    skull((x, -.5, .42), .75)
render('banner.png', 512, 960, 11.6, (0, 0, 5.4))

# ---- Trụ hồn: cột đá xoắn, đỉnh đội khối hồn.
reset()
for i in range(14):
    t = i / 14
    o = ball((math.sin(t * 7) * .09, math.cos(t * 7) * .09, .25 + t * 2.7), (.62 - t * .26, .62 - t * .26, .3), STONE, 1)
    o.rotation_euler = (0, 0, t * 4)
for i in range(30):
    t = i / 30
    a = t * 11
    ball((math.cos(a) * (.66 - t * .26), math.sin(a) * (.66 - t * .26), .35 + t * 2.6), (.08, .08, .13), SOUL, 2)
for i in range(5):
    a = i / 5 * math.tau
    limb((math.cos(a) * .35, math.sin(a) * .35, 2.95), (math.cos(a) * .72, math.sin(a) * .72, 3.85), .13, .01, BONE, 6)
ball((0, 0, 3.6), (.44, .44, .44), SOUL)
skull((0, -.45, 1.55), .95)
for i in range(9):
    a = i / 9 * math.tau
    ball((math.cos(a) * .85, math.sin(a) * .7, .12), (.3, .28, .2), STONE, 1)
render('pillar.png', 256, 448, 4.6, (0, 0, 2.1))

# ---- Bàn tay quỷ: cẳng tay mọc từ đất, lòng bàn tay, năm ngón cong có vuốt.
reset()
limb((0, 0, 0), (0, 0, 1.7), .55, .34, GHOST, 14)
ball((0, 0, 2.05), (.68, .34, .6), GHOST)
for i, (angle, length) in enumerate(((-66, .8), (-28, 1.15), (0, 1.3), (27, 1.15), (78, .85))):
    a = math.radians(angle)
    base = Vector((math.sin(a) * .55, 0, 2.15 + math.cos(a) * .35 - (.35 if i == 4 else 0)))
    mid = base + Vector((math.sin(a) * length * .75, -.15, math.cos(a) * length * .75))
    tip = mid + Vector((math.sin(a * .35) * length * .55, -.5, math.cos(a * .35) * length * .5))
    claw = tip + Vector((-math.sin(a) * .2, -.3, .05))
    limb(base, mid, .2, .14, GHOST)
    ball(mid, (.16, .16, .16), GHOST, 2)
    limb(mid, tip, .14, .09, GHOST)
    limb(tip, claw, .09, .004, BONE, 8)
for i in range(16):
    a = i / 16 * math.tau
    limb((math.cos(a) * .55, math.sin(a) * .4, .1), (math.cos(a) * (.85 + random.random() * .5), math.sin(a) * .6, .35 + random.random() * .8), .17, .006, GHOST, 8)
ball((0, -.34, 2.05), (.2, .05, .26), SOUL)
ball((0, -.4, 2.07), (.06, .03, .17), HOLE, 2)
render('hand.png', 320, 448, 4.8, (0, 0, 1.95))

"""
Cú nổ của Cửu U Trấn Hồn: xuất hai sprite sheet pixel art nền trong suốt.
soul-blast.png  là phần dựng đứng (cột hồn, đầu lâu quỷ, hồn bay), nhìn đúng góc camera game (CAMERA_RANGES.pitch).
soul-cracks.png là vết nứt trên sàn, nhìn thẳng từ trên xuống để trải phẳng trong game.
Liên quan: src/data/spriteEffects.ts (soulBlast, soulCracks: cỡ frame, điểm chạm sàn phải khớp) và SoulSealArt.
Chạy: blender -b --factory-startup -P scripts/blender/soul_blast.py -- <thư mục> [khung,khung… để xem thử]
Chép hai ảnh vào public/assets/effects/soul_seal/.
"""
import bpy, math, os, random, sys
import numpy as np
from mathutils import Vector, noise

ARGS = sys.argv[sys.argv.index('--') + 1:]
OUT = os.path.abspath(ARGS[0])
FRAMES, COLUMNS = 32, 8
ONLY = [int(v) for v in ARGS[1].split(',')] if len(ARGS) > 1 else None

PITCH = math.radians(56.3)
UNIT = 7 / 256                       # một pixel ảnh, theo đơn vị world
WIDTH, HEIGHT, PIVOT_Y = 256, 240, 139
RADIUS = 3.0

def lin(h):
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return tuple(v / 12.92 if v <= .04045 else ((v + .055) / 1.055) ** 2.4 for v in c) + (1,)

VOID, BLOOD, WINE = '#0c0412', '#2a0718', '#4e0c2c'
DEEP, VIOLET, LILAC, PALE, EMBER = '#35146b', '#7a35d6', '#b98cff', '#f1e6ff', '#ffb45e'

def clamp(v, a=0.0, b=1.0): return max(a, min(b, v))
def ease(v): return 1 - (1 - clamp(v)) ** 3
def span(f, a, b): return clamp((f - a) / (b - a))

# ---------- vật liệu: phát sáng phẳng, tô bậc, tan theo nhiễu ----------
MATERIALS = []

def material(name, stops, mode='rim', scale=1.6, flow=4.0, cut=0.0):
    """stops: [(vị trí, màu)] tô theo bậc. mode 'rim' tô theo mép, 'noise' theo dòng nhiễu chảy lên, 'flat' một màu."""
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    m.use_backface_culling = False
    nt = m.node_tree
    nt.nodes.clear()
    N, L = nt.nodes, nt.links
    out = N.new('ShaderNodeOutputMaterial')
    emit = N.new('ShaderNodeEmission')
    geo = N.new('ShaderNodeNewGeometry')

    def moving(speed, sc, key):
        shift = N.new('ShaderNodeVectorMath'); shift.operation = 'ADD'
        L.new(geo.outputs['Position'], shift.inputs[0])
        squash = N.new('ShaderNodeVectorMath'); squash.operation = 'MULTIPLY'
        L.new(shift.outputs[0], squash.inputs[0])
        squash.inputs[1].default_value = (1, 1, .45)
        t = N.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value = sc; t.inputs['Detail'].default_value = 2
        L.new(squash.outputs[0], t.inputs['Vector'])
        return shift, t.outputs['Fac'], speed

    ramp = N.new('ShaderNodeValToRGB')
    ramp.color_ramp.interpolation = 'CONSTANT'
    el = ramp.color_ramp.elements
    while len(el) < len(stops): el.new(.5)
    for e, (p, c) in zip(el, stops):
        e.position, e.color = p, lin(c)
    movers = []
    tone = None
    if mode == 'rim':
        lw = N.new('ShaderNodeLayerWeight'); lw.inputs['Blend'].default_value = .5
        a = moving(flow, scale, 'tone'); movers.append(a)
        add = N.new('ShaderNodeMath'); add.operation = 'MULTIPLY_ADD'
        L.new(a[1], add.inputs[0]); add.inputs[1].default_value = 1.6; add.inputs[2].default_value = -.8
        total = N.new('ShaderNodeMath'); total.operation = 'ADD'
        L.new(lw.outputs['Facing'], total.inputs[0]); L.new(add.outputs[0], total.inputs[1])
        tone = total.outputs[0]
    elif mode == 'lit':
        # Tô bậc theo hướng sáng giả từ trên trái, phía camera.
        dot = N.new('ShaderNodeVectorMath'); dot.operation = 'DOT_PRODUCT'
        L.new(geo.outputs['Normal'], dot.inputs[0])
        dot.inputs[1].default_value = Vector((-.45, -.55, .7)).normalized()
        tone = dot.outputs['Value']
    elif mode == 'noise':
        a = moving(flow, scale, 'tone'); movers.append(a)
        tone = a[1]
    if tone is not None:
        L.new(tone, ramp.inputs['Fac'])
    L.new(ramp.outputs['Color'], emit.inputs['Color'])

    hole = moving(flow * .6, 1.9, 'hole'); movers.append(hole)
    keep = N.new('ShaderNodeMath'); keep.operation = 'GREATER_THAN'
    L.new(hole[1], keep.inputs[0]); keep.inputs[1].default_value = cut
    clear = N.new('ShaderNodeBsdfTransparent')
    mix = N.new('ShaderNodeMixShader')
    L.new(keep.outputs[0], mix.inputs['Fac'])
    L.new(clear.outputs[0], mix.inputs[1]); L.new(emit.outputs[0], mix.inputs[2])
    L.new(mix.outputs[0], out.inputs['Surface'])
    MATERIALS.append({'m': m, 'keep': keep, 'movers': movers, 'cut': cut})
    return m

def animate_materials(frame, dissolve):
    for data in MATERIALS:
        for shift, _, speed in data['movers']:
            shift.inputs[1].default_value = (0, 0, -frame / 32 * speed)
        data['keep'].inputs[1].default_value = data['cut'] + dissolve * (.72 - data['cut'])

# ---------- hình ----------
def obj(name, verts, faces, mat, smooth=True):
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces)
    me.materials.append(mat)
    if smooth:
        me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
    o = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(o)
    return o

def tube(name, points, radii, mat, sides=10, wobble=0.0, seed=0.0, time=0.0):
    """Ống theo đường gấp khúc, mỗi điểm một bán kính; wobble làm bề mặt sần như lửa."""
    verts, faces = [], []
    pts = [Vector(p) for p in points]
    for i, (p, r) in enumerate(zip(pts, radii)):
        d = (pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]).normalized()
        u = d.orthogonal().normalized() if i == 0 else (u - d * u.dot(d)).normalized()
        v = d.cross(u)
        for j in range(sides):
            a = j / sides * math.tau
            dirv = u * math.cos(a) + v * math.sin(a)
            k = 1 + wobble * noise.noise(dirv * 2.2 + Vector((seed, 0, p.z * 1.4 - time)))
            verts.append(p + dirv * r * k)
    for i in range(len(pts) - 1):
        for j in range(sides):
            a, b = i * sides + j, i * sides + (j + 1) % sides
            faces.append((a, b, b + sides, a + sides))
    return obj(name, verts, faces, mat)

def ball(name, centre, size, mat, subdiv=3, wobble=0.0, seed=0.0, squash=None):
    import bmesh
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=subdiv, radius=1)
    for v in bm.verts:
        k = 1 + wobble * noise.noise(v.co * 2.0 + Vector((seed, seed * .7, 0)))
        s = squash(v.co) if squash else (1, 1, 1)
        v.co = Vector((v.co.x * size[0] * s[0], v.co.y * size[1] * s[1], v.co.z * size[2] * s[2])) * k
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    me.materials.append(mat)
    o = bpy.data.objects.new(name, me); o.location = centre
    bpy.context.scene.collection.objects.link(o)
    return o

def skull(at, size, open_, materials, seed=0.0):
    """Đầu quỷ: sọ, hốc mắt xếch, hốc mũi, răng nanh, hàm dưới há dần, hai sừng cong. Mặt quay về -Y rồi ngửa về camera."""
    bone, dark, eye, horn = materials
    root = bpy.data.objects.new('skull', None)
    bpy.context.scene.collection.objects.link(root)
    parts = []
    parts.append(ball('cranium', (0, 0, .18), (.86, .8, .8), bone,
                      squash=lambda c: (1 - .28 * clamp(-c.z - .1), 1, 1)))
    for side in (-1, 1):
        parts.append(ball('cheek', (side * .46, -.46, -.22), (.27, .25, .2), bone, 2))
        o = ball('socket', (side * .34, -.72, .1), (.27, .16, .17), dark, 2); o.rotation_euler = (0, -side * .45, 0); parts.append(o)
        o = ball('eye', (side * .31, -.87, .07), (.13, .06, .065), eye, 2); o.rotation_euler = (0, -side * .5, 0); parts.append(o)
        o = tube('brow', [(side * .07, -.82, .2), (side * .38, -.84, .34), (side * .72, -.55, .44)], [.09, .11, .04], bone, 8); parts.append(o)
        parts.append(tube('horn', [(side * .55, -.1, .62), (side * 1.02, -.12, .9), (side * 1.22, -.2, 1.34), (side * 1.02, -.32, 1.72)],
                          [.24, .18, .11, .01], horn, 8))
    parts.append(ball('nose', (0, -.82, -.19), (.09, .08, .14), dark, 1))
    parts.append(ball('maw', (0, -.5, -.6 - .2 * open_), (.46, .24, .12 + .3 * open_), dark, 2))
    for i in range(6):
        x = -.33 + i * .132
        long = .3 if i in (1, 4) else .15
        parts.append(tube('tooth', [(x, -.76 + abs(x) * .3, -.44), (x, -.8 + abs(x) * .3, -.44 - long)], [.07, .004], bone, 6))
    drop = .52 * open_
    parts.append(tube('jaw', [(-.55, -.2, -.45 - drop * .4), (-.38, -.62, -.82 - drop), (0, -.76, -.9 - drop),
                              (.38, -.62, -.82 - drop), (.55, -.2, -.45 - drop * .4)], [.1, .13, .15, .13, .1], bone, 8))
    for i in range(5):
        x = -.26 + i * .13
        long = .24 if i in (0, 4) else .12
        parts.append(tube('fang', [(x, -.73 + abs(x) * .3, -.82 - drop), (x, -.76 + abs(x) * .3, -.82 - drop + long)], [.06, .004], bone, 6))
    for p in parts:
        p.parent = root
    root.location = at
    root.scale = (size, size, size)
    root.rotation_euler = (-PITCH * .72, 0, seed)
    return root

def build_burst(f, mats):
    rnd = random.Random(7)
    rise = ease(f / 6)
    thin = span(f, 14, 30)
    # Vầng nổ ở gốc trong mấy khung đầu.
    if f < 4:
        for t in range(12):
            a = t / 12 * math.tau + .2
            far = (3.0 + .4 * (t % 3)) * ease((f + 1) / 3)
            tube('ray', [(math.cos(a) * .5, math.sin(a) * .5, .4), (math.cos(a) * far, math.sin(a) * far, .5 + .5 * (t % 2))],
                 [.3 * (1 - f / 5), .005], mats['flash'] if f < 2 else mats['soulHead'], 6)
    if f < 8:
        k = ease((f + 1) / 6)
        ball('flash', (0, 0, .35), (1.8 * k, 1.8 * k, .95 * k), mats['flash'] if f < 2 else mats['shell'], 4, .34, f * .4)
        if f < 5:
            ball('core', (0, 0, .5), (1.0 * (1 - f / 6), 1.0 * (1 - f / 6), .9), mats['flash'], 3, .25, f)
    # Cột hồn: lõi tối, vỏ đỏ rượu và các lưỡi lửa xoắn quanh.
    height = 5.6 * rise
    if f >= 1 and f < 29:
        zs = [height * i / 14 for i in range(15)]
        def path(i, sway): return (math.sin(i * .7 - f * .7) * sway * i / 14, math.cos(i * .5 - f * .6) * sway * i / 14, zs[i])
        fat = 1 - .65 * thin
        tube('column', [path(i, .22) for i in range(15)], [(.95 - .03 * i) * fat * (1 + .5 * math.exp(-i * .9)) * max(.03, 1 - (i / 14) ** 2.5) for i in range(15)],
             mats['column'], 20, .55, 1.0, f * .33)
    # Hai vòng lưỡi lửa: vòng ngoài thấp ôm mép, vòng trong cao quấn quanh cột.
    for count, base, tall, thick, delay in ((17, 2.4, 2.0, .24, 0), (9, 1.3, 4.6, .34, 1)):
        for t in range(count):
            phase = t / count * math.tau + rnd.uniform(-.2, .2)
            lick = .65 + .35 * math.sin(f * .9 + t * 2.4)
            grown = ease((f - delay) / 6) * (1 - .55 * thin)
            top = tall * rnd.uniform(.7, 1.25) * lick * grown
            if top < .15:
                continue
            start = base * (.45 + .55 * ease(f / 5)) + .5 * thin
            pts, radii = [], []
            for i in range(10):
                u = i / 9
                a = phase + u * .9 + math.sin(u * 5 - f * .8 + t) * .16
                r = start * (1 - .28 * math.sin(u * math.pi * .8)) + .25 * u * u
                pts.append((math.cos(a) * r, math.sin(a) * r, top * u + 1.6 * thin * u))
                radii.append(max(.006, thick * 1.25 * min(1, .25 + u * 3) * (1 - u) ** 1.15 * grown))
            tube('tongue', pts, radii, mats['tongue'], 8, .45, t * 3.1 + count, f * .5)
    # Hồn bay toả ra: đầu tròn, hai mắt tối, đuôi kéo về tâm.
    for s in range(11):
        born = 1 + s * .55
        life = span(f, born, born + 17)
        if life <= 0 or life >= 1:
            continue
        a0 = s * 2.39996
        def at(u):
            r = .5 + 2.35 * ease(u) * (.7 + .3 * ((s * 37) % 10) / 10)
            a = a0 + u * 2.1
            z = .5 + (1.0 + (s % 4) * .85) * u ** 1.4 * 1.5 + math.sin(u * 9 + s) * .18
            return Vector((math.cos(a) * r, math.sin(a) * r, z))
        pts = [at(max(0, life - k * .045)) for k in range(7)]
        size = .26 * math.sin(math.pi * (.15 + .8 * life))
        tube('tail', pts, [size * (1 - k / 6.4) for k in range(7)], mats['wisp'], 8, .4, s, f * .4)
        head = ball('soul', pts[0], (size * 1.25, size * 1.15, size * 1.25), mats['soulHead'], 2)
        for side in (-1, 1):
            ball('soulEye', pts[0] + Vector((side * size * .5, -size * .95, size * .72)), (size * .28, size * .2, size * .42), mats['dark'], 1)
    # Đầu quỷ trồi lên trong cột, há miệng gầm rồi tan.
    if 3 <= f < 28:
        k = ease(span(f, 3, 10))
        z = 2.0 + 2.6 * k + .8 * span(f, 10, 29)
        size = (.36 + .44 * k) * (1 + .12 * span(f, 16, 28))
        open_ = ease(span(f, 8, 13)) * (1 - .25 * span(f, 20, 29))
        skull((0, -1.0, z), size, open_, (mats['bone'], mats['dark'], mats['eye'], mats['horn']))
    # Tàn lửa hồn.
    for e in range(46):
        born = rnd.uniform(1, 14)
        life = span(f, born, born + rnd.uniform(8, 17))
        a, r, h = rnd.uniform(0, math.tau), rnd.uniform(.4, 2.6), rnd.uniform(1.2, 5.6)
        if life <= 0 or life >= 1:
            continue
        r *= .35 + .65 * ease(life)
        s = .075 * (1 - life) + .025
        ball('ember', (math.cos(a) * r, math.sin(a) * r, .2 + h * ease(life)), (s, s, s * 1.8),
             mats['flash'] if e % 4 == 0 else mats['ember'], 1)

def build_cracks(f, mats):
    rnd = random.Random(11)
    grow = ease((f + 1) / 5)
    cool = span(f, 12, 24)

    def ribbon(pts, widths, mat, z):
        verts, faces = [], []
        for i, ((x, y), w) in enumerate(zip(pts, widths)):
            ax, ay = pts[min(i + 1, len(pts) - 1)]
            bx, by = pts[max(i - 1, 0)]
            dx, dy = ax - bx, ay - by
            n = math.hypot(dx, dy) or 1
            verts += [(x - dy / n * w, y + dx / n * w, z), (x + dy / n * w, y - dx / n * w, z)]
        for i in range(len(pts) - 1):
            faces.append((2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2))
        obj('crack', verts, faces, mat, False)

    def crack(angle, start, length, width, steps):
        pts = [start]
        x, y = start
        for i in range(steps):
            a = angle + rnd.uniform(-.55, .55)
            x, y = x + math.cos(a) * length / steps, y + math.sin(a) * length / steps
            pts.append((x, y))
        n = max(2, int(round(len(pts) * grow)))
        shown = pts[:n]
        widths = [width * (1 - i / len(pts)) + .012 for i in range(n)]
        ribbon(shown, [w * 1.9 for w in widths], mats['edge'], .0)
        hot = 'hotCore' if cool < .34 else 'midCore' if cool < .7 else 'coldCore'
        ribbon(shown, [w * (.85 - .35 * cool) for w in widths], mats[hot], .02)
        return pts

    for i in range(9):
        a = i / 9 * math.tau + rnd.uniform(-.2, .2)
        pts = crack(a, (math.cos(a) * .25, math.sin(a) * .25), RADIUS * rnd.uniform(.72, .98) - .25, .15, 7)
        for branch in (2, 4):
            crack(a + rnd.choice((-1, 1)) * rnd.uniform(.6, 1.1), pts[branch], rnd.uniform(.55, 1.0), .07, 3)
    # Hố tối ở tâm.
    r = .88 * grow
    verts = [(0, 0, .03)]
    for i in range(28):
        a = i / 28 * math.tau
        k = r * (1 + .3 * noise.noise(Vector((i * .9, 3, 0))))
        verts.append((math.cos(a) * k, math.sin(a) * k, .03))
    obj('pit', verts, [(0, 1 + i, 1 + (i + 1) % 28) for i in range(28)], mats['pit'], False)
    # Vòng sóng lan tới đúng mép vùng nổ.
    if f < 9:
        rr = RADIUS * ease((f + 1) / 8)
        w = .2 * (1 - f / 9) + .03
        pts = [(math.cos(i / 72 * math.tau) * rr, math.sin(i / 72 * math.tau) * rr) for i in range(73)]
        ribbon(pts, [w] * 73, mats['wave'], .05)

def make_materials():
    MATERIALS.clear()
    return {
        'flash': material('flash', [(0, PALE)], 'flat'),
        'shell': material('shell', [(0, DEEP), (.42, VIOLET), (.66, LILAC)], 'rim', 1.2),
        'column': material('column', [(0, VOID), (.2, BLOOD), (.38, WINE), (.55, DEEP), (.74, VIOLET), (.98, LILAC)], 'rim', 1.7, 9, .34),
        'tongue': material('tongue', [(0, WINE), (.24, DEEP), (.5, VIOLET), (.82, LILAC), (1.0, PALE)], 'rim', 1.8, 7, .3),
        'wisp': material('wisp', [(0, DEEP), (.4, VIOLET), (.72, LILAC)], 'rim', 2.2, 3, .28),
        'soulHead': material('soulHead', [(0, PALE), (.45, LILAC), (.8, VIOLET)], 'rim', 1.0, 0),
        'bone': material('bone', [(0, DEEP), (.18, VIOLET), (.58, LILAC), (.88, PALE)], 'lit', .9, 1),
        'horn': material('horn', [(0, BLOOD), (.15, WINE), (.55, DEEP), (.82, VIOLET)], 'lit', 1.0, 1),
        'dark': material('dark', [(0, VOID)], 'flat'),
        'eye': material('eye', [(0, EMBER)], 'flat'),
        'ember': material('ember', [(0, LILAC)], 'flat'),
        'edge': material('edge', [(0, VOID)], 'flat'),
        'hotCore': material('hotCore', [(0, VIOLET), (.5, LILAC), (.66, PALE)], 'noise', 2.0, 3),
        'midCore': material('midCore', [(0, DEEP), (.5, VIOLET)], 'noise', 2.0, 3),
        'coldCore': material('coldCore', [(0, BLOOD), (.55, DEEP)], 'noise', 2.0, 2),
        'pit': material('pit', [(0, VOID), (.55, BLOOD)], 'noise', 1.6, 2),
        'wave': material('wave', [(0, VIOLET), (.5, LILAC)], 'noise', 1.5, 2),
    }

# ---------- cảnh, camera, render ----------
def clear_objects():
    for o in list(bpy.data.objects):
        if o.type != 'CAMERA':
            bpy.data.objects.remove(o)
    for me in list(bpy.data.meshes):
        if not me.users:
            bpy.data.meshes.remove(me)

def setup():
    for o in list(bpy.data.objects):
        bpy.data.objects.remove(o)
    scene = bpy.context.scene
    engines = [e.identifier for e in scene.render.bl_rna.properties['engine'].enum_items]
    scene.render.engine = 'BLENDER_EEVEE_NEXT' if 'BLENDER_EEVEE_NEXT' in engines else 'BLENDER_EEVEE'
    scene.eevee.taa_render_samples = 1
    scene.render.filter_size = 0.01
    scene.render.film_transparent = True
    scene.view_settings.view_transform = 'Standard'
    scene.render.image_settings.file_format = 'PNG'
    scene.render.image_settings.color_mode = 'RGBA'
    scene.render.dither_intensity = 0
    cam = bpy.data.cameras.new('cam'); cam.type = 'ORTHO'
    o = bpy.data.objects.new('cam', cam); scene.collection.objects.link(o); scene.camera = o
    return scene, o

def aim_burst(scene, cam):
    scene.render.resolution_x, scene.render.resolution_y = WIDTH, HEIGHT
    cam.data.ortho_scale = WIDTH * UNIT
    up = Vector((0, math.sin(PITCH), math.cos(PITCH)))
    forward = Vector((0, math.cos(PITCH), -math.sin(PITCH)))
    cam.location = up * ((PIVOT_Y - HEIGHT / 2) * UNIT) - forward * 30
    cam.rotation_euler = (math.radians(90) - PITCH, 0, 0)

def aim_floor(scene, cam):
    scene.render.resolution_x, scene.render.resolution_y = WIDTH, WIDTH
    cam.data.ortho_scale = WIDTH * UNIT
    cam.location = (0, 0, 30)
    cam.rotation_euler = (0, 0, 0)

def read(path):
    img = bpy.data.images.load(path)
    w, h = img.size
    a = np.empty(w * h * 4, np.float32)
    img.pixels.foreach_get(a)
    bpy.data.images.remove(img)
    return a.reshape(h, w, 4)[::-1].copy()

def write(path, a):
    h, w = a.shape[:2]
    img = bpy.data.images.new('sheet', w, h, alpha=True)
    img.pixels.foreach_set(np.ascontiguousarray(a[::-1]).ravel())
    img.filepath_raw = path
    img.file_format = 'PNG'
    img.save()
    bpy.data.images.remove(img)

PALETTE = np.array([[int(c[i:i + 2], 16) / 255 for i in (1, 3, 5)]
                    for c in (VOID, BLOOD, WINE, DEEP, VIOLET, LILAC, PALE, EMBER)], np.float32)

def pixelate(a, outline):
    """Ép về đúng bảng màu, alpha chỉ 0 hoặc 1, và viền tối 1 pixel để nổi trên mọi nền sân."""
    solid = a[..., 3] > .5
    index = ((a[..., None, :3] - PALETTE) ** 2).sum(-1).argmin(-1)
    out = np.zeros_like(a)
    out[solid, :3] = PALETTE[index[solid]]
    out[solid, 3] = 1
    if outline:
        near = np.zeros_like(solid)
        near[1:] |= solid[:-1]; near[:-1] |= solid[1:]; near[:, 1:] |= solid[:, :-1]; near[:, :-1] |= solid[:, 1:]
        edge = near & ~solid
        out[edge, :3] = PALETTE[0]
        out[edge, 3] = .85
    return out

def sheet(name, scene, cam, aim, build, dissolve, outline):
    os.makedirs(OUT, exist_ok=True)
    frames = []
    for f in (ONLY if ONLY is not None else range(FRAMES)):
        clear_objects()
        for m in list(bpy.data.materials):
            bpy.data.materials.remove(m)
        mats = make_materials()
        animate_materials(f, dissolve(f))
        build(f, mats)
        aim(scene, cam)
        path = os.path.join(OUT, f'_{name}_{f:02d}.png')
        scene.render.filepath = path
        bpy.ops.render.render(write_still=True)
        frames.append(pixelate(read(path), outline))
        os.remove(path)
    h, w = frames[0].shape[:2]
    cols = min(COLUMNS, len(frames))
    rows = math.ceil(len(frames) / cols)
    out = np.zeros((rows * h, cols * w, 4), np.float32)
    for i, a in enumerate(frames):
        out[i // cols * h:i // cols * h + h, i % cols * w:i % cols * w + w] = a
    write(os.path.join(OUT, f'{name}.png'), out)

if __name__ == '__main__':
    scene, cam = setup()
    sheet('soul-blast', scene, cam, aim_burst, build_burst, lambda f: span(f, 19, 32), True)
    sheet('soul-cracks', scene, cam, aim_floor, build_cracks, lambda f: span(f, 21, 32), False)

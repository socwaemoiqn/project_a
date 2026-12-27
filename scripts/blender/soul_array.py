"""
Trận đồ của Cửu U Trấn Hồn, cùng nét với cú nổ (soul_blast.py): sinh sáu ảnh pixel art nền trong suốt.
soul-array.png  trận đồ chữ phù nhìn từ trên xuống (vòng ấn nằm ở ARRAY_RING phần nửa cạnh ảnh).
soul-ink.png    một vũng mực loang.
soul-banner.png hồn phan phất phơ, BANNER_FRAMES khung.
soul-chain.png  đoạn xích lặp được theo chiều ngang.
soul-wisp.png   một làn hồn có đầu lâu, WISP_FRAMES khung.
soul-orb.png    hồn cầu tụ ở tâm (hình của sức mạnh Thu Hồn), ORB_FRAMES khung.
Liên quan: src/engine/systems/spells/SoulArrayArt.ts (số khung và ARRAY_RING phải khớp).
Chạy: blender -b --factory-startup -P scripts/blender/soul_array.py -- <thư mục>, rồi chép vào public/assets/effects/soul_seal/.
"""
import bpy, math, os, random, sys
import numpy as np
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import soul_blast as sb

ARRAY_RING = .84
BANNER_FRAMES = WISP_FRAMES = ORB_FRAMES = 8
GLYPHS = '敕令鎮魂封禁幽冥鬼'

def flat(name, pts, mat, z=0.0):
    sb.obj(name, [(x, y, z) for x, y in pts], [tuple(range(len(pts)))], mat, False)

def band(inner, outer, mat, z, steps=120, gap=0):
    for i in range(steps):
        if gap and i % gap == 0:
            continue
        a, b = i / steps * math.tau, (i + 1) / steps * math.tau
        flat('band', [(math.cos(a) * inner, math.sin(a) * inner), (math.cos(a) * outer, math.sin(a) * outer),
                      (math.cos(b) * outer, math.sin(b) * outer), (math.cos(b) * inner, math.sin(b) * inner)], mat, z)

def line(a, b, width, mat, z):
    d = Vector((b[0] - a[0], b[1] - a[1])).normalized()
    n = Vector((-d.y, d.x)) * width
    flat('line', [(a[0] - n.x, a[1] - n.y), (b[0] - n.x, b[1] - n.y), (b[0] + n.x, b[1] + n.y), (a[0] + n.x, a[1] + n.y)], mat, z)

def glyph(text, at, size, turn, mat, z):
    curve = bpy.data.curves.new('glyph', 'FONT')
    curve.body = text
    curve.size = size
    curve.align_x, curve.align_y = 'CENTER', 'CENTER'
    curve.offset = size * .018          # đậm nét để còn đọc được sau khi ép pixel
    curve.materials.append(mat)
    o = bpy.data.objects.new('glyph', curve)
    o.location = (at[0], at[1], z)
    o.rotation_euler = (0, 0, turn)
    bpy.context.scene.collection.objects.link(o)

def blot(centre, radius, mat, z, seed):
    rnd = random.Random(seed)
    pts = []
    for i in range(40):
        a = i / 40 * math.tau
        k = radius * (.78 + .22 * math.sin(a * 3 + seed) * rnd.random() + (.3 * rnd.random() if i % 5 == 0 else 0))
        pts.append((centre[0] + math.cos(a) * k, centre[1] + math.sin(a) * k))
    flat('blot', pts, mat, z)
    for _ in range(9):
        a, r = rnd.uniform(0, math.tau), radius * rnd.uniform(1.05, 1.45)
        d = radius * rnd.uniform(.05, .13)
        c = (centre[0] + math.cos(a) * r, centre[1] + math.sin(a) * r)
        flat('drop', [(c[0] + math.cos(t / 8 * math.tau) * d, c[1] + math.sin(t / 8 * math.tau) * d) for t in range(8)], mat, z)

# ---------- từng ảnh ----------
def build_array(f, m):
    R = 1.0 / ARRAY_RING          # vòng ấn có bán kính 1
    band(1.075, 1.11, m['violet'], .02)
    band(1.13, 1.142, m['deep'], .02, gap=4)
    band(.77, .8, m['violet'], .02)
    band(.73, .742, m['deep'], .02)
    band(.34, .36, m['deep'], .02)
    for i in range(9):
        a = math.pi / 2 - i / 9 * math.tau          # ấn đầu ở phía xa camera
        at = (math.cos(a), math.sin(a))
        # Sao chín cánh nối các ấn.
        b = math.pi / 2 - (i + 4) / 9 * math.tau
        line((math.cos(a) * .77, math.sin(a) * .77), (math.cos(b) * .77, math.sin(b) * .77), .006, m['deep'], .01)
        flat('seal', [(at[0] + math.cos(t / 24 * math.tau) * .15, at[1] + math.sin(t / 24 * math.tau) * .15) for t in range(24)], m['ink'], .03)
        for t in range(24):
            u, v = t / 24 * math.tau, (t + 1) / 24 * math.tau
            line((at[0] + math.cos(u) * .15, at[1] + math.sin(u) * .15), (at[0] + math.cos(v) * .15, at[1] + math.sin(v) * .15), .01, m['lilac'], .04)
        glyph(GLYPHS[i], at, .2, a - math.pi / 2, m['pale'], .05)
        # Chữ phù nhỏ chạy giữa hai ấn.
        for k in (1, 2, 3):
            c = a - k / 36 * math.tau
            glyph(GLYPHS[(i * 3 + k) % 9], (math.cos(c) * .935, math.sin(c) * .935), .085, c - math.pi / 2, m['violet'], .03)

def build_ink(f, m):
    blot((0, 0), .66, m['wine'], 0, 3)
    blot((0, 0), .56, m['ink'], .01, 5)

def build_banner(f, m):
    t = f / BANNER_FRAMES * math.tau
    sb.tube('pole', [(0, .24, 0), (0, .24, 1.9), (0, 0, 2.35)], [.055, .05, .05], m['horn'], 8)
    sb.tube('bar', [(-.55, 0, 2.12), (.55, 0, 2.12)], [.04, .04], m['horn'], 8)
    for side in (-1, 1):
        sb.tube('tip', [(side * .55, 0, 2.12), (side * .66, 0, 2.3)], [.045, .006], m['bone'], 6)
    sb.ball('finial', (0, -.04, 2.4), (.15, .13, .15), m['soulHead'], 2)
    for side in (-1, 1):
        sb.ball('eye', (side * .055, -.17, 2.41), (.032, .02, .045), m['dark'], 1)
        sb.tube('horn', [(side * .1, 0, 2.48), (side * .24, 0, 2.6), (side * .2, 0, 2.74)], [.05, .032, .004], m['bone'], 6)
    # Lá phan: lưới phất theo sóng, đuôi rách ba dải.
    cols, rows = 12, 16
    def at(i, j):
        u, v = i / cols, j / rows
        x = (u - .5) * .86 * (1 - .12 * v) + math.sin(t + v * 4) * .09 * v
        y = math.sin(t + v * 6 + u * 2) * .13 * v - .03
        hem = 1.55 * v
        if j == rows:
            hem += (.3 if i % 4 == 2 else -.16 if i % 4 == 0 else 0)
        return (x, y, 2.1 - hem)
    verts = [at(i, j) for j in range(rows + 1) for i in range(cols + 1)]
    def faces(select):
        return [(j * (cols + 1) + i, j * (cols + 1) + i + 1, (j + 1) * (cols + 1) + i + 1, (j + 1) * (cols + 1) + i)
                for j in range(rows) for i in range(cols) if select(i, j)]
    edge = lambda i, j: i in (0, cols - 1) or j == 0
    sb.obj('cloth', verts, faces(lambda i, j: not edge(i, j)), m['cloth'])
    sb.obj('hem', verts, faces(edge), m['trim'])
    # Một nét phù giữa lá phan, đi theo sóng của vải.
    for j0, j1, i0, i1 in ((3, 4, 3, 9), (4, 11, 6, 6), (6, 7, 4, 8), (9, 10, 3, 9), (11, 12, 4, 5), (11, 12, 7, 8)):
        pts = [at(i0, j0), at(max(i1, i0 + .6), j0), at(max(i1, i0 + .6), j1), at(i0, j1)]
        sb.obj('rune', [(x, y - .04, z) for x, y, z in pts], [(0, 1, 2, 3)], m['glyph'], False)

def build_chain(f, m):
    # Ảnh rộng 2 đơn vị, bốn mắt: nằm ngang xen dựng đứng.
    for k in range(-1, 5):
        x = -1 + k * .5 + .25
        if k % 2 == 0:
            pts = [(x + math.cos(i / 20 * math.tau) * .34, math.sin(i / 20 * math.tau) * .19, 0) for i in range(21)]
            sb.tube('link', pts, [.065] * 21, m['iron'], 8)
        else:
            sb.tube('link', [(x - .3, 0, .08), (x + .3, 0, .08)], [.085, .085], m['iron'], 8)

def build_wisp(f, m):
    t = f / WISP_FRAMES * math.tau
    pts = [(math.sin(t + k * 1.1) * .16 * k / 6, 0, .25 - k * .17) for k in range(8)]
    sb.tube('tail', pts, [.3 * (1 - k / 7.4) for k in range(8)], m['wisp'], 10, .35, 2, f * .5)
    sb.ball('head', (0, -.05, .33), (.34, .3, .33), m['soulHead'], 3)
    for side in (-1, 1):
        sb.ball('eye', (side * .13, -.36, .36), (.07, .05, .1), m['dark'], 1)
    sb.ball('mouth', (0, -.35, .18), (.06, .05, .07), m['dark'], 1)

def build_orb(f, m):
    t = f / ORB_FRAMES * math.tau
    sb.ball('shell', (0, 0, 0), (.62, .62, .62), m['tongue'], 4, .5, 4 + math.sin(t), None)
    sb.ball('core', (0, -.55, 0), (.34, .24, .34), m['soulHead'], 3)
    for side in (-1, 1):
        sb.ball('eye', (side * .12, -.82, .04), (.07, .04, .08), m['dark'], 1)
    for i in range(7):
        a = i / 7 * math.tau + t / 7
        sb.tube('lick', [(math.cos(a) * r, -.2, math.sin(a) * r) for r in (.5, .75, .98)], [.14, .07, .004], m['wisp'], 6)

def materials():
    m = sb.make_materials()
    for key, color in (('violet', sb.VIOLET), ('deep', sb.DEEP), ('lilac', sb.LILAC), ('pale', sb.PALE), ('wine', sb.WINE), ('ink', sb.VOID), ('glyph', sb.LILAC)):
        m[key] = sb.material(key, [(0, color)], 'flat')
    m['cloth'] = sb.material('cloth', [(0, sb.VOID), (.3, sb.BLOOD), (.55, sb.WINE), (.8, sb.DEEP)], 'lit')
    m['trim'] = sb.material('trim', [(0, sb.DEEP), (.45, sb.VIOLET)], 'lit')
    m['iron'] = sb.material('iron', [(0, sb.VOID), (.12, sb.DEEP), (.55, sb.VIOLET), (.9, sb.LILAC)], 'lit')
    return m

# ---------- render ----------
def view(scene, cam, width, height, span_x, centre_z, pitch):
    scene.render.resolution_x, scene.render.resolution_y = width, height
    cam.data.ortho_scale = span_x * max(1, height / width)
    if pitch is None:                                   # nhìn thẳng từ trên
        cam.location, cam.rotation_euler = (0, 0, 30), (0, 0, 0)
        return
    p = math.radians(pitch)
    up = Vector((0, math.sin(p), math.cos(p)))
    forward = Vector((0, math.cos(p), -math.sin(p)))
    cam.location = up * centre_z - forward * 30
    cam.rotation_euler = (math.radians(90) - p, 0, 0)

def render(name, scene, cam, frames, build, size, span_x, centre_z=0.0, pitch=None, outline=True):
    out = []
    for f in range(frames):
        sb.clear_objects()
        for mat in list(bpy.data.materials):
            bpy.data.materials.remove(mat)
        mats = materials()
        sb.animate_materials(f, 0)
        build(f, mats)
        view(scene, cam, size[0], size[1], span_x, centre_z, pitch)
        path = os.path.join(sb.OUT, f'_{name}_{f}.png')
        scene.render.filepath = path
        bpy.ops.render.render(write_still=True)
        out.append(sb.pixelate(sb.read(path), outline))
        os.remove(path)
    sb.write(os.path.join(sb.OUT, f'{name}.png'), np.concatenate(out, axis=1))

os.makedirs(sb.OUT, exist_ok=True)
scene, cam = sb.setup()
render('soul-array', scene, cam, 1, build_array, (512, 512), 2 / ARRAY_RING, outline=False)
render('soul-ink', scene, cam, 1, build_ink, (96, 96), 2.0, outline=False)
# Phan vẽ nhìn gần ngang như sprite nhân vật. Chân cột cách đáy ảnh 6 pixel.
render('soul-banner', scene, cam, BANNER_FRAMES, build_banner, (64, 112), 1.6, 1.25, 15)
render('soul-chain', scene, cam, 1, build_chain, (64, 16), 2.0)
render('soul-wisp', scene, cam, WISP_FRAMES, build_wisp, (32, 48), 1.2, -.22, 0)
render('soul-orb', scene, cam, ORB_FRAMES, build_orb, (64, 64), 2.2, 0, 0)

"""
Cú nổ từng hệ của Ngũ Hành Đại Trận: mỗi hệ hai sprite sheet pixel art nền trong suốt.
<hệ>-blast.png  là phần dựng đứng, nhìn đúng góc camera game.
<hệ>-scar.png   là vết trên sàn, nhìn thẳng từ trên xuống để trải phẳng trong game.
earth: chông đá, đá văng, bụi, sàn nứt. fire: cột lửa, lưỡi lửa, tàn lửa, sàn cháy. wood: dây leo, lá xoáy, sương độc, rễ.
metal: mưa kiếm vàng, tia thép, vết chém. water: cột nước kết thành hoa băng, sàn đọng nước và sương giá.
Biến môi trường ELEMENTS=wood,metal chỉ dựng các hệ đó.
Liên quan: src/data/spriteEffects.ts (cỡ frame và điểm chạm sàn phải khớp), src/data/fiveElements.ts. Dùng lại hàm dựng hình và xuất ảnh của soul_blast.py.
Chạy: blender -b --factory-startup -P scripts/blender/five_blast.py -- <thư mục> [khung,khung… để xem thử]
Chép ảnh vào public/assets/effects/five_elements/.
"""
import math, os, random, sys
from mathutils import Vector, noise

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
import soul_blast as kit
from soul_blast import clamp, ease, span, material, obj, tube, ball

kit.FRAMES = 24
RADIUS = kit.RADIUS

def palette(colors):
    kit.PALETTE = np.array([[int(c[i:i + 2], 16) / 255 for i in (1, 3, 5)] for c in colors], np.float32)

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
    obj('ribbon', verts, faces, mat, False)

def disc(r, mat, z, seed, rough=.3):
    verts = [(0, 0, z)]
    for i in range(36):
        a = i / 36 * math.tau
        k = r * (1 + rough * noise.noise(Vector((i * .9, seed, 0))))
        verts.append((math.cos(a) * k, math.sin(a) * k, z))
    obj('disc', verts, [(0, 1 + i, 1 + (i + 1) % 36) for i in range(36)], mat, False)

def cracks(rnd, grow, width, mats, core, count):
    for i in range(count):
        a = i / count * math.tau + rnd.uniform(-.2, .2)
        length = RADIUS * rnd.uniform(.7, .98)
        x, y = math.cos(a) * .25, math.sin(a) * .25
        pts = [(x, y)]
        for _ in range(6):
            b = a + rnd.uniform(-.6, .6)
            x, y = x + math.cos(b) * length / 6, y + math.sin(b) * length / 6
            pts.append((x, y))
        n = max(2, int(round(len(pts) * grow)))
        w = [width * (1 - k / len(pts)) + .014 for k in range(n)]
        ribbon(pts[:n], [v * 1.9 for v in w], mats['edge'], .0)
        ribbon(pts[:n], [v * .8 for v in w], mats[core], .02)

def ring(f, mats, key):
    if f >= 9:
        return
    r = RADIUS * ease((f + 1) / 7)
    w = .24 * (1 - f / 9) + .03
    pts = [(math.cos(i / 72 * math.tau) * r, math.sin(i / 72 * math.tau) * r) for i in range(73)]
    ribbon(pts, [w] * 73, mats[key], .05)

# ---------- Thổ ----------
EARTH = ('#140c08', '#2e1c10', '#5a3a1e', '#8a5c2c', '#c08a46', '#e8bd74', '#fff0c4', '#8b8172')

def earth_materials():
    kit.MATERIALS.clear()
    return {
        'rock': material('rock', [(0, EARTH[1]), (.12, EARTH[2]), (.42, EARTH[3]), (.68, EARTH[4]), (.9, EARTH[5])], 'lit', 1.0, 0),
        'dust': material('dust', [(0, EARTH[2]), (.34, EARTH[7]), (.62, EARTH[5])], 'rim', 1.6, 2, .42),
        'flash': material('flash', [(0, EARTH[6])], 'flat'),
        'glow': material('glow', [(0, EARTH[5])], 'flat'),
        'edge': material('edge', [(0, EARTH[0])], 'flat'),
        'core': material('core', [(0, EARTH[3]), (.55, EARTH[4])], 'noise', 2.0, 0),
        'pit': material('pit', [(0, EARTH[0]), (.52, EARTH[1])], 'noise', 1.6, 0),
    }

def spike(base, height, radius, lean, twist, mat):
    """Chông đá năm mặt, gãy khúc một lần cho ra dáng tinh thể."""
    base = Vector(base)
    tip = base + Vector((lean[0] * height, lean[1] * height, height))
    mid = base.lerp(tip, .55)
    verts = []
    for centre, r, turn in ((base, radius, 0), (mid, radius * .66, .35)):
        for j in range(5):
            a = j / 5 * math.tau + twist + turn
            k = 1 + .28 * noise.noise(Vector((j * 1.7, twist, r)))
            verts.append(centre + Vector((math.cos(a) * r * k, math.sin(a) * r * k, 0)))
    verts.append(tip)
    faces = [(j, (j + 1) % 5, 5 + (j + 1) % 5, 5 + j) for j in range(5)] + [(5 + j, 5 + (j + 1) % 5, 10) for j in range(5)]
    obj('spike', verts, faces, mat, False)

def earth_blast(f, mats):
    rnd = random.Random(5)
    if f < 2:
        ball('flash', (0, 0, .05), (.9 + f * .6, .9 + f * .6, .2), mats['flash'] if f < 1 else mats['glow'], 3, .5, f)
    sink = span(f, 16, 24)
    def crown(count, far, tall, thick, delay, lean):
        for i in range(count):
            a = i / count * math.tau + rnd.uniform(-.25, .25)
            r = far * rnd.uniform(.85, 1.15)
            h = tall * rnd.uniform(.75, 1.25)
            up = ease((f - delay + 1) / 3)
            if up <= 0:
                continue
            shown = h * up * (1.08 if f - delay == 3 else 1) * (1 - sink)
            if shown > .1:
                spike((math.cos(a) * r, math.sin(a) * r, 0), shown, thick * rnd.uniform(.85, 1.15),
                      (math.cos(a) * lean, math.sin(a) * lean), rnd.uniform(0, 6), mats['rock'])
    crown(1, .0, 3.9, .72, 0, .0)
    crown(5, .75, 2.3, .46, 0, .3)
    crown(9, 1.75, 1.35, .34, 2, .45)
    crown(12, 2.55, .75, .2, 3, .5)
    # Đá tảng văng lên rồi rơi.
    for i in range(18):
        born = rnd.uniform(0, 3)
        a, far, high, size = rnd.uniform(0, math.tau), rnd.uniform(1.2, 2.9), rnd.uniform(1.6, 4.4), rnd.uniform(.12, .3)
        life = span(f, born, born + 15)
        if life <= 0 or life >= 1:
            continue
        r = .4 + far * life
        o = ball('chunk', (math.cos(a) * r, math.sin(a) * r, .2 + high * 4 * life * (1 - life)), (size, size, size * .8), mats['rock'], 1, .5, i)
        o.rotation_euler = (f * .5 + i, f * .3, i)
        o.data.polygons.foreach_set('use_smooth', [False] * len(o.data.polygons))
    # Vòng bụi cuộn ra ngoài.
    k = span(f, 2, 22)
    if 0 < k < 1:
        for i in range(16):
            a = i / 16 * math.tau + .2
            r = 1.1 + 1.6 * ease(k)
            s = (.3 + .34 * ease(k)) * (1 - .5 * k) * (.8 + .4 * ((i * 7) % 5) / 5)
            ball('puff', (math.cos(a) * r, math.sin(a) * r, .15 + .5 * k), (s, s, s * .7), mats['dust'], 3, .45, i * 2.1)

def earth_scar(f, mats):
    rnd = random.Random(9)
    grow = ease((f + 1) / 4)
    cracks(rnd, grow, .17, mats, 'core', 8)
    disc(1.05 * grow, mats['pit'], .03, 3)
    ring(f, mats, 'core')

# ---------- Hỏa ----------
FIRE = ('#1a0703', '#4a0f06', '#8f1f07', '#d8430a', '#ff7a14', '#ffb32a', '#ffe36a', '#fff8d8', '#33282a')

def fire_materials():
    kit.MATERIALS.clear()
    return {
        'flash': material('flash', [(0, FIRE[7])], 'flat'),
        'ball': material('ball', [(0, FIRE[3]), (.36, FIRE[4]), (.54, FIRE[5]), (.7, FIRE[6])], 'rim', 1.4),
        'column': material('column', [(0, FIRE[7]), (.2, FIRE[6]), (.4, FIRE[5]), (.56, FIRE[4]), (.74, FIRE[3]), (.94, FIRE[2])], 'rim', 1.7, 10, .32),
        'tongue': material('tongue', [(0, FIRE[6]), (.28, FIRE[5]), (.48, FIRE[4]), (.7, FIRE[3]), (.92, FIRE[2])], 'rim', 1.9, 9, .3),
        'smoke': material('smoke', [(0, FIRE[8]), (.6, FIRE[1])], 'rim', 1.4, 3, .46),
        'spark': material('spark', [(0, FIRE[6])], 'flat'),
        'edge': material('edge', [(0, FIRE[0])], 'flat'),
        'hot': material('hot', [(0, FIRE[3]), (.5, FIRE[4]), (.64, FIRE[6])], 'noise', 2.0, 3),
        'cool': material('cool', [(0, FIRE[1]), (.55, FIRE[2])], 'noise', 2.0, 2),
        'char': material('char', [(0, FIRE[0]), (.5, FIRE[1])], 'noise', 1.6, 1),
    }

def fire_blast(f, mats):
    rnd = random.Random(13)
    rise = ease((f + 1) / 5)
    thin = span(f, 11, 23)
    if f < 6:
        k = ease((f + 1) / 4)
        ball('flash', (0, 0, .4), (1.9 * k, 1.9 * k, 1.1 * k), mats['flash'] if f < 2 else mats['ball'], 4, .42, f * .5)
    if f < 20:
        height = 4.6 * rise
        zs = [height * i / 14 for i in range(15)]
        fat = 1 - .7 * thin
        tube('column', [(math.sin(i * .8 - f * .9) * .2 * i / 14, math.cos(i * .6 - f * .7) * .2 * i / 14, zs[i] + 1.4 * thin * i / 14) for i in range(15)],
             [(.82 - .02 * i) * fat * (1 + .6 * math.exp(-i * .8)) * max(.03, 1 - (i / 14) ** 2.2) for i in range(15)],
             mats['column'], 20, .65, 2.0, f * .45)
    for count, base, tall, thick, delay in ((15, 2.3, 1.9, .3, 1), (9, 1.25, 3.2, .36, 0)):
        for t in range(count):
            phase = t / count * math.tau + rnd.uniform(-.2, .2)
            lick = .6 + .4 * math.sin(f * 1.3 + t * 2.4)
            grown = ease((f - delay + 1) / 4) * (1 - .8 * thin)
            top = tall * rnd.uniform(.7, 1.3) * lick * grown
            if top < .15:
                continue
            start = base * (.4 + .6 * ease((f + 1) / 5))
            pts, radii = [], []
            for i in range(10):
                u = i / 9
                a = phase + math.sin(u * 6 - f * 1.1 + t) * .2
                r = start * (1 - .2 * math.sin(u * math.pi)) + .15 * u
                pts.append((math.cos(a) * r, math.sin(a) * r, top * u + 1.2 * thin * u))
                radii.append(max(.006, thick * 1.3 * min(1, .3 + u * 3) * (1 - u) ** 1.2 * grown))
            tube('tongue', pts, radii, mats['tongue'], 8, .55, t * 2.7 + count, f * .6)
    # Khói đen cuộn lên khi lửa tàn.
    k = span(f, 9, 24)
    if 0 < k < 1:
        for i in range(8):
            a = i * 2.4
            s = (.34 + .4 * k) * (1 - .35 * k)
            r = .5 + .9 * k * (.6 + (i % 3) * .3)
            ball('smoke', (math.cos(a) * r, math.sin(a) * r, 2.2 + 2.4 * k + (i % 4) * .35), (s, s, s), mats['smoke'], 3, .45, i * 3.3)
    for e in range(40):
        born = rnd.uniform(0, 9)
        life = span(f, born, born + rnd.uniform(8, 15))
        a, r, h = rnd.uniform(0, math.tau), rnd.uniform(.8, 3.0), rnd.uniform(1.0, 4.8)
        if life <= 0 or life >= 1:
            continue
        r *= .3 + .7 * ease(life)
        s = .08 * (1 - life) + .025
        ball('spark', (math.cos(a) * r, math.sin(a) * r, .2 + h * ease(life)), (s, s, s * 2.2), mats['flash'] if e % 4 == 0 else mats['spark'], 1)

def fire_scar(f, mats):
    rnd = random.Random(17)
    grow = ease((f + 1) / 4)
    hot = 'hot' if f < 14 else 'cool'
    disc(2.3 * grow, mats['edge'], -.03, 5, .45)
    disc(2.0 * grow, mats['char'], -.01, 8, .5)
    cracks(rnd, grow, .12, mats, hot, 7)
    ring(f, mats, hot)

# ---------- Mộc ----------
WOOD = ('#07140a', '#123018', '#1f5226', '#357d2c', '#5fb03a', '#a4e357', '#efffc0', '#5a3f22')

def wood_materials():
    kit.MATERIALS.clear()
    return {
        'vine': material('vine', [(0, WOOD[1]), (.14, WOOD[2]), (.45, WOOD[3]), (.72, WOOD[4])], 'lit', 1.0, 0),
        'bark': material('bark', [(0, WOOD[1]), (.3, WOOD[7])], 'lit', 1.0, 0),
        'leaf': material('leaf', [(0, WOOD[4]), (.5, WOOD[5])], 'noise', 3.0, 0),
        'mist': material('mist', [(0, WOOD[2]), (.34, WOOD[3]), (.66, WOOD[4])], 'rim', 1.6, 2, .46),
        'flash': material('flash', [(0, WOOD[6])], 'flat'),
        'glow': material('glow', [(0, WOOD[5])], 'flat'),
        'edge': material('edge', [(0, WOOD[0])], 'flat'),
        'core': material('core', [(0, WOOD[3]), (.55, WOOD[4])], 'noise', 2.0, 0),
        'moss': material('moss', [(0, WOOD[1]), (.52, WOOD[2])], 'noise', 1.8, 0),
    }

def leaf(at, size, turn, tilt, mat):
    """Lá nhọn hai đầu."""
    verts = [(-size, 0, 0), (-size * .3, size * .48, 0), (size * .45, size * .34, 0), (size, 0, 0),
             (size * .45, -size * .34, 0), (-size * .3, -size * .48, 0)]
    o = obj('leaf', verts, [tuple(range(6))], mat, False)
    o.location = at
    o.rotation_euler = (tilt, tilt * .6, turn)

def wood_blast(f, mats):
    rnd = random.Random(21)
    if f < 2:
        ball('flash', (0, 0, .05), (1.0 + f * .7, 1.0 + f * .7, .25), mats['flash'] if f < 1 else mats['glow'], 3, .5, f)
    sink = span(f, 15, 23)
    # Dây leo xoắn trồi lên, đầu cong vào trong, có gai và lá.
    for count, far, tall, thick, delay in ((1, .0, 4.6, .42, 0), (5, 1.25, 3.4, .27, 0), (6, 2.4, 1.6, .17, 2)):
        for t in range(count):
            a = t / count * math.tau + rnd.uniform(-.25, .25)
            h = tall * rnd.uniform(.8, 1.2)
            grown = ease((f - delay + 1) / 5) * (1 - sink)
            if grown <= .05:
                continue
            pts, radii = [], []
            for i in range(12):
                u = i / 11 * grown
                swirl = a + math.sin(u * 5 + t * 2) * .16 + max(0, u - .7) * 1.6
                r = far * (1 + .25 * u - .4 * u * u * u) + .2 * math.sin(u * 8 + t)
                pts.append((math.cos(swirl) * r, math.sin(swirl) * r, h * u))
                radii.append(max(.02, thick * (1 - .85 * i / 11)))
            tube('vine', pts, radii, mats['bark'] if t % 3 == 2 else mats['vine'], 8, .2, t * 3.1 + count, 0)
            for i in (5, 8, 11):
                p = Vector(pts[i])
                leaf(p + Vector((math.cos(a + i) * .22, math.sin(a + i) * .22, .06)), .36 * min(1, grown * 1.3), a + i * 1.9, .5, mats['leaf'])
    # Lá xoáy bay lên.
    for e in range(46):
        born = rnd.uniform(0, 8)
        life = span(f, born, born + rnd.uniform(10, 16))
        a, r, h = rnd.uniform(0, math.tau), rnd.uniform(1.0, 3.0), rnd.uniform(.8, 4.4)
        if life <= 0 or life >= 1:
            continue
        a += life * 3.4
        r *= .35 + .65 * ease(life)
        leaf((math.cos(a) * r, math.sin(a) * r, .3 + h * ease(life)), .25 * (1 - .6 * life), a * 3, life * 6 + e, mats['leaf'])
    # Sương độc lan thấp.
    k = span(f, 5, 24)
    if 0 < k < 1:
        for i in range(12):
            a = i / 12 * math.tau + k
            r = 1.3 + 1.4 * ease(k)
            s = (.3 + .36 * ease(k)) * (1 - .55 * k)
            ball('mist', (math.cos(a) * r, math.sin(a) * r, .2 + .7 * k), (s, s, s * .65), mats['mist'], 3, .45, i * 1.7)

def wood_scar(f, mats):
    rnd = random.Random(23)
    grow = ease((f + 1) / 5)
    disc(1.5 * grow, mats['moss'], -.02, 6, .6)
    cracks(rnd, grow, .14, mats, 'core', 9)
    for i in range(26):
        a, r = rnd.uniform(0, math.tau), rnd.uniform(.6, 2.6)
        if r < RADIUS * grow:
            leaf((math.cos(a) * r, math.sin(a) * r, .06), .22, rnd.uniform(0, 6), 0, mats['leaf'])
    ring(f, mats, 'core')

# ---------- Kim ----------
METAL = ('#171208', '#4a3810', '#8a6a1c', '#c89a2c', '#f0c850', '#ffe890', '#fffdf0', '#aab4c8')

def metal_materials():
    kit.MATERIALS.clear()
    return {
        'blade': material('blade', [(0, METAL[2]), (.2, METAL[3]), (.45, METAL[4]), (.66, METAL[5]), (.86, METAL[6])], 'lit', 1.0, 0),
        'hilt': material('hilt', [(0, METAL[1]), (.2, METAL[2]), (.6, METAL[3])], 'lit', 1.0, 0),
        'flash': material('flash', [(0, METAL[6])], 'flat'),
        'glow': material('glow', [(0, METAL[5])], 'flat'),
        'steel': material('steel', [(0, METAL[7])], 'flat'),
        'edge': material('edge', [(0, METAL[1])], 'flat'),
        'core': material('core', [(0, METAL[4]), (.55, METAL[5])], 'noise', 2.0, 0),
    }

def sword(tip, length, width, lean, turn, mats):
    """Kiếm cắm mũi xuống: lưỡi dẹt có sống, chắn tay và chuôi."""
    tip = Vector(tip)
    up = Vector((lean[0], lean[1], 1)).normalized()
    side = up.cross(Vector((math.cos(turn), math.sin(turn), 0))).normalized()
    front = up.cross(side).normalized()
    neck, top = tip + up * length * .2, tip + up * length * .84
    verts = [tip, neck + side * width, neck + front * width * .4, neck - side * width, neck - front * width * .4,
             top + side * width, top + front * width * .4, top - side * width, top - front * width * .4]
    faces = [(0, 1 + i, 1 + (i + 1) % 4) for i in range(4)] + [(1 + i, 1 + (i + 1) % 4, 5 + (i + 1) % 4, 5 + i) for i in range(4)]
    obj('blade', verts, faces, mats['blade'], False)
    tube('guard', [top - side * width * 1.55, top, top + side * width * 1.55], [width * .18, width * .32, width * .18], mats['hilt'], 6, 0, 0, 0)
    tube('grip', [top, top + up * length * .17], [width * .4, width * .4], mats['hilt'], 6, 0, 0, 0)
    ball('pommel', tuple(top + up * length * .2), (width * .32,) * 3, mats['hilt'], 2)

def metal_blast(f, mats):
    rnd = random.Random(29)
    gone = span(f, 17, 24)
    blades = [(0, 0, 0, 4.2, .52)]
    blades += [(math.cos(a) * 1.35, math.sin(a) * 1.35, 1 + i % 3, 2.6, .33) for i, a in enumerate(i / 6 * math.tau + .3 for i in range(6))]
    blades += [(math.cos(a) * 2.5, math.sin(a) * 2.5, 2 + i % 4, 1.8, .23) for i, a in enumerate(i / 9 * math.tau for i in range(9))]
    for i, (x, y, born, length, width) in enumerate(blades):
        fall = span(f, born - 1, born + 2)
        if fall <= 0 or gone >= 1:
            continue
        z = (1 - fall * fall) * 4.2 - .25 - gone * length
        far = math.hypot(x, y) or 1
        sword((x, y, z), length, width * (1 - .7 * gone), (x / far * .14, y / far * .14), math.atan2(y, x) * .3 + .4, mats)
        if fall < 1:
            tube('trail', [(x, y, z + length), (x, y, z + length + 1.7)], [width * .5, .01], mats['glow'], 6, 0, 0, 0)
        hit = f - born - 2
        if 0 <= hit < 3:
            ball('hit', (x, y, .08), ((.5 - .12 * hit) * width / .33,) * 2 + (.14,), mats['flash'], 2)
    # Tia thép bắn ra.
    for e in range(44):
        born = rnd.uniform(1, 7)
        life = span(f, born, born + rnd.uniform(5, 10))
        a, far, high = rnd.uniform(0, math.tau), rnd.uniform(1.2, 3.1), rnd.uniform(.4, 2.6)
        if life <= 0 or life >= 1:
            continue
        def at(t):
            r = .3 + far * t
            return (math.cos(a) * r, math.sin(a) * r, .15 + high * 4 * t * (1 - t))
        tube('spark', [at(max(0, life - .12)), at(life)], [.008, .05 * (1 - life) + .012],
             mats['flash'] if e % 3 == 0 else mats['steel'] if e % 3 == 1 else mats['glow'], 5, 0, 0, 0)

def metal_scar(f, mats):
    rnd = random.Random(31)
    grow = ease((f + 1) / 3)
    for i in range(14):
        a = i / 14 * math.tau + rnd.uniform(-.15, .15)
        near, far = rnd.uniform(.2, .9), RADIUS * rnd.uniform(.7, .98) * grow
        pts = [(math.cos(a) * r, math.sin(a) * r) for r in (near, (near + far) / 2, far)]
        w = .11 * (1 - span(f, 10, 24) * .7)
        ribbon(pts, [w * 1.1, w * 1.6, .01], mats['edge'], .0)
        ribbon(pts, [w * .3, w * .7, .008], mats['core'], .02)
    ring(f, mats, 'glow')

# ---------- Thủy ----------
WATER = ('#061428', '#0d2f5c', '#17549a', '#2a86cc', '#55bcee', '#9ce4ff', '#e4fbff', '#ffffff')

def water_materials():
    kit.MATERIALS.clear()
    return {
        'column': material('column', [(0, WATER[6]), (.22, WATER[5]), (.42, WATER[4]), (.64, WATER[3]), (.9, WATER[2])], 'rim', 1.7, 8, .3),
        'ice': material('ice', [(0, WATER[2]), (.14, WATER[3]), (.4, WATER[4]), (.66, WATER[5]), (.88, WATER[6])], 'lit', 1.0, 0),
        'drop': material('drop', [(0, WATER[5])], 'flat'),
        'flash': material('flash', [(0, WATER[7])], 'flat'),
        'foam': material('foam', [(0, WATER[3]), (.4, WATER[5]), (.7, WATER[6])], 'rim', 1.6, 2, .42),
        'edge': material('edge', [(0, WATER[1])], 'flat'),
        'core': material('core', [(0, WATER[3]), (.55, WATER[5])], 'noise', 2.0, 0),
        'pool': material('pool', [(0, WATER[1]), (.5, WATER[2])], 'noise', 1.4, 0),
    }

def water_blast(f, mats):
    rnd = random.Random(37)
    if f < 2:
        ball('flash', (0, 0, .1), (.9 + f * .6, .9 + f * .6, .3), mats['flash'], 3, .4, f)
    # Cột nước dâng rồi rút.
    if f < 11:
        height = 4.2 * ease((f + 1) / 5) * (1 - .6 * span(f, 6, 11))
        fat = 1 - .6 * span(f, 6, 11)
        tube('column', [(math.sin(i * .7 - f) * .12 * i / 12, math.cos(i * .9 - f) * .12 * i / 12, height * i / 12) for i in range(13)],
             [(.72 - .025 * i + .5 * math.exp(-i * .8) + .3 * math.exp(-(12 - i) * .9)) * fat for i in range(13)],
             mats['column'], 20, .5, 2.4, f * .5)
    # Hoa băng: ba tầng cánh bung ra khi cột nước rút.
    melt = span(f, 18, 24)
    if f >= 6:
        for count, reach, rise, width, delay, turn in ((6, 1.0, 3.0, .42, 6, .5), (8, 2.0, 1.9, .5, 7, 0), (10, 2.9, .8, .46, 8, .3)):
            opened = ease((f - delay + 1) / 3) * (1 - melt)
            if opened <= .05:
                continue
            for i in range(count):
                a = i / count * math.tau + turn
                out = Vector((math.cos(a), math.sin(a), 0))
                across = Vector((-out.y, out.x, 0))
                tip = out * reach * opened + Vector((0, 0, rise * opened))
                mid = tip * .55 + out * .12 - Vector((0, 0, .1))
                w = width * opened
                verts = [out * .1, mid + across * w, mid + Vector((0, 0, w * .5)), mid - across * w, tip]
                obj('petal', verts, [(0, 1, 2), (0, 2, 3), (1, 4, 2), (2, 4, 3)], mats['ice'], False)
        if melt < .6:
            spike((0, 0, 0), 2.2 * ease((f - 5) / 3) * (1 - melt), .3, (0, 0), 0, mats['ice'])
    for e in range(46):
        born = rnd.uniform(0, 7)
        life = span(f, born, born + rnd.uniform(8, 14))
        a, far, high = rnd.uniform(0, math.tau), rnd.uniform(.9, 3.0), rnd.uniform(.8, 4.4)
        if life <= 0 or life >= 1:
            continue
        r = .3 + far * life
        s = .1 * (1 - life) + .03
        ball('drop', (math.cos(a) * r, math.sin(a) * r, .15 + high * 4 * life * (1 - life)), (s, s, s * 1.7), mats['flash'] if e % 4 == 0 else mats['drop'], 1)
    k = span(f, 2, 17)
    if 0 < k < 1:
        for i in range(14):
            a = i / 14 * math.tau
            r = .9 + 1.9 * ease(k)
            s = (.26 + .2 * ease(k)) * (1 - .7 * k)
            ball('foam', (math.cos(a) * r, math.sin(a) * r, .12 + .2 * k), (s, s, s * .6), mats['foam'], 3, .45, i * 2.3)

def water_scar(f, mats):
    rnd = random.Random(41)
    grow = ease((f + 1) / 4)
    disc(1.9 * grow, mats['pool'], -.03, 9, .4)
    for born in (0, 4, 8):
        k = span(f, born, born + 10)
        if 0 < k < 1:
            r = RADIUS * ease(k)
            pts = [(math.cos(i / 72 * math.tau) * r, math.sin(i / 72 * math.tau) * r) for i in range(73)]
            ribbon(pts, [.11 * (1 - k) + .02] * 73, mats['core'], .02)
    if f >= 7:
        # Sương giá đọng thành hình bông tuyết.
        k = ease((f - 6) / 4)
        for i in range(6):
            a = i / 6 * math.tau + .26
            def at(r, off=0):
                return (math.cos(a + off) * r, math.sin(a + off) * r)
            ribbon([at(.2), at(2.3 * k)], [.09, .02], mats['core'], .04)
            for r in (.9, 1.5):
                for side in (-1, 1):
                    ribbon([at(r * k), at((r + .45) * k, side * .22)], [.06, .012], mats['core'], .04)

if __name__ == '__main__':
    scene, cam = kit.setup()
    for name, colors, materials, blast, scar in (
        ('earth', EARTH, earth_materials, earth_blast, earth_scar),
        ('fire', FIRE, fire_materials, fire_blast, fire_scar),
        ('wood', WOOD, wood_materials, wood_blast, wood_scar),
        ('metal', METAL, metal_materials, metal_blast, metal_scar),
        ('water', WATER, water_materials, water_blast, water_scar),
    ):
        if os.environ.get('ELEMENTS') and name not in os.environ['ELEMENTS'].split(','):
            continue
        palette(colors)
        kit.make_materials = materials
        kit.sheet(f'{name}-blast', scene, cam, kit.aim_burst, blast, lambda f: span(f, 16, 24), True)
        kit.sheet(f'{name}-scar', scene, cam, kit.aim_floor, scar, lambda f: span(f, 16, 24), False)

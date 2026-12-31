"""
Đá của boss thú đá (Thôn Hồn Thú): cọc đá trồi từ sàn (spike.png), tảng đá vỡ bay và rơi (rock.png), miệng khổng lồ há ra trên sàn (maw.png).
Liên quan: src/engine/systems/DevourArt.ts (cọc, đá rơi, miệng) và BossShroud.ts (đá bay quanh người).
Chạy: blender -b --factory-startup -P scripts/blender/stone_art.py -- <thư mục>
Chép ba ảnh vào public/assets/effects/devour/.
"""
import bpy, math, os, random, sys
from mathutils import Vector, noise

OUT = os.path.abspath(sys.argv[sys.argv.index('--') + 1])
random.seed(7)

def lin(h):
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return tuple(v / 12.92 if v <= .04045 else ((v + .055) / 1.055) ** 2.4 for v in c) + (1,)

def material(name, stops, grain=.5, scale=3.0):
    """Phát sáng tô bậc theo hướng sáng giả từ trên trái, thêm nhiễu cho ra mặt đá."""
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    N, L = nt.nodes, nt.links
    out, emit = N.new('ShaderNodeOutputMaterial'), N.new('ShaderNodeEmission')
    geo = N.new('ShaderNodeNewGeometry')
    dot = N.new('ShaderNodeVectorMath'); dot.operation = 'DOT_PRODUCT'
    L.new(geo.outputs['True Normal'], dot.inputs[0])
    dot.inputs[1].default_value = Vector((-.5, -.55, .66)).normalized()
    noise_ = N.new('ShaderNodeTexNoise'); noise_.inputs['Scale'].default_value = scale; noise_.inputs['Detail'].default_value = 5
    L.new(geo.outputs['Position'], noise_.inputs['Vector'])
    mul = N.new('ShaderNodeMath'); mul.operation = 'MULTIPLY_ADD'
    L.new(noise_.outputs['Fac'], mul.inputs[0]); mul.inputs[1].default_value = grain * 2; mul.inputs[2].default_value = -grain
    total = N.new('ShaderNodeMath'); total.operation = 'ADD'
    L.new(dot.outputs['Value'], total.inputs[0]); L.new(mul.outputs[0], total.inputs[1])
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
    bpy.ops.wm.read_factory_settings(use_empty=True)
    global STONE, GLOW, VOID, TOOTH
    STONE = material('stone', [(0, '#14151a'), (.25, '#2c2f36'), (.5, '#4d5158'), (.75, '#777a7c'), (1, '#b4b2a8')])
    GLOW = material('glow', [(0, '#0f7f7a'), (.5, '#35d8c8'), (1, '#e6fffb')], .3)
    VOID = material('void', [(0, '#010605'), (1, '#04211f')], .2)
    TOOTH = material('tooth', [(0, '#4a4640'), (.35, '#8d877a'), (.7, '#cfc8b4'), (1, '#f6f1df')], .25, 6)

def chunk(loc, scale, mat=None, rough=.35, detail=2):
    """Một tảng đá góc cạnh: cầu ít mặt đẩy đỉnh theo nhiễu."""
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=detail, location=loc)
    o = bpy.context.object
    offset = Vector((random.random() * 9, random.random() * 9, random.random() * 9))
    for v in o.data.vertices:
        v.co *= 1 + noise.noise(v.co * 1.7 + offset) * rough * 2
    o.scale = scale
    o.data.materials.append(mat or STONE)
    return o

def spike(loc, radius, height, tilt):
    bpy.ops.mesh.primitive_cone_add(vertices=6, radius1=radius, radius2=0, depth=height, location=(loc[0], loc[1], loc[2] + height / 2), rotation=(tilt[0], tilt[1], random.random() * 3))
    o = bpy.context.object
    o.data.materials.append(STONE)
    return o

def render(name, width, height, ortho, target, pitch):
    """pitch: 0 là nhìn ngang, 90 là nhìn thẳng từ trên xuống."""
    scene = bpy.context.scene
    cam = bpy.data.cameras.new('cam')
    cam.type, cam.ortho_scale = 'ORTHO', ortho
    camera = bpy.data.objects.new('cam', cam)
    scene.collection.objects.link(camera)
    a = math.radians(pitch)
    camera.location = Vector(target) + Vector((0, -math.cos(a), math.sin(a))) * 20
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

# Cụm cọc đá nhọn: một cọc lớn, mấy cọc con nghiêng ra, chân có đá vụn và khe sáng.
reset()
spike((0, 0, 0), .55, 3.0, (0, .05))
for x, y, r, h, tilt in ((-.55, -.1, .36, 1.8, -.3), (.58, .05, .34, 2.0, .28), (-.2, -.45, .28, 1.1, -.1), (.3, -.5, .24, .9, .2)):
    spike((x, y, 0), r, h, (0, tilt))
for i in range(9):
    a = i / 9 * math.tau
    chunk((math.cos(a) * .85, math.sin(a) * .5, .08), (.26, .24, .18))
for x, z in ((-.12, .5), (.2, 1.1), (-.3, .2)):
    chunk((x, -.56 + z * .12, z), (.05, .04, .28), GLOW, .2)
render('spike.png', 256, 384, 3.4, (0, 0, 1.55), 8)

# Một tảng đá vỡ có khe hồn hoả.
reset()
chunk((0, 0, 0), (1, .9, .85), None, .42)
for loc, scale in (((-.35, -.82, .1), (.09, .08, .42)), ((.3, -.84, -.22), (.3, .07, .08)), ((.45, -.72, .35), (.06, .05, .2))):
    chunk(loc, scale, GLOW, .25)
render('rock.png', 192, 192, 2.9, (0, 0, 0), 20)

# Miệng khổng lồ trên sàn, nhìn thẳng từ trên xuống: vực tối xoáy, hai vòng răng, viền đá nứt trồi lên.
reset()
def disc(radius, z, mat):
    bpy.ops.mesh.primitive_circle_add(vertices=64, radius=radius, fill_type='NGON', location=(0, 0, z))
    bpy.context.object.data.materials.append(mat)

disc(3.7, -.3, VOID)
# Lòng họng phát sáng dần vào giữa, theo ba tay xoáy.
for arm in range(3):
    for i in range(26):
        t = i / 26
        a = arm / 3 * math.tau + t * 4.2
        r = 2.5 * (1 - t) + .25
        chunk((math.cos(a) * r, math.sin(a) * r, -.2 + t * .05), (.1 + .16 * (1 - t), .08, .02), GLOW, .3)
chunk((0, 0, -.1), (.55, .55, .05), GLOW, .5, 3)
for count, radius, length, wide, z in ((28, 3.35, 1.05, .25, .15), (18, 2.45, .65, .17, -.05)):
    for i in range(count):
        a = (i + .5 * (count == 18)) / count * math.tau
        long = length * (1.3 if i % 5 == 0 else 1) * random.uniform(.85, 1.1)
        r = radius - long / 2
        bpy.ops.mesh.primitive_cone_add(vertices=8, radius1=wide, radius2=0, depth=long, location=(math.cos(a) * r, math.sin(a) * r, z), rotation=(0, -math.pi / 2, a))
        bpy.context.object.data.materials.append(TOOTH)
for i in range(46):
    a = i / 46 * math.tau
    r = 3.75 + random.uniform(-.15, .25)
    o = chunk((math.cos(a) * r, math.sin(a) * r, .2), (random.uniform(.34, .6), random.uniform(.3, .5), random.uniform(.25, .55)))
    o.rotation_euler = (random.random(), random.random(), a)
render('maw.png', 1024, 1024, 9.2, (0, 0, 0), 90)

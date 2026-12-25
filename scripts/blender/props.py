"""Dựng cột, bia, đèn đá, tường, nhà cửa (buildings.py), rừng trúc, đá núi và cỏ, rồi xuất props.glb và shadow.jpg
(bóng nắng bake sẵn của mọi vật đứng yên). Tham số cuối: thư mục ra."""
import bpy, sys, os, math, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *
import buildings
out=os.path.abspath(sys.argv[-1]); clear(); R=random.Random(5)
ST=Mesh(True); BA=Mesh(True); LE=Mesh(); GR=Mesh(); GL=Mesh()
H=16.5   # nửa cạnh sân, phải bằng halfSize của hau_son trong src/data/arenas.ts
LANE=2.6   # nửa bề rộng lối trống ở giữa mỗi cạnh, cho quái chạy vào
A,B,C,MOSS=lin('#7f978a'),lin('#93aa9c'),lin('#66807a'),lin('#5c8344')
def block(x,y,z,w,h,col,d=None,ch=.12,top=None,rot=0,bev=.05,lean=(0,0)):
    d=d or w; t=top or 1
    S=lambda yy,k,i:sq(x+lean[0]*(yy-y),yy,z+lean[1]*(yy-y),w*k-i,d*k-i,ch,rot)
    ST.loft([S(y,1,bev),S(y+bev,1,0),S(y+h-bev,t,0),S(y+h,t,bev*1.6)],col,jit=.07,rnd=R)
def moss(x,y,z,w,d=None):
    d=d or w
    for _ in range(7):
        a,b=x+R.uniform(-.4,.4)*w,z+R.uniform(-.4,.4)*d; s=R.uniform(.1,.22)*min(w,d,1.3)
        ST.loft([ring(a,y,b,s,6),ring(a,y+.035,b,s*.6,6)],MOSS,jit=.15,rnd=R)
def rock(x,z,r,h,col=None,sides=7):
    col=col or C; ph=R.uniform(0,6); ox,oz=R.uniform(-.2,.2)*r,R.uniform(-.2,.2)*r; j=[R.uniform(.75,1.2) for _ in range(sides)]
    rs=[]
    for k,(yy,s) in enumerate(((0,1),(.4,.95),(.78,.62),(1,.25))):
        rs.append([(x+ox*yy+math.cos(ph+i*math.tau/sides)*r*s*j[i]*R.uniform(.9,1.1),h*yy*R.uniform(.92,1.05),z+oz*yy+math.sin(ph+i*math.tau/sides)*r*s*j[i]*R.uniform(.9,1.1)) for i in range(sides)])
    ST.loft(rs,lambda i:MOSS if i>=3 else tuple(v*(.85+.12*i) for v in col),jit=.12,rnd=R)
# Bốn cột: hai cột sau còn nguyên, hai cột trước đã gãy
for x,z,s,h in ((-7.5,-7,1.3,2.5),(7.5,-7,1.3,2.5),(-7.5,7,1.3,1.5),(7.5,7,1.3,1.5)):
    block(x,0,z,s,.28,A); block(x,.28,z,s*.84,.14,B)
    if h>2:
        block(x,.42,z,s*.66,h-1.0,A,ch=.25,top=.93); block(x,1.2,z,s*.72,.12,B,ch=.25)
        block(x,h-.58,z,s*.8,.2,B); block(x,h-.38,z,s*1.0,.2,A); block(x,h-.18,z,s*.7,.18,C); moss(x,h,z,s*.6)
    else:
        n=8; base=ring(x,.42,z,s*.36,n); mid=ring(x,.8,z,s*.35,n)
        ST.loft([base,mid,[(a,.95+R.uniform(0,.5),b) for a,_,b in ring(x,0,z,s*.33,n)]],A,jit=.1,rnd=R)
        rock(x+s*.42,z+s*.3,.17,.2,A); rock(x-s*.4,z+s*.38,.12,.14,B); moss(x,.42,z,s*.8)
# Bia đá có hình kiếm khắc
x,z=0,-13.5
block(x,0,z,1.8,.3,A,d=1.7); block(x,.3,z,1.45,.25,C,d=1.1); block(x,.55,z,1.15,1.95,A,d=.5,ch=.08,top=.94); block(x,2.5,z,1.5,.16,B,d=.85); block(x,2.66,z,1.1,.26,C,d=.6,top=.6); moss(x,2.92,z,.6,.3); moss(x,.3,z,1.6,1.5)
f=z+.262; ink=lin('#24403a')
def carve(p,c=ink): ST.poly([(a,b,f) for a,b in p],c)
carve([(-.4,.75),(.4,.75),(.4,2.3),(-.4,2.3)],lin('#6c857a')); f+=.006
carve([(-.045,1.75),(-.045,1.05),(0,.85),(.045,1.05),(.045,1.75)]); carve([(-.2,1.75),(.2,1.75),(.16,1.84),(-.16,1.84)]); carve([(-.03,1.84),(.03,1.84),(.03,2.14),(-.03,2.14)])
# Bốn đèn đá
for x,z in ((-13.5,-11.5),(13.5,-11.5),(-13.5,11.5),(13.5,11.5)):
    block(x,0,z,1.2,.22,A); block(x,.22,z,.8,.14,B); block(x,.36,z,.36,.62,C,ch=.25,top=.85); block(x,.98,z,.78,.14,B)
    for a in (-1,1):
        for b in (-1,1): block(x+a*.25,1.12,z+b*.25,.12,.4,A,bev=.01)
    GL.loft([sq(x,1.12,z,.46),sq(x,1.58,z,.46)],(1,.62,.25))
    e=lambda y,w,up:[(p[0],p[1]+(up if (abs(p[0]-x)>w*.3 and abs(p[2]-z)>w*.3) else 0),p[2]) for p in sq(x,y,z,w,ch=.1)]
    ST.loft([e(1.56,.6,0),e(1.6,.92,.08),e(1.7,.6,.02),e(1.85,.25,0),e(2.0,.1,0)],C,jit=.08,rnd=R); moss(x-.1,1.66,z,.5)
# Tường thấp: từng khối đá, trụ ở góc và giữa cạnh
for side in range(4):
    t=-H
    while t<H-.01:
        l=R.uniform(1.1,1.9); l=H-t if H-t-l<.8 else l; c=t+l/2; o=H+.25; h=R.uniform(.4,.5)
        px,pz={0:(c,-o),1:(c,o),2:(-o,c),3:(o,c)}[side]; w,d=((l-.03,.5) if side<2 else (.5,l-.03))
        block(px,0,pz,w,h,R.choice([A,B,C]),d=d,ch=.06,bev=.04)
        if R.random()<.45: moss(px,h,pz,w*.9,d*.9)
        t+=l
    for k in (-1,0,1):
        px,pz={0:(k*(H+.25),-(H+.25)),1:(k*(H+.25),(H+.25)),2:(-(H+.25),k*(H+.25)),3:((H+.25),k*(H+.25))}[side]
        if side<2 or k==0: block(px,0,pz,.62,.75,B,ch=.15); block(px,.75,pz,.44,.12,C,top=.5)
# Rừng trúc: bắc và hai bên cao, phía nam gần camera chỉ có cỏ và đá thấp
GREEN=[lin(h) for h in ('#5f9150','#4f8249','#7aa35a','#6a9c62')]; LEAF=[lin(h) for h in ('#4f8a45','#3f773f','#6aa04c','#37693c','#82ad55')]
def bamboo(x,z,h):
    a=R.uniform(0,6.28); ln=R.uniform(.03,.16)*h; col=R.choice(GREEN); r=R.uniform(.055,.09); n=5; rs=[]
    pos=lambda t:(x+math.cos(a)*ln*t*t,h*t,z+math.sin(a)*ln*t*t)
    for i in range(n):
        for t,k in ((i/n,1.3),(i/n+.02,.95)):
            p=pos(t); rs.append(ring(*p,r*k*(1-.55*t),4))
    BA.loft(rs,lambda i:tuple(v*(1.5 if i%2==0 else 1) for v in col),jit=.05,rnd=R)
    for _ in range(int(h*8)):
        t=R.uniform(.42,1.02); p=pos(t); b=R.uniform(0,6.28); d=R.uniform(.05,.75)*(1.25-t*.6); y=p[1]+R.uniform(-.1,.2); cx,cz=p[0]+math.cos(b)*d,p[2]+math.sin(b)*d
        L=R.uniform(.36,.64); b+=R.uniform(-.8,.8); ux,uz=math.cos(b),math.sin(b); w=.085; dr=R.uniform(.1,.35); c=R.choice(LEAF); k=.65+.45*t; c=tuple(v*k for v in c)
        LE.poly([(cx,y,cz),(cx+ux*L*.4-uz*w,y-dr*.3,cz+uz*L*.4+ux*w),(cx+ux*L,y-dr,cz+uz*L),(cx+ux*L*.4+uz*w,y-dr*.3,cz+uz*L*.4-ux*w)],c)
buildings.build(ST,GL)
def clump(x,z,n,lo,hi,s=1.1):
    if not buildings.is_free(x,z,1.2): return
    for _ in range(n): bamboo(x+R.gauss(0,s*.5),z+R.gauss(0,s*.5),R.uniform(lo,hi))
E=H+4
for x in range(-32,33,4):
    if abs(x)>LANE: clump(x+R.uniform(-.8,.8),-E-.4+R.uniform(-1,.6),R.randint(4,6),4,6.2)
    if abs(x+2)>LANE+1: clump(x+2+R.uniform(-1,1),-E-4.6+R.uniform(-1,1),R.randint(3,5),5,7.5)
for z in (-H,-12,-6,-1,4,8.5,13):
    for s in (-1,1): clump(s*(E+R.uniform(.3,1.6)),z+R.uniform(-.5,.5),R.randint(3,5),3.2,4.8,.9); clump(s*(E+5+R.uniform(0,1.5)),z+(2 if z>0 else -2),R.randint(3,5),4,6)
for x,z,r,h in ((-8.4,-18.3,.8,1.1),(-7.7,-18.0,.4,.5),(8.4,-18.4,.8,1.2),(-19,2.5,.9,1.0),(18.9,1.5,.8,.8),(19.2,14.5,1.1,.9),(-19,15,1.2,1.0),(7,19,.7,.45),(-6,19.4,.8,.5),(-19.4,-15.5,1.2,1.8),(19.6,-15.5,1.3,2.0),(-9.5,-32,3,4.5),(9.5,-33,3.5,5.5),(30,-17,2.5,4),(-31,-16,2.5,4.2)): rock(x,z,r,h)
def tuft(x,z,y=0,k=1):
    c=R.choice(LEAF[:4])
    for _ in range(R.randint(4,7)):
        b=R.uniform(0,6.28); h=R.uniform(.12,.34)*k; u,v=math.cos(b),math.sin(b); w=.03
        GR.poly([(x-v*w,y,z+u*w),(x+v*w,y,z-u*w),(x+u*h*.6,y+h,z+v*h*.6)],tuple(q*R.uniform(.8,1.2) for q in c))
for _ in range(1500):
    x,z=R.uniform(-37,37),R.uniform(-33,27)
    if max(abs(x),abs(z))>17.25 and buildings.is_free(x,z,.2): tuft(x,z,k=1.3)
for _ in range(130):   # cỏ mọc sát chân tường phía trong
    t=R.uniform(-H+.2,H-.2); e=R.uniform(H-.3,H-.05)*R.choice((-1,1)); tuft(*((t,e) if R.random()<.5 else (e,t)),k=.7)
for px,pz,s in ((-7.5,-7,.7),(7.5,-7,.7),(-7.5,7,.7),(7.5,7,.7),(0,-13.5,.95),(-13.5,-11.5,.65),(13.5,-11.5,.65),(-13.5,11.5,.65),(13.5,11.5,.65)):
    for _ in range(9):
        k=R.uniform(-s,s); e=(s+.03)*R.choice((-1,1)); tuft(*((px+k,pz+e) if R.random()<.5 else (px+e,pz+k)),k=.6)
for m,n in ((ST,'stone'),(BA,'bamboo'),(LE,'leaves'),(GR,'grass'),(GL,'glow')): m.make(n,material(n))
bpy.ops.export_scene.gltf(filepath=os.path.join(out,'props.glb'),export_format='GLB',export_vertex_color='ACTIVE',export_yup=True,export_texcoords=False,export_normals=False,export_meshopt_compression_enable=True)
# Bóng nắng: ép mọi đỉnh xuống sàn theo hướng nắng (SUN_OFFSET trong CameraRig.ts) rồi chụp từ trên xuống, trắng là bóng
AREA=84   # cạnh vùng được phủ, phải bằng SHADOW_AREA trong arenaModel.ts
SUN=(-5,10,5.5)
flat=Mesh()
for m in (ST,BA,LE,GL):
    n=len(flat.v); flat.v+=[(x-h*SUN[0]/SUN[1],y+h*SUN[2]/SUN[1],0) for x,y,h in m.v]; flat.f+=[tuple(n+i for i in f) for f in m.f]; flat.c+=[(1,1,1,1)]*len(m.c)
for o in list(bpy.data.objects): o.hide_render=True
white=bpy.data.materials.new('white'); white.use_nodes=True; nt=white.node_tree; nt.nodes.clear(); e=nt.nodes.new('ShaderNodeEmission'); nt.links.new(e.outputs[0],nt.nodes.new('ShaderNodeOutputMaterial').inputs[0])
flat.make('shadow',white)
sc=bpy.context.scene; cam=bpy.data.cameras.new('top'); cam.type='ORTHO'; cam.ortho_scale=AREA; top=bpy.data.objects.new('top',cam); top.location=(0,0,10); bpy.context.collection.objects.link(top); sc.camera=top
sky=bpy.data.worlds.new('dark'); sc.world=sky; sky.use_nodes=True; next(n for n in sky.node_tree.nodes if n.type=='BACKGROUND').inputs[1].default_value=0
sc.render.engine='CYCLES'; sc.cycles.device='CPU'; sc.cycles.samples=24; sc.cycles.use_denoising=False; sc.cycles.max_bounces=0; sc.cycles.filter_width=2.5
sc.render.threads_mode='FIXED'; sc.render.threads=8; sc.view_settings.view_transform='Raw'
sc.render.resolution_x=sc.render.resolution_y=2048; sc.render.resolution_percentage=100
sc.render.image_settings.file_format='JPEG'; sc.render.image_settings.color_mode='BW'; sc.render.image_settings.quality=85
sc.render.filepath=os.path.join(out,'shadow.jpg'); bpy.ops.render.render(write_still=True)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(out,'props.blend')); print('GLB',os.path.getsize(os.path.join(out,'props.glb')))

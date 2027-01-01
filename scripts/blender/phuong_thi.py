"""Phường thị (phuong_thi trong src/data/arenas.ts): chợ tu sĩ trên bến đá, nơi nghỉ của Chương 2. Sạp hàng, bảng treo
thưởng, đèn lồng, quán trà, lò bánh bao, xe hàng, liễu, bến gỗ bên sông phía tây, cây và núi đá phía bắc. Xuất props.glb và shadow.jpg. Mặt sàn là ảnh
vẽ tay (scripts/build-ground-art.mjs). Gian Thương Các, trận truyền tống và viên châu vẽ bằng code. Tham số cuối: thư mục ra."""
import sys, os, math, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *
from nature import tree, rock, bush, tuft, blob, LEAF, ST as NS, WO as NW, CA, LE, GR, STONE
from buildings import box, roof
out=os.path.abspath(sys.argv[-1]); clear(); R=random.Random(41)
ST=NS; WO=NW; GL=Mesh(); WA=Mesh()
H=16.5   # nửa cạnh sân, phải bằng halfSize của phuong_thi
A,B=lin('#8b8d84'),lin('#70746d'); WOOD,WOOD2,PALE=lin('#7a5436'),lin('#553a27'),lin('#a37b4f')
THATCH,CLOTH,PAPER=lin('#b59a5c'),lin('#a8916a'),lin('#e3dcc0'); CLAY,RED=lin('#8a5236'),lin('#8f3a2a'); WATER=lin('#3f6b74')

LIGHTS=[]
def light(x,y,z):
    o=bpy.data.objects.new(f'LIGHT_{len(LIGHTS)}',None); o.location=(x,-z,y); bpy.context.collection.objects.link(o); LIGHTS.append(o)
def post(x,z,h,r=.11,y=0,col=None): WO.loft([ring(x,y,z,r,7),ring(x,y+h,z,r*.9,7)],col or WOOD2,jit=.08,rnd=R)
def lantern(x,y,z):
    GL.loft([ring(x,y,z,.12,8),ring(x,y+.12,z,.24,8),ring(x,y+.34,z,.24,8),ring(x,y+.46,z,.12,8)],(1,.68,.3),rnd=R)
    box(WO,x,y+.46,z,.22,.07,.22,WOOD2); box(WO,x,y-.06,z,.18,.06,.18,WOOD2); light(x,y+.2,z)
def lamp(x,z):
    """Cột treo đèn lồng. Trùng pillars của phuong_thi."""
    box(ST,x,0,z,.5,.2,.5,B); post(x,z,2.6); box(WO,x+.3,2.5,z,.75,.09,.09,WOOD2); lantern(x+.58,1.95,z)
def crate(x,z,s,y=0):
    box(WO,x,y,z,s,s*.85,s,PALE,ch=.02)
    for k in (-1,1): box(WO,x+k*s*.46,y,z+s*.46,s*.1,s*.85,s*.1,WOOD2); box(WO,x,y+s*(.42+k*.37),z+s*.5,s,s*.1,.05,WOOD2)
def jar(x,z,r,col=CLAY): WO.loft([ring(x,0,z,r*.6,10),ring(x,r*.7,z,r,10),ring(x,r*1.5,z,r*.75,10),ring(x,r*1.85,z,r*.5,10),ring(x,r*2,z,r*.58,10)],col,jit=.07,rnd=R)
def stall(x,z,thatch):
    """Sạp: bốn cọc, mái tranh hoặc vải bạt dốc về trước, quầy gỗ bày hàng và một đèn lồng."""
    for a in (-1.5,1.5):
        post(x+a,z-.8,2.5); post(x+a,z+.8,2.1)
    col=THATCH if thatch else CLOTH
    for i in range(12):
        t=x-1.85+i*.31; c=tuple(v*R.uniform(.82,1.12) for v in col); d=R.uniform(-.08,.08)
        (ST if False else WO).poly([(t,2.68,z-1.05),(t,2.08,z+1.15+d),(t+.31,2.08,z+1.15+d),(t+.31,2.68,z-1.05)],c)
    box(WO,x,0,z+.45,2.8,.85,.7,WOOD,ch=.02); box(WO,x,.85,z+.45,3,.09,.85,PALE)
    for i in range(7): box(WO,x-1.2+i*.4,.94,z+.45+R.uniform(-.15,.15),R.uniform(.18,.3),R.uniform(.1,.26),R.uniform(.18,.3),R.choice((CLAY,RED,PALE,CLOTH,A)),ch=.2)
    box(WO,x,.9,z-.75,2.7,.08,.35,WOOD2)
    for i in range(5): jar(x-1+i*.5,z-.75,.13,R.choice((CLAY,RED)))
    lantern(x+1.75,1.45,z+.9)
# Ba sạp hàng. Trùng buildings của phuong_thi
stall(-8.5,-11.5,False); stall(8.5,-11.5,True); stall(10.5,8.5,False)
# Bảng treo thưởng có mái ngói. Trùng buildings và HUBS.market.board trong story.ts
BX,BZ=0,-10
for s in (-1,1): box(WO,BX+s*1.55,0,BZ,.35,.2,.8,WOOD2); post(BX+s*1.55,BZ,2.7,.13)
box(WO,BX,.75,BZ,3,1.55,.14,WOOD,ch=.01)
for i in range(4):
    for j in range(2):
        px,py=BX-1.3+i*.68+R.uniform(-.05,.05),1.55-j*.7+R.uniform(-.05,.05)
        WO.poly([(px,py,BZ+.09),(px+.45,py+R.uniform(-.04,.04),BZ+.09),(px+.45,py+.6,BZ+.09),(px,py+.6,BZ+.09)],PAPER)
        box(WO,px+.22,py+.54,BZ+.1,.08,.08,.04,RED)
roof(ST,BX,2.65,BZ,4.2,1.7,.75,ridge=2.6,tiers=3)
for s in (-1,1): lantern(BX+s*2,1.7,BZ+.2)
# Đèn dọc bến và quanh chợ
for x,z in ((-12,-6),(12,-6),(-12,9),(5.5,12)): lamp(x,z)
for x,z in ((-10.8,-11.8),(-6,-11.6),(11,-11.5),(13,8),(8,9)):
    crate(x,z,.8); crate(x+R.uniform(-.2,.2),z+.05,.55,.68); jar(x+.75,z+.4,.28)
for x,z in ((-13.8,-13),(13.8,-13),(14,12),(-13,13.5)):
    for _ in range(3): jar(x+R.uniform(-.7,.7),z+R.uniform(-.7,.7),R.uniform(.25,.4))
# Bờ kè đá và sông phía tây
WA.poly([(-48,.004,34),(-H-1,.004,34),(-H-1,.004,-34),(-48,.004,-34)],WATER)
z=-H-1
while z<H+1:
    d=R.uniform(.9,1.5); box(ST,-H-.75,0,z+d/2,.9,R.uniform(.35,.5),d-.08,R.choice((A,B)),ch=.04); z+=d
for z in (-12,-7,-2,9,14): box(ST,-H-.75,0,z,.75,.95,.75,A); box(ST,-H-.75,.95,z,.9,.18,.9,B)
# Bến gỗ. Thuyền bập bềnh nên vẽ bằng code (marketDecor.ts)
for i in range(16): box(WO,-H-1.3-i*.46,.16,4,.42,.1,2.6,tuple(v*R.uniform(.85,1.15) for v in WOOD),ch=.01)
for x in (-H-1.3,-H-4.5,-H-8):
    for s in (-1,1): post(x,4+s*1.35,.95,.13)
# Quán trà phía tây nam: hai bàn thấp có ấm chén, ghế đôn, và quầy pha trà có mái hẹp ở phía sau. Trùng buildings của phuong_thi
def table(x,z):
    post(x,z,.68,.09); WO.loft([ring(x,.68,z,.62,10),ring(x,.78,z,.62,10)],PALE,jit=.05,rnd=R)
    WO.loft([ring(x,.78,z,.09,8),ring(x,.86,z,.16,8),ring(x,.98,z,.1,8)],lin('#46645c'),rnd=R)
    for a in (.4,2.5,4.4): WO.loft([ring(x+math.cos(a)*.36,.78,z+math.sin(a)*.36,.055,7),ring(x+math.cos(a)*.36,.87,z+math.sin(a)*.36,.075,7)],PAPER,rnd=R)
def stool(x,z): WO.loft([ring(x,0,z,.22,8),ring(x,.2,z,.28,8),ring(x,.42,z,.22,8)],WOOD,jit=.08,rnd=R)
for x,z in ((-8.8,9.4),(-6.3,10.4)):
    table(x,z)
    for a in (.9,3.1,5.2): stool(x+math.cos(a)*.95,z+math.sin(a)*.95)
for a,b in ((-10.2,13.7),(-7.8,13.7)): post(a,b,2.5,.09)
for i in range(9):
    t=-10.45+i*.33; c=tuple(v*R.uniform(.8,1.12) for v in THATCH)
    WO.poly([(t,2.6,13),(t,2.3,14.2),(t+.33,2.3,14.2),(t+.33,2.6,13)],c); WO.poly([(t,2.4,12.6),(t,2.6,13),(t+.33,2.6,13),(t+.33,2.4,12.6)],c)
box(WO,-9,0,13.2,1.8,.85,.6,WOOD,ch=.02)
for i in range(4): box(WO,-9.6+i*.4,.85,13.2,.24,.3,.24,R.choice((CLAY,RED,A)),ch=.2,top=.7)
lantern(-7.4,1.6,13.75)
# Lò bánh bao phía đông: bếp đất, chồng lồng hấp và bàn bột
WO.loft([ring(12.4,0,3.6,.72,10),ring(12.4,.75,3.6,.6,10)],CLAY,jit=.08,rnd=R); box(GL,12.4,.1,4.3,.34,.28,.06,(1,.45,.15))
for i in range(3): WO.loft([ring(12.4,.76+i*.25,3.6,.52,12),ring(12.4,.97+i*.25,3.6,.52,12)],PALE,jit=.06,rnd=R)
WO.loft([ring(12.4,1.5,3.6,.55,12),ring(12.4,1.68,3.6,.12,12)],THATCH,jit=.06,rnd=R)
box(WO,12.5,0,5.1,1.4,.7,.7,WOOD,ch=.02)
for i in range(5): WO.loft([ring(12+i*.24,.7,5.1,.1,8),ring(12+i*.24,.78,5.1,.11,8),ring(12+i*.24,.86,5.1,.03,8)],PAPER,rnd=R)
# Xe đẩy hàng và giá phơi linh thảo phía nam
def wheel(x,z,r=.42): WO.loft([[(x+math.cos(i*math.tau/10)*r,r+math.sin(i*math.tau/10)*r,z+d) for i in range(10)] for d in (-.06,.06)],WOOD2,rnd=R)
box(WO,6.4,.45,10.6,2,.14,1.1,PALE); wheel(6.4,11.23); wheel(6.4,9.97)
for k in (-1,1): box(WO,7.9,.5,10.6+k*.35,1.1,.08,.08,WOOD2)
for a,b,r in ((5.75,10.4,.3),(6.35,10.85,.34),(6.9,10.4,.27)):
    WO.loft([ring(a,.59,b,r*.8,9),ring(a,.75,b,r,9),ring(a,.98,b,r*.7,9),ring(a,1.08,b,r*.25,9)],R.choice((CLOTH,PALE)),jit=.1,rnd=R)
def herbs(x,z):
    """Sọt thấp đầy lá thuốc, vài bông đỏ."""
    WO.loft([ring(x,0,z,.28,9),ring(x,.34,z,.38,9)],PALE,jit=.12,rnd=R)
    for i in range(22):
        a,r=R.uniform(0,6.28),R.uniform(0,.3); px,pz=x+math.cos(a)*r,z+math.sin(a)*r; col=RED if i%7==0 else R.choice(LEAF[:4])
        WO.loft([ring(px,.32,pz,.08,5,a),ring(px,.4+R.uniform(0,.08),pz,.02,5,a)],col,jit=.15,rnd=R)
for x,z in ((3.9,10.2),(4.5,11),(3.5,11.3)): herbs(x,z)
# Liễu rủ bên bờ kè
def willow(x,z):
    post(x,z,2.9,.22,col=lin('#5a4230')); blob(x,3.15,z,.95,lin('#5f8a3c'))
    for i in range(44):
        a=i*math.tau/44+R.uniform(-.1,.1); r=R.uniform(.8,1.35); px,pz=x+math.cos(a)*r,z+math.sin(a)*r; low=R.uniform(1.1,2)
        u,v=-math.sin(a)*.07,math.cos(a)*.07
        LE.poly([(px-u,3.1,pz-v),(px+u,3.1,pz+v),(px+math.cos(a)*.25,low,pz+math.sin(a)*.25)],tuple(q*R.uniform(.9,1.4) for q in lin('#87a03e')))
for x,z in ((-15.6,14.2),(-15.6,-14.4)): willow(x,z)
# Vách đá, bậc thang và cây cổ thụ phía bắc và đông
for i in range(7): box(ST,4.5,0,-H-.6-i*.55,2.6,.22*(i+1),.56,R.choice((A,B)),ch=.02)
x=-H
while x<H+4:
    if abs(x-4.5)>2.2:
        r=R.uniform(.7,1.4); rock(x,-H-1.3-R.uniform(0,.8),r,R.uniform(.7,1.7))
    x+=R.uniform(1,1.8)
z=-H
while z<H:
    rock(H+1+R.uniform(0,.9),z,R.uniform(.45,1),R.uniform(.4,1.1)); z+=R.uniform(1,2)
for x,z,c in ((-10,-20.5,2.8),(10.5,-21,3.2),(20,-12,2.6),(20.5,3,2.2),(19.5,15,2),(-2,-25,3),(17,-25,3.4),(-18,-22,2.4)): tree(x,z,.55,R.uniform(3,4.2),c)
for _ in range(90):
    x,z=R.uniform(-14,34),R.uniform(-34,-19) if R.random()<.6 else R.uniform(-19,26)
    if x<H+3 and z>-H-3: continue
    bush(x,z,R.uniform(.5,1))
for x,z,r,h in ((-12,-36,5,10),(2,-40,6,13),(18,-36,5,9),(33,-22,4,7),(35,2,4,5),(-44,-20,4,8),(-45,6,4,6),(-42,24,3,4)): rock(x,z,r,h,7)
# Đường bờ phía nam để thấp
x=-H
while x<H+2: rock(x,H+1+R.uniform(0,.6),R.uniform(.3,.6),R.uniform(.25,.5),6); x+=R.uniform(1.1,2.2)
for _ in range(260):
    t=R.uniform(-H+.3,H-.3); e=(H-.15-abs(R.gauss(0,.5)))*R.choice((-1,1)); px,pz=(t,e) if R.random()<.5 else (e,t)
    if px>-H+1: tuft(px,pz,.6)
for _ in range(700):
    x,z=R.uniform(-15,36),R.uniform(-30,27)
    if x>H+.8 or (abs(z)>H+.8 and x>-H): tuft(x,z,1.2)
tag(ST,[('stone',s) for s in STONE]+[('stone',A),('stone',B)]); tag(WO,[('wood',WOOD),('wood',WOOD2),('wood',PALE),('thatch',THATCH),(None,CLOTH),(None,PAPER),(None,RED),(None,CLAY)])
tag(CA,'leaf')
export_props(out,((ST,'stone'),(WO,'wood'),(CA,'canopy'),(LE,'leaves'),(GR,'grass'),(GL,'glow'),(WA,'water')),shade=(ST,WO,CA,LE),contact=True)

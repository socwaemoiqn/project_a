"""Quyết Minh Cốc (quyet_minh_coc trong src/data/arenas.ts, ải 6): đáy cốc khép kín. Vách đá phiến dựng quanh, gai đá, bộ xương
sườn cự thú ở phía bắc, xương rải rác, kiếm gãy cắm đất và đốm hồn xanh trong khe. Xuất props.glb và shadow.jpg.
Mặt sàn là ảnh vẽ tay (scripts/build-ground-art.mjs). Tham số cuối: thư mục ra."""
import sys, os, math, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *
out=os.path.abspath(sys.argv[-1]); clear(); R=random.Random(31)
ST=Mesh(True); BO=Mesh(True); WO=Mesh(True); GR=Mesh(); GL=Mesh()
H=16.5   # nửa cạnh sân, phải bằng halfSize của quyet_minh_coc
SLATE=[lin(h) for h in ('#4a5560','#3d4752','#58636c','#333c47')]; BONE=[lin(h) for h in ('#c6bd9f','#b4aa8d','#d5ceb2')]
RUST,IRON,GRIP=lin('#7a4a32'),lin('#6f747c'),lin('#3a2a22'); SOUL=(.25,.75,1); DRY=lin('#5d6650')

LIGHTS=[]
def light(x,y,z):
    o=bpy.data.objects.new(f'LIGHT_{len(LIGHTS)}',None); o.location=(x,-z,y); bpy.context.collection.objects.link(o); LIGHTS.append(o)
def beam(m,a,b,r,col,tip=1):
    d=[b[i]-a[i] for i in range(3)]; L=math.sqrt(sum(v*v for v in d)) or 1; d=[v/L for v in d]
    u=(-d[2],0,d[0]) if abs(d[1])<.99 else (1,0,0); n=math.sqrt(sum(v*v for v in u)); u=[v/n for v in u]
    w=(d[1]*u[2]-d[2]*u[1],d[2]*u[0]-d[0]*u[2],d[0]*u[1]-d[1]*u[0])
    at=lambda p,k:[tuple(p[i]+(u[i]*s+w[i]*t)*r*k for i in range(3)) for s,t in ((1,1),(-1,1),(-1,-1),(1,-1))]
    m.loft([at(a,1),at(b,tip)],col,jit=.08,rnd=R)
def spire(x,z,r,h,lean=.15,sides=6):
    """Phiến đá nhọn: ít mặt, nghiêng, đỉnh lệch."""
    col=R.choice(SLATE); ph=R.uniform(0,6); ox,oz=R.uniform(-lean,lean)*h,R.uniform(-lean,lean)*h*.6
    j=[R.uniform(.7,1.3) for _ in range(sides)]
    rs=[[(x+ox*y+math.cos(ph+i*math.tau/sides)*r*s*j[i],h*y*R.uniform(.9,1.08),z+oz*y+math.sin(ph+i*math.tau/sides)*r*s*j[i]) for i in range(sides)] for y,s in ((0,1),(.45,.74),(.8,.45),(1,.06))]
    ST.loft(rs,lambda i:tuple(v*(.75+.2*i) for v in col),jit=.16,rnd=R)
def soul(x,z,h=.7):
    """Đốm hồn: vài lưỡi lửa lạnh."""
    for _ in range(3):
        px,pz=x+R.uniform(-.18,.18),z+R.uniform(-.18,.18); t=R.uniform(.4,1)*h
        GL.loft([ring(px,.05,pz,.04,5),ring(px,t*.4,pz,.09,5),ring(px+R.uniform(-.1,.1),t,pz,.005,5)],SOUL,rnd=R)
# Gai đá trong sân. Trùng pillars của quyet_minh_coc
for x,z,s,h in ((-9,-8,1.8,3.2),(10,-6.5,1.5,2.4),(-11.5,4,1.6,2),(12,6.5,1.7,1.8),(-5,11,1.3,1.2),(6.5,12,1.3,1.1),(-13,-13,1.6,3.6),(13.5,-13,1.6,3.4)):
    spire(x,z,s*.55,h,.08)
    for i in range(3):
        a=R.uniform(0,6.28); spire(x+math.cos(a)*s*.5,z+math.sin(a)*s*.5,s*.2,h*R.uniform(.2,.4),.2,5)
for x,z in ((-9.9,-7),(10.9,-5.6),(-13.9,-12),(14.3,-12.2)): soul(x,z); light(x,1,z)
# Bộ xương cự thú: cột sống chạy đông tây, sườn cong xuống hai bên. Trùng buildings của quyet_minh_coc
SZ=-20
for i in range(8):
    x=-6+i*1.75; y=4.6-abs(i-2)*.3; k=1-abs(i-2)*.07
    box=lambda m,bx,by,bz,w,h,d,c: m.loft([sq(bx,by,bz,w,d,.3),sq(bx,by+h,bz,w*.8,d*.8,.3)],c,jit=.06,rnd=R)
    box(BO,x,y-.35,SZ,.85,.7,.8,R.choice(BONE)); beam(BO,(x,y+.3,SZ),(x+.25,y+1.25*k,SZ),.2,R.choice(BONE),.4)
    for s in (-1,1):
        pts=[(x,y,SZ+s*.3),(x+.15,y*.95,SZ+s*1.9*k),(x+.6,y*.62,SZ+s*3.1*k),(x+1.25,y*.25,SZ+s*3.2*k),(x+1.9,.05,SZ+s*2.5*k)]
        for j in range(4): beam(BO,pts[j],pts[j+1],.2-j*.028,BONE[j%3],.86)
# Đầu cự thú gục bên đầu tây
for dx,dy,w,h,d in ((-7.6,.2,2,1.5,1.9),(-9,.1,1.6,.9,1.4),(-10,0,.9,.55,1)):
    BO.loft([sq(dx,dy,SZ+1,w,d,.3),sq(dx,dy+h,SZ+1,w*.7,d*.7,.3)],BONE[0],jit=.08,rnd=R)
for s in (-1,1):
    beam(BO,(-7.4,1.6,SZ+1+s*.7),(-6.6,2.9,SZ+1+s*1.6),.24,BONE[1],.15); box(GL,-8.55,.95,SZ+1+s*.45,.1,.2,.26,SOUL)
soul(-8.6,SZ+2.6,1.1); light(-8.4,1.6,SZ+2.4)
def bones(x,z,k=1):
    """Đống xương nhỏ nằm sát đất: đoạn sống, vài sườn, một khúc chân."""
    a=R.uniform(0,6.28); u,v=math.cos(a),math.sin(a); c=R.choice(BONE)
    beam(BO,(x-u*.6*k,.07,z-v*.6*k),(x+u*.6*k,.07,z+v*.6*k),.07*k,c)
    for i in range(5):
        t=(-.45+i*.22)*k
        for s in (-1,1):
            m=(x+u*t-v*s*.28*k,.2*k,z+v*t+u*s*.28*k); beam(BO,(x+u*t,.09,z+v*t),m,.035*k,c,.8); beam(BO,m,(x+u*t-v*s*.42*k,.02,z+v*t+u*s*.42*k),.028*k,c,.4)
    a=R.uniform(0,6.28); beam(BO,(x+math.cos(a)*.8,.06,z+math.sin(a)*.8),(x+math.cos(a)*1.3,.06,z+math.sin(a)*1.3),.06*k,c)
for x,z in ((-12,-4),(8,-11),(13,-1),(-7,13),(-14,10),(3,-13.5),(14,12),(-3,-9)): bones(x,z,R.uniform(.7,1.1))
def sword(x,z):
    """Kiếm gỉ cắm nghiêng."""
    a,ln=R.uniform(0,6.28),R.uniform(.08,.32); top=(x+math.cos(a)*ln,R.uniform(.7,1),z+math.sin(a)*ln)
    mid=tuple(x0+(t-x0)*.72 for x0,t in zip((x,0,z),top))
    beam(WO,(x,0,z),mid,.05,R.choice((RUST,IRON)),1); beam(WO,(mid[0]-.2,mid[1],mid[2]),(mid[0]+.2,mid[1],mid[2]),.045,RUST); beam(WO,mid,top,.035,GRIP)
for x,z in ((-6,-6),(7,-4),(-8,7),(9,3.5),(4,9),(-13,-9),(11,-10),(-2,13),(14,9),(-14,1)): sword(x,z)
# Vành đá quanh sân: thấp ở mép cho quái nhảy qua, lượn ra ngoài
for side in range(4):
    t=-H
    while t<H+.5:
        o=H+R.uniform(.35,1.5); x,z={0:(t,-o),1:(t,o),2:(-o,t),3:(o,t)}[side]
        spire(x,z,R.uniform(.45,.85),R.uniform(.35,.8 if side==1 else 1.4),.2,5)
        if R.random()<.12: soul(x,z+(.7 if side==0 else -.7),.6)
        t+=R.uniform(.7,1.4)
# Vách cốc: bắc và hai bên cao vút, phía nam gần camera chỉ để đá thấp
t=-34
while t<34:
    if abs(t)>11 or True: spire(t,-28-R.uniform(0,4)+(4 if abs(t)>14 else 0),R.uniform(2.6,4),R.uniform(8,13),.05,7)
    t+=R.uniform(2.6,3.8)
for s in (-1,1):
    z=-28
    while z<18:
        spire(s*(H+7+R.uniform(0,3)),z,R.uniform(2.2,3.2),R.uniform(6,10) if z<0 else R.uniform(3,5),.08,7)
        spire(s*(H+3.6+R.uniform(0,1)),z+1.4,R.uniform(.9,1.5),R.uniform(1.8,3.6),.2)
        z+=R.uniform(2.6,3.8)
for _ in range(50):
    x,z=R.uniform(-32,32),R.uniform(H+2.5,27); spire(x,z,R.uniform(.6,1.4),R.uniform(.4,1.2),.2,5)
# Rêu cỏ xám ở mép
def tuft(x,z,k=1):
    for _ in range(R.randint(3,6)):
        a=R.uniform(0,6.28); h=R.uniform(.1,.24)*k; u,v=math.cos(a),math.sin(a); w=.025
        GR.poly([(x-v*w,0,z+u*w),(x+v*w,0,z-u*w),(x+u*h*.6,h,z+v*h*.6)],tuple(q*R.uniform(.7,1.3) for q in DRY))
for _ in range(240):
    t=R.uniform(-H+.2,H-.2); e=(H-.12-abs(R.gauss(0,.7)))*R.choice((-1,1)); tuft(*((t,e) if R.random()<.5 else (e,t)),k=.8)
for _ in range(500):
    x,z=R.uniform(-28,28),R.uniform(-24,27)
    if max(abs(x),abs(z))>H+.6: tuft(x,z,1.2)
tag(ST,'stone'); tag(WO,[(None,RUST),(None,IRON),('wood',GRIP)])
export_props(out,((ST,'stone'),(BO,'bone'),(WO,'wood'),(GR,'grass'),(GL,'glow')),shade=(ST,BO,WO),contact=True)

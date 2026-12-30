"""Ngoại thành Đằng gia (dang_gia trong src/data/arenas.ts, ải 4 và 5): tường thành đá phía bắc với cổng lầu ngói đen, hai
tháp canh, cờ chàm, hai tượng thú đá, hai vạc lửa, cự mã gỗ, cột treo xích, cây khô và núi xa. Xuất props.glb và shadow.jpg.
Mặt sàn là ảnh vẽ tay (scripts/build-ground-art.mjs). Tham số cuối: thư mục ra."""
import sys, os, math, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *
import buildings
from buildings import box, roof
out=os.path.abspath(sys.argv[-1]); clear(); R=random.Random(23)
buildings.TILE,buildings.TILE2,buildings.RIDGE=lin('#2c2f3c'),lin('#20222c'),lin('#454a5c')   # ngói đen của Đằng gia
ST=Mesh(True); WO=Mesh(True); LE=Mesh(); GR=Mesh(); GL=Mesh()
H=16.5   # nửa cạnh sân, phải bằng halfSize của dang_gia
A,B,C=lin('#5d6273'),lin('#4a4e5e'),lin('#7b8090')
WOOD,WOOD2=lin('#4d3428'),lin('#35241d'); IRON,CLOTH,GOLD=lin('#2b2c33'),lin('#3b3478'),lin('#9a7c3c'); DRY=lin('#8a7748')

LIGHTS=[]
def light(x,y,z):
    """Mốc LIGHT_: game đặt quầng sáng và đèn thật ở đây."""
    o=bpy.data.objects.new(f'LIGHT_{len(LIGHTS)}',None); o.location=(x,-z,y); bpy.context.collection.objects.link(o); LIGHTS.append(o)
def beam(m,a,b,r,col,tip=1):
    """Thanh vuông nối hai điểm bất kỳ, đầu kia thu còn `tip` lần."""
    d=[b[i]-a[i] for i in range(3)]; L=math.sqrt(sum(v*v for v in d)) or 1; d=[v/L for v in d]
    u=(-d[2],0,d[0]) if abs(d[1])<.99 else (1,0,0); n=math.sqrt(sum(v*v for v in u)); u=[v/n for v in u]
    w=(d[1]*u[2]-d[2]*u[1],d[2]*u[0]-d[0]*u[2],d[0]*u[1]-d[1]*u[0])
    at=lambda p,k:[tuple(p[i]+(u[i]*s+w[i]*t)*r*k for i in range(3)) for s,t in ((1,1),(-1,1),(-1,-1),(1,-1))]
    m.loft([at(a,1),at(b,tip)],col,jit=.08,rnd=R)
def wall(x0,x1,z,h,d=1.8):
    """Đoạn tường thành: thân đá, gờ chân, lỗ châu mai trên đỉnh, hàng gạch đậm nhạt ở mặt trước."""
    w=x1-x0; x=(x0+x1)/2
    box(ST,x,0,z,w,h,d,B,ch=.01); box(ST,x,0,z,w,.5,d+.3,A,ch=.02); box(ST,x,h,z,w,.25,d+.25,C,ch=.02)
    for row in range(int((h-.6)/.45)):
        t=x0+.1+(row%2)*.5
        while t<x1-.9:
            if R.random()<.55: box(ST,t+.45,.55+row*.45,z+d/2,.9,.38,.06,R.choice((A,B,C,A)),ch=.05)
            t+=1
    t=x0+.5
    while t<x1-.3: box(ST,t,h+.25,z+d/2-.2,.55,.55,.4,A); box(ST,t,h+.25,z-d/2+.2,.55,.45,.4,B); t+=1.15
def banner(x,z,top,w,h):
    """Cờ rủ rách đuôi, treo ở mặt nam."""
    beam(WO,(x-w/2-.2,top,z),(x+w/2+.2,top,z),.07,IRON)
    n=4; pts=[(x-w/2,top,z+.06)]
    for i in range(n+1): pts.append((x-w/2+w*i/n,top-h+(0 if i%2 else .45),z+.1))
    pts.append((x+w/2,top,z+.06)); WO.poly(pts,CLOTH)
    WO.poly([(x-.22,top-h*.3,z+.12),(x,top-h*.45,z+.12),(x+.22,top-h*.3,z+.12),(x,top-h*.15,z+.12)],GOLD)
def tower(x,z):
    box(ST,x,0,z,3.6,5.6,3,B,ch=.04,top=.9); box(ST,x,5.6,z,3.8,.3,3.2,C)
    for a in (-1,1):
        for b in (-1,1): beam(WO,(x+a*1.3,5.9,z+b*1.0),(x+a*1.3,7.5,z+b*1.0),.14,WOOD)
        beam(WO,(x-1.5,6.45,z+a*1.15),(x+1.5,6.45,z+a*1.15),.07,WOOD2)
    roof(ST,x,7.5,z,5,4.2,1.5,ridge=1.8,tiers=4); banner(x,z+1.55,5,1.3,3.2)
# Tường thành và hai tháp canh
WZ=-20.5
wall(-30,-13.6,WZ,3.8); wall(-10,-3.6,WZ,3.8); wall(3.6,10,WZ,3.8); wall(13.6,30,WZ,3.8)
tower(-11.8,WZ); tower(11.8,WZ)
# Cổng lầu: hai trụ, vòm cửa, cánh cửa gỗ đinh sắt, lầu hai tầng mái
for s in (-1,1): box(ST,s*2.7,0,WZ,2,5,2.6,B,ch=.03,top=.93)
box(ST,0,3.7,WZ,3.6,1.3,2.4,B); box(ST,0,5,WZ,7.8,.35,3,C)
for s in (-1,1):
    box(WO,s*.85,0,WZ+.7,1.68,3.7,.2,WOOD,ch=.01)
    for i in range(4):
        for j in range(3): box(WO,s*(.3+j*.55),.5+i*.85,WZ+.83,.12,.12,.08,GOLD)
    beam(ST,(s*1.75,0,WZ+1.15),(s*1.75,2.9,WZ+1.15),.2,C); beam(ST,(s*1.75,2.9,WZ+1.15),(s*.9,3.75,WZ+1.15),.2,C)
    banner(s*2.7,WZ+1.45,4.5,1.2,3.4)
beam(ST,(-.9,3.75,WZ+1.15),(.9,3.75,WZ+1.15),.2,C); box(ST,0,4.25,WZ+1.25,2.2,.55,.12,A)
box(WO,0,5.35,WZ,6,1.7,2,WOOD2,ch=.01)
for i in range(7): beam(WO,(-3+i,5.35,WZ+1.15),(-3+i,7.05,WZ+1.15),.11,WOOD)
roof(ST,0,7.0,WZ,9,4.4,1.3,ridge=5.6,tiers=4); box(WO,0,7.7,WZ,4.4,1.1,1.6,WOOD2,ch=.01); roof(ST,0,8.8,WZ,7.2,3.6,1.8,ridge=3.4,lift=.55)
box(WO,0,7.85,WZ+.85,1.2,.75,.1,GOLD)
# Nhà trong thành, chỉ thấy mái
for x,z,w in ((-21,-27,6),(-8,-29,5),(9,-28,6),(22,-26,5)):
    box(WO,x,0,z,w,4.4,4,WOOD2,ch=.01); roof(ST,x,4.4,z,w+1.8,5.6,1.8,ridge=w*.6,tiers=4)

# Hai tượng thú đá trên bệ. Trùng pillars của dang_gia
for x in (-5,5):
    z=-12.5; box(ST,x,0,z,1.6,.45,1.6,B); box(ST,x,.45,z,1.25,.55,1.25,A)
    box(ST,x,1,z-.1,.8,.65,1,C,ch=.3,top=.85); box(ST,x,1.6,z+.2,.7,.62,.66,C,ch=.35,top=.8)
    box(ST,x,1.7,z+.55,.4,.28,.22,A,ch=.3)
    for s in (-1,1):
        beam(ST,(x+s*.22,2.2,z+.12),(x+s*.38,2.6,z-.05),.09,B,.2); box(ST,x+s*.27,1,z+.45,.22,.6,.26,C); box(GL,x+s*.15,1.98,z+.54,.07,.05,.04,(1,.4,.15))
# Hai vạc lửa hai bên lối vào
for x in (-2.6,2.6):
    z=-14.5
    for i in range(3):
        a=math.pi/2+i*math.tau/3; beam(WO,(x+math.cos(a)*.5,0,z+math.sin(a)*.5),(x,.85,z),.07,IRON)
    WO.loft([ring(x,.75,z,.22,10),ring(x,1.0,z,.46,10),ring(x,1.18,z,.5,10)],IRON,jit=.06,rnd=R)
    for _ in range(7):
        a,d=R.uniform(0,6.28),R.uniform(0,.26); px,pz=x+math.cos(a)*d,z+math.sin(a)*d
        GL.loft([ring(px,1.15,pz,.13,5),ring(px,1.15+R.uniform(.25,.62),pz,.02,5)],(1,R.uniform(.38,.62),.1),rnd=R)
    light(x,1.7,z)
# Lối lát đá từ cổng vào sân
for i in range(26):
    for j in range(-2,3):
        if R.random()<.8: box(ST,j*.92+R.uniform(-.08,.08),0,-19.2+i*.5+R.uniform(-.04,.04),.84,.035,.44,R.choice((A,B,C)),ch=.08) if -19.2+i*.5<-6.5 else None
def barricade(x,z,w):
    """Cự mã: các cọc nhọn bắt chéo trên một thanh ngang."""
    beam(WO,(x-w/2,.5,z),(x+w/2,.5,z),.1,WOOD2)
    n=int(w/.55)
    for i in range(n+1):
        t=x-w/2+w*i/n
        for s in (-1,1): beam(WO,(t+R.uniform(-.06,.06),0,z-s*.42),(t,1.15,z+s*.38),.07,WOOD,.15)
# Trùng buildings của dang_gia
barricade(-9.5,-9.5,4.4); barricade(9.5,-9.5,4.4)
def chain_post(x,z):
    """Cột treo xích có móc."""
    box(ST,x,0,z,.6,.25,.6,B); beam(WO,(x,0,z),(x,2.6,z),.14,WOOD2); beam(WO,(x-.2,2.45,z),(x+1,2.45,z),.09,WOOD2); beam(WO,(x,1.9,z),(x+.55,2.45,z),.07,WOOD2)
    for cx in (x+.35,x+.9):
        y=2.35
        for k in range(R.randint(6,9)):
            box(WO,cx,y-.17,z,.12 if k%2 else .04,.17,.04 if k%2 else .12,IRON); y-=.15
        beam(WO,(cx,y,z),(cx+.14,y-.14,z),.035,IRON)
for x,z in ((-11,8.5),(11.5,9.5)): chain_post(x,z)
def dead(x,z,h,r=.3):
    """Cây khô vặn mình: thân gãy khúc và vài cành trụi."""
    p=(x,0,z); pts=[p]
    for i in range(3):
        p=(p[0]+R.uniform(-.35,.35),p[1]+h/3,p[2]+R.uniform(-.25,.25)); pts.append(p)
    for i in range(3): beam(WO,pts[i],pts[i+1],r*(1-i*.22),WOOD2,.75)
    for i in range(7):
        base=pts[R.randint(1,3)]; a=R.uniform(0,6.28); l=R.uniform(.7,1.7)
        mid=(base[0]+math.cos(a)*l*.7,base[1]+R.uniform(.2,.8),base[2]+math.sin(a)*l*.5)
        beam(WO,base,mid,r*.3,WOOD2,.6); beam(WO,mid,(mid[0]+math.cos(a+R.uniform(-1,1))*l*.6,mid[1]+R.uniform(.1,.6),mid[2]+R.uniform(-.4,.4)),r*.18,WOOD2,.1)
# Hai cây khô trong sân trùng pillars, còn lại ở ngoài
for x,z,h in ((-13.5,-3,3.4),(13.5,4,3)): dead(x,z,h)
for x,z in ((-19,-12),(19.5,-9),(-20,4),(20,10),(-19,16),(19,18),(-24,-4),(25,-18),(-23,-16)): dead(x,z,R.uniform(3,4.6),.34)
def rock(x,z,r,h,col=None):
    col=col or R.choice((A,B))
    rs=[[(x+math.cos(i*math.tau/8)*r*s*R.uniform(.75,1.2),h*y*R.uniform(.9,1.05),z+math.sin(i*math.tau/8)*r*s*R.uniform(.75,1.2)) for i in range(8)] for y,s in ((0,1),(.4,.85),(.75,.55),(1,.2))]
    ST.loft(rs,lambda i:tuple(v*(.78+.12*i) for v in col),jit=.14,rnd=R)
# Đá vụn quanh sân, cao cỡ 0.5 vì quái nhảy qua chừng đó; phía nam để thấp
for side in range(4):
    t=-H
    while t<H:
        o=H+R.uniform(.3,1.4); x,z={0:(t,-o),1:(t,o),2:(-o,t),3:(o,t)}[side]
        if not(side==0 and abs(t)<5): rock(x,z,R.uniform(.3,.7),R.uniform(.25,.6))
        t+=R.uniform(.9,2.2)
for x,z,r,h in ((-26,-10,4,8),(-29,-28,5,11),(27,-30,5,10),(29,-4,3.5,6),(-30,10,4,4),(30,14,4,4),(-24,22,2.5,2),(25,24,2.5,2)): rock(x,z,r,h)
# Cỏ khô
def tuft(x,z,k=1):
    for _ in range(R.randint(4,7)):
        a=R.uniform(0,6.28); h=R.uniform(.12,.34)*k; u,v=math.cos(a),math.sin(a); w=.028
        GR.poly([(x-v*w,0,z+u*w),(x+v*w,0,z-u*w),(x+u*h*.6,h,z+v*h*.6)],tuple(q*R.uniform(.7,1.2) for q in DRY))
for _ in range(330):
    t=R.uniform(-H+.2,H-.2); e=(H-.15-abs(R.gauss(0,1)))*R.choice((-1,1)); tuft(*((t,e) if R.random()<.5 else (e,t)),k=.8)
for _ in range(900):
    x,z=R.uniform(-34,34),R.uniform(-19,27)
    if max(abs(x),abs(z))>H+.6: tuft(x,z,1.3)
tag(ST,[('stone',A),('stone',B),('stone',C),('stone',buildings.TILE),('stone',buildings.TILE2),('stone',buildings.RIDGE),('wood',buildings.WOOD2)])
tag(WO,[('wood',WOOD),('wood',WOOD2),(None,GOLD),(None,IRON),(None,CLOTH)])
export_props(out,((ST,'stone'),(WO,'wood'),(GR,'grass'),(GL,'glow')),shade=(ST,WO),contact=True)

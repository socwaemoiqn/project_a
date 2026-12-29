"""Sơn môn Hằng Nhạc phái (son_mon và son_mon_chieu trong src/data/arenas.ts): sân lát đá, tường trắng mái ngói, chính điện và
hai dãy nhà ở phía ngoài, cổng tam quan, đỉnh đồng, sư tử đá, cột cờ, đèn đá, mộc nhân, thông và núi đá. Xuất props.glb và
shadow.jpg (bóng nắng bake sẵn). Mặt sàn dùng floor.py với cờ --son-mon. Tham số cuối: thư mục ra."""
import sys, os, math, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *
import buildings
from buildings import box, roof, house, pavilion, place
out=os.path.abspath(sys.argv[-1]); clear(); R=random.Random(17)
ST=Mesh(True); WO=Mesh(True); LE=Mesh(); GR=Mesh(); GL=Mesh()
H=16.5   # nửa cạnh sân, phải bằng halfSize của son_mon
A,B,C=buildings.STONE,buildings.STONE2,lin('#98ab9f')
WOOD,WOOD2,GOLD=buildings.WOOD,buildings.WOOD2,buildings.GOLD
BRONZE,CLOTH,MOSS=lin('#8a6a3a'),lin('#9e2f28'),lin('#5c8344')

def disc(m,x,y,z,r,h,col,n=10,top=1): m.loft([ring(x,y,z,r,n),ring(x,y+h,z,r*top,n)],col,jit=.06,rnd=R)

# Hai sư tử đá trên bệ, quay mặt vào lối đi
for x,z in ((-6,-12.5),(6,-12.5)):
    box(ST,x,0,z,1.5,.4,1.5,B); box(ST,x,.4,z,1.2,.5,1.2,A)
    box(ST,x,.9,z,.7,.6,.9,C,ch=.3,top=.85); box(ST,x,1.5,z+.2,.62,.55,.6,C,ch=.35,top=.8)
    for s in (-1,1): box(ST,x+s*.22,2.02,z+.1,.14,.18,.14,B,top=.4); box(ST,x+s*.25,.9,z+.45,.2,.25,.25,A)
# Đỉnh đồng ba chân giữa lối vào chính điện
x,z=0,-8.5
box(ST,x,0,z,2,.28,2,B,ch=.2)
for i in range(3):
    a=math.pi/2+i*math.tau/3; disc(WO,x+math.cos(a)*.6,.28,z+math.sin(a)*.6,.14,.45,BRONZE,6)
WO.loft([ring(x,.6,z,.55,12),ring(x,.85,z,.92,12),ring(x,1.3,z,.85,12),ring(x,1.45,z,.95,12)],BRONZE,jit=.07,rnd=R)
for s in (-1,1): box(WO,x+s*.92,1.35,z,.14,.45,.34,BRONZE)
disc(GL,x,1.46,z,.7,.04,(1,.55,.2),12)
# Cột cờ cao phía bắc
for x,z in ((-12.5,-7),(12.5,-7)):
    box(ST,x,0,z,.7,.35,.7,B,ch=.25); disc(WO,x,.35,z,.11,3.85,WOOD,8,.85); disc(WO,x,4.2,z,.16,.2,GOLD,8,.3)
    s=1 if x<0 else -1
    WO.poly([(x+s*.1,4.05,z),(x+s*1.15,3.95,z),(x+s*1.1,1.9,z),(x+s*.6,2.15,z),(x+s*.1,1.95,z)][::-s],CLOTH)
# Đèn đá phía nam
for x,z in ((-12.5,8),(12.5,8)):
    box(ST,x,0,z,.9,.2,.9,A); box(ST,x,.2,z,.34,.6,.34,B,ch=.25); box(ST,x,.8,z,.66,.12,.66,A)
    GL.loft([sq(x,.92,z,.4),sq(x,1.24,z,.4)],(1,.62,.25))
    for a in (-1,1):
        for b in (-1,1): box(ST,x+a*.22,.92,z+b*.22,.1,.32,.1,A)
    box(ST,x,1.24,z,.86,.16,.86,C,ch=.2,top=.5); box(ST,x,1.4,z,.22,.14,.22,B,top=.4)
# Mộc nhân luyện công
for x,z in ((-7.5,4),(7.5,4)):
    box(ST,x,0,z,1,.14,1,B,ch=.25); disc(WO,x,.14,z,.22,1.4,WOOD,10,.92); disc(WO,x,1.54,z,.27,.14,WOOD2,10,.7)
    for y,a in ((.62,.4),(.95,2.6),(1.18,4.6)):
        u,v=math.cos(a),math.sin(a); w=.06
        WO.loft([[(x+u*t-v*w,y+dy,z+v*t+u*w) for t,dy in ((0,0),(0,2*w))]+[(x+u*t+v*w,y+dy,z+v*t-u*w) for t,dy in ((0,2*w),(0,0))] for t in (.1,.62)],WOOD2)
# Tường sân: thân trắng, chân đá, nóc ngói; chừa lối giữa bốn cạnh cho quái chạy vào
for side in range(4):
    for lo,hi in ((-H-.5,-2.6),(2.6,H+.5)):
        c,l=(lo+hi)/2,hi-lo; o=H+.3
        px,pz={0:(c,-o),1:(c,o),2:(-o,c),3:(o,c)}[side]; size=lambda t:((l,t) if side<2 else (t,l))
        low=.45 if side==1 else 1   # tường nam thấp để không che người chơi
        box(ST,px,0,pz,size(.62)[0],.2*low,size(.62)[1],B,ch=0); box(ST,px,.2*low,pz,size(.44)[0],.7*low,size(.44)[1],buildings.WALL,ch=0)
        box(ST,px,.9*low,pz,size(.72)[0],.14,size(.72)[1],buildings.TILE,ch=0); box(ST,px,.9*low+.14,pz,size(.34)[0],.1,size(.34)[1],buildings.RIDGE,ch=0)
    for k in (-2.6,2.6):
        o=H+.3; px,pz={0:(k,-o),1:(k,o),2:(-o,k),3:(o,k)}[side]; h=.5 if side==1 else 1.25
        box(ST,px,0,pz,.8,h,.8,A,ch=.12); box(ST,px,h,pz,.95,.16,.95,C,ch=.2,top=.5)
# Cổng tam quan ngay ngoài lối bắc
for x in (-5,-2.4,2.4,5):
    h=4.2 if abs(x)<3 else 3.2
    box(ST,x,0,-18,.8,.4,.8,B); disc(WO,x,.4,-18,.24,h-.4,WOOD,10,.92)
box(WO,0,3.65,-18,5.4,.4,.4,WOOD2); box(WO,0,4.2,-18,5.6,.25,.5,WOOD); box(WO,0,3.0,-17.8,2.6,.6,.12,WOOD2); box(WO,0,3.1,-17.72,2.2,.4,.04,GOLD)
roof(ST,0,4.45,-18,6.6,2.4,1.2,ridge=3.4,tiers=4)
for s in (-1,1): box(WO,s*3.7,2.75,-18,3,.3,.32,WOOD2); roof(ST,s*3.9,3.15,-18,3.6,1.9,.8,ridge=1.6,tiers=3)
# Chính điện và hai dãy nhà
place(ST,GL,0,-25,0,house,12,6,3,5,base=1,two=True)
place(ST,GL,-22,-3,90,house,9,4,2.4,3); place(ST,GL,22,-3,-90,house,9,4,2.4,3)
place(ST,GL,-14,-22,0,pavilion,1.8,2.7); place(ST,GL,14,-22,0,pavilion,1.8,2.7)
# Thông và núi đá xa
NEEDLE=[lin(h) for h in ('#2f6b4a','#3a7a52','#285c44','#4a8a58')]
def pine(x,z,h):
    disc(WO,x,0,z,.16,h*.5,WOOD2,7,.7)
    for i in range(4):
        y=h*(.32+i*.17); r=h*(.3-.055*i)
        LE.loft([ring(x,y,z,r,9,i),ring(x,y+h*.2,z,r*.12,9,i)],R.choice(NEEDLE),jit=.1,rnd=R)
def crag(x,z,r,h):
    rs=[[(x+math.cos(i*math.tau/8)*r*s*R.uniform(.8,1.2),h*y,z+math.sin(i*math.tau/8)*r*s*R.uniform(.8,1.2)) for i in range(8)] for y,s in ((0,1),(.45,.75),(.8,.45),(1,.12))]
    ST.loft(rs,lambda i:MOSS if i>=3 else tuple(v*(.8+.12*i) for v in B),jit=.14,rnd=R)
for x,z in ((-10.5,-19.5),(10.5,-19.5),(-19,-13),(19,-13),(-19.5,8),(19.5,8),(-23,14),(23,13),(-20,-19),(20,-19),(-28,-8),(28,-9),(-27,4),(27,3),(-30,-24),(30,-23),(-18,20),(18,21)):
    pine(x+R.uniform(-.8,.8),z+R.uniform(-.8,.8),R.uniform(3,4.6))
for x,z,r,h in ((-12,-33,4,7),(12,-34,4.5,8),(-29,-18,3.5,6),(30,-16,3.5,5.5),(-33,6,4,4),(33,8,4,4.5),(-26,22,3,2),(26,23,3,2.2)): crag(x,z,r,h)
# Cỏ trong kẽ đá dọc chân tường và quanh chân vật
def tuft(x,z,k=1):
    c=R.choice(NEEDLE)
    for _ in range(R.randint(4,6)):
        a=R.uniform(0,6.28); h=R.uniform(.1,.28)*k; u,v=math.cos(a),math.sin(a); w=.028
        GR.poly([(x-v*w,0,z+u*w),(x+v*w,0,z-u*w),(x+u*h*.6,h,z+v*h*.6)],tuple(q*R.uniform(.9,1.4) for q in c))
for _ in range(240):
    t=R.uniform(-H+.2,H-.2); e=R.uniform(H-.45,H-.05)*R.choice((-1,1)); tuft(*((t,e) if R.random()<.5 else (e,t)),k=.7)
for px,pz,s in ((-6,-12.5,.75),(6,-12.5,.75),(0,-8.5,1),(-12.5,-7,.35),(12.5,-7,.35),(-12.5,8,.45),(12.5,8,.45),(-7.5,4,.5),(7.5,4,.5)):
    for _ in range(9):
        a,d=R.uniform(0,6.28),s+R.uniform(.02,.3); tuft(px+math.cos(a)*d,pz+math.sin(a)*d,.55)
for _ in range(700):
    x,z=R.uniform(-36,36),R.uniform(-32,27)
    if max(abs(x),abs(z))>H+1: tuft(x,z,1.3)
tag(ST,[('stone',A),('stone',B),('stone',C),('stone',buildings.TILE),('stone',buildings.TILE2),('stone',buildings.RIDGE),('leaf',MOSS),('wood',WOOD),('wood',WOOD2),('plaster',buildings.WALL),(None,GOLD)])
tag(WO,[('wood',WOOD),('wood',WOOD2),(None,GOLD),(None,BRONZE),(None,CLOTH)])
export_props(out,((ST,'stone'),(WO,'wood'),(LE,'leaves'),(GR,'grass'),(GL,'glow')),shade=(ST,WO,LE,GL),contact=True)

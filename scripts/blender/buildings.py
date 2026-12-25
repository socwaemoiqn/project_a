"""Nhà cửa quanh sân: chính điện, hai dãy nhà bên, đình nghỉ và lầu chuông. Mỗi toà dựng quay mặt về +z rồi xoay vào chỗ.
props.py gọi tới. Dời hoặc đổi cỡ một toà thì sửa cả buildings của hau_son trong src/data/arenas.ts, vì quái vòng qua theo số ở đó."""
import math, random
from common import *
R=random.Random(11)
STONE,STONE2=lin('#7f978a'),lin('#66807a'); WOOD,WOOD2=lin('#7a3d2c'),lin('#58301f'); WALL=lin('#b9b08f'); TILE,TILE2=lin('#3f6166'),lin('#2f4a52'); RIDGE=lin('#54787a'); GOLD=lin('#b08d45'); PAPER=(1,.66,.32)
def box(m,x,y,z,w,h,d,col,ch=.03,top=1): m.loft([sq(x,y,z,w,d,ch),sq(x,y+h,z,w*top,d*top,ch)],col,jit=.05,rnd=R)
def roof(m,x,y,z,w,d,h,ridge=None,lift=.45,tiers=5):
    """Mái cong bốn phía, góc hất lên. w, d là mép mái; ridge là chiều dài nóc (None: mái chóp)."""
    rw=ridge or .3; rd=.3; nx,nz=max(6,round(w/.42)),max(6,round(d/.42)); rs=[]
    side=lambda a,b,n:[(a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n) for i in range(n)]
    c=[(.5,-.5),(.5,.5),(-.5,.5),(-.5,-.5)]
    unit=side(c[0],c[1],nz)+side(c[1],c[2],nx)+side(c[2],c[3],nz)+side(c[3],c[0],nx)
    for i in range(tiers+1):
        s=i/tiers; a,b=w+(rw-w)*s,d+(rd-d)*s
        rs.append([(x+u*a,y+h*s**1.45+lift*(1-s)**2*(min(abs(u),abs(v))*2)**5,z+v*b) for u,v in unit])
    under=[(x+(p[0]-x)*.97,p[1]-.16,z+(p[2]-z)*.97) for p in rs[0]]; n=len(unit)
    for j in range(n):
        k=(j+1)%n; m.poly([under[j],rs[0][j],rs[0][k],under[k]],WOOD2)
        for i in range(tiers):
            q=R.uniform(.92,1.08)*(1 if j%2 else .78); base=TILE if (i+j//2)%5 else TILE2
            m.poly([rs[i][j],rs[i+1][j],rs[i+1][k],rs[i][k]],tuple(v*q for v in base))
    if ridge:
        box(m,x,y+h-.06,z,ridge+.3,.3,.3,RIDGE)
        for s in (-1,1): box(m,x+s*(ridge/2+.1),y+h+.2,z,.34,.34,.3,RIDGE,top=.5)
    else: box(m,x,y+h-.1,z,.36,.3,.36,RIDGE); box(m,x,y+h+.2,z,.22,.4,.22,GOLD,ch=.2,top=.3)
def steps(m,x,z,w,h):
    n=max(2,round(h/.2))
    for i in range(n): box(m,x,0,z+.32*(n-i-.5),w,h*(i+1)/(n+1),.34,STONE)
def lattice(m,g,x,y,z,w,h):
    """Cửa giấy sáng đèn sau khung gỗ, nằm trên mặt trước của tường."""
    g.poly([(x-w/2,y,z),(x-w/2,y+h,z),(x+w/2,y+h,z),(x+w/2,y,z)][::-1],PAPER)
    for i in range(4): box(m,x-w/2+w*i/3,y,z+.03,.07,h,.06,WOOD2)
    for t in (0,.33,.66,1): box(m,x,y+h*t-.03,z+.03,w,.07,.06,WOOD2)
def house(m,g,w,d,h,bays,base=.5,two=False,ridge=None):
    """Nhà gian: nền đá, cột son, cửa sáng đèn. two: mái hai tầng."""
    box(m,0,0,0,w+1.6,base,d+1.6,STONE,ch=.02); box(m,0,base-.05,0,w+1.3,.1,d+1.3,STONE2,ch=.02); steps(m,0,(d+1.6)/2,min(3.2,w*.4),base)
    box(m,0,base,-.35,w-.5,h,d-1.2,WALL,ch=.01); f=-.35+(d-1.2)/2+.01
    for i in range(bays+1):
        x=-w/2+w*i/bays
        for z in (d/2,-d/2): m.loft([ring(x,base,z,.17,8),ring(x,base+h,z,.15,8)],WOOD,jit=.05,rnd=R); box(m,x,base,z,.46,.14,.46,STONE2,ch=.2)
    for i in range(bays):
        x=-w/2+w*(i+.5)/bays; lattice(m,g,x,base+(.1 if i==bays//2 else .75),f,w/bays*.62,h*.72-(0 if i==bays//2 else .55))
    box(m,0,base+h-.32,d/2,w+.3,.32,.24,WOOD); box(m,0,base+h-.32,-d/2,w+.3,.32,.24,WOOD)
    y=base+h
    if two:
        roof(m,0,y,0,w+2.6,d+2.6,1.5,ridge=w*.75,tiers=4); box(m,0,y+.7,0,w*.72,1.5,d*.62,WALL,ch=.01)
        for i in range(5): box(m,-w*.36+w*.72*i/4,y+.7,d*.31+.03,.16,1.5,.12,WOOD)
        y+=2.1; roof(m,0,y,0,w*.72+2.2,d*.62+2.2,1.9,ridge=w*.42,lift=.55)
    else: roof(m,0,y,0,w+2,d+2,1.9,ridge=ridge or w*.62)
    if two: box(m,0,base+h-.95,d/2+.2,1.9,.62,.1,WOOD2); box(m,0,base+h-.85,d/2+.26,1.6,.42,.04,GOLD)
def pavilion(m,g,r,h,bell=False,base=.5):
    """Đình bốn cột để trống. bell: thêm chuông đồng treo ở giữa, đế cao hơn."""
    box(m,0,0,0,r*2+1.2,base,r*2+1.2,STONE,ch=.08); steps(m,0,r+.6,1.8,base)
    for a in (-1,1):
        for b in (-1,1): m.loft([ring(a*r*.85,base,b*r*.85,.15,8),ring(a*r*.85,base+h,b*r*.85,.13,8)],WOOD,jit=.05,rnd=R)
    for s in (-1,1):
        box(m,0,base+h-.25,s*r*.85,r*2,.25,.18,WOOD); box(m,s*r*.85,base+h-.25,0,.18,.25,r*2,WOOD)
        box(m,s*r*.85,base+.5,0,.1,.1,r*1.7,WOOD)
    box(m,0,base+.5,-r*.85,r*1.7,.1,.1,WOOD)
    if bell: m.loft([ring(0,base+.7,0,.62,10),ring(0,base+.85,0,.55,10),ring(0,base+1.7,0,.46,10),ring(0,base+2.0,0,.2,10)],GOLD,jit=.06,rnd=R)
    else: box(m,0,base,0,.5,.55,.5,STONE2,ch=.2); box(m,0,base+.55,0,1.3,.12,1.3,STONE,ch=.25)
    roof(m,0,base+h,0,r*2+1.8,r*2+1.8,1.7,lift=.5)
def place(target,glow,x,z,deg,fn,*a,**k):
    m,g=Mesh(True),Mesh(); fn(m,g,*a,**k); c,s=math.cos(math.radians(deg)),math.sin(math.radians(deg))
    for src,dst in ((m,target),(g,glow)):
        n=len(dst.v); dst.v+=[(u*c-v*s+x,u*s+v*c-z,y) for u,v,y in src.v]; dst.f+=[tuple(n+i for i in f) for f in src.f]; dst.c+=src.c
# (x, z, góc xoay, rộng, sâu) để rừng trúc và cỏ chừa chỗ
LOTS=[(0,-21.7,0,13,9),(-21.4,-6,90,10,8),(21.4,-6,-90,10,8),(-13.2,-21.3,0,7,7),(13.2,-21.3,0,7,7)]
def build(ST,GL):
    place(ST,GL,0,-21.7,0,house,10,5,2.7,5,base=.8,two=True)
    place(ST,GL,-21.4,-6,90,house,8,4,2.3,3); place(ST,GL,21.4,-6,-90,house,8,4,2.3,3)
    place(ST,GL,-13.2,-21.3,0,pavilion,1.7,3,bell=True,base=1.1); place(ST,GL,13.2,-21.3,0,pavilion,1.9,2.5)
def is_free(x,z,pad=0):
    for a,b,deg,w,d in LOTS:
        if deg: w,d=d,w
        if abs(x-a)<w/2+pad and abs(z-b)<d/2+pad: return False
    return True

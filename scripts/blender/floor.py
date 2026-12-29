"""Dựng mặt sàn đá thật rồi chụp thẳng từ trên xuống thành texture. Tham số: tile (ô sàn lặp được) hoặc medallion (trận đồ), thư mục ra, cỡ ảnh, số mẫu.
Dùng cho sân Hậu sơn: phiến đá ngọc, rêu, cỏ và lá rụng nằm theo kẽ đá.
Thêm cờ --son-mon trước tham số đầu thì ra sân Sơn môn: đá xám ấm, ít rêu, không lá rụng."""
import bpy, sys, os, math, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *
MODE=sys.argv[-4]; out,size,samples=os.path.abspath(sys.argv[-3]),int(sys.argv[-2]),int(sys.argv[-1]); clear(); R=random.Random(11)
GATE='--son-mon' in sys.argv
T=11; H=5.5 if MODE=='tile' else 3.3; S=Mesh(); G=Mesh()
K=3*H; G.poly([(-K,0,K),(K,0,K),(K,0,-K),(-K,0,-K)], lin('#4a4a40' if GATE else '#2f4a33'))
shades=['#4a665c','#435e55','#506c61','#475f5a','#546a5c','#5b6b55','#66705a']
if GATE: shades=['#8b897c','#807f74','#959184','#86857a','#9a9588','#7d7b70','#8f8b7d']
def slab(p,col,h):
    """Phiến đá lồi có mép vát. p theo (x,z)."""
    cx=sum(a for a,_ in p)/len(p); cz=sum(b for _,b in p)/len(p)
    def inset(d): 
        q=[]
        for a,b in p:
            l=math.hypot(a-cx,b-cz); k=max(.2,1-d/l); q.append((cx+(a-cx)*k,cz+(b-cz)*k))
        return q
    tx,tz=R.uniform(-.018,.018),R.uniform(-.018,.018)
    r=lambda d,y:[(a,y+(a-cx)*tx+(b-cz)*tz,b) for a,b in inset(d)]
    S.loft([r(.045,0),r(.05,h-.05),r(.11,h)],col)
def split(p):
    """Chẻ phiến đá bằng một đường nứt qua gần tâm."""
    cx=sum(a for a,_ in p)/len(p)+R.uniform(-.2,.2); cz=sum(b for _,b in p)/len(p)+R.uniform(-.2,.2); t=R.uniform(0,math.pi)
    nx,nz=math.cos(t),math.sin(t); A,B=[],[]
    for i,a in enumerate(p):
        b=p[(i+1)%len(p)]; da=(a[0]-cx)*nx+(a[1]-cz)*nz; db=(b[0]-cx)*nx+(b[1]-cz)*nz
        (A if da>=0 else B).append(a)
        if da*db<0:
            k=da/(da-db); q=(a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k); A.append(q); B.append(q)
    return [q for q in (A,B) if len(q)>2]
if MODE=='tile':
    EDGES=[]; z=-H
    for d in (1.9,1.6,2.2,1.9,1.6,1.8):
        ws=[]
        while sum(ws)<T-3: ws.append(R.uniform(1.6,2.7))
        ws.append(T-sum(ws)); x=-H+R.uniform(0,2.5)
        for w in ws:
            e=.05; p=[(x+R.uniform(0,e),z+d-R.uniform(0,e)),(x+w-R.uniform(0,e),z+d-R.uniform(0,e)),(x+w-R.uniform(0,e),z+R.uniform(0,e)),(x+R.uniform(0,e),z+R.uniform(0,e))]
            parts=[p]
            if R.random()<.26: parts=split(p)
            for q in parts:
                EDGES+=[(q[i-1],q[i]) for i in range(len(q))]   # để rải rêu, cỏ đúng kẽ đá
                state=R.getstate(); c=lin(R.choice(shades),R.uniform(.9,1.08)); h=R.uniform(.12,.2); mark=R.getstate()
                for ox in (-T,0,T):      # vẽ lại ở ô bên cạnh để mép nối liền
                    for oz in (-T,0,T):
                        R.setstate(mark); slab([(u+ox,v+oz) for u,v in q],c,h)
            x+=w
        z+=d
def medallion():
    # Trận đồ giữa sân
    DARK,LIGHT=lin('#2b433d'),lin('#6d8a7c')
    def disc(r,y,c,n=96): S.loft([ring(0,.0,0,r,n)[::-1],ring(0,y-.03,0,r,n)[::-1],ring(0,y,0,r-.04,n)[::-1]],c)
    disc(3.3,.24,lin('#4f6b60')); disc(3.05,.245,DARK); disc(2.95,.27,lin('#48645a')); disc(1.75,.275,DARK); disc(1.67,.29,lin('#4d695e'))
    for i in range(8):
        t=-math.pi/2-i*math.tau/8; bits=[7,6,5,4,0,1,2,3][i]   # cùng thứ tự với TRIGRAMS của game
        for k in range(3):
            rr=2.1+k*.27
            for u0,u1 in ([(-.5,.5)] if bits>>(2-k)&1 else [(-.5,-.09),(.09,.5)]):
                f=lambda u,v:(math.cos(t)*v-math.sin(t)*u,math.sin(t)*v+math.cos(t)*u)
                q=[f(u0,rr),f(u0,rr+.15),f(u1,rr+.15),f(u1,rr)]
                S.poly([(a,.285,b) for a,b in q],DARK)
    r=1.1; disc(r+.1,.30,DARK)
    half=[(math.cos(a)*r,math.sin(a)*r) for a in [math.pi/2+math.pi*i/40 for i in range(41)]]
    s1=[(math.cos(a)*r/2,-r/2+math.sin(a)*r/2) for a in [-math.pi/2+math.pi*i/24 for i in range(1,24)]]
    s2=[(math.cos(a)*r/2,r/2+math.sin(a)*r/2) for a in [-math.pi/2-math.pi*i/24 for i in range(1,24)]]
    S.poly([(-a,.31,-b) for a,b in (half+s1+s2)][::-1],LIGHT)
    for zc,c in ((r/2,DARK),(-r/2,LIGHT)): S.poly(ring(0,.32,zc,.15,20)[::-1],c)
if MODE!='tile': medallion()
# Rêu, cỏ kẽ đá và lá trúc rụng, để mặt sân bớt đều và bớt phẳng. Dùng dãy số riêng nên phiến đá ở trên không đổi chỗ
Q=random.Random(23); P=Mesh()
MOSSES=[lin(h) for h in ('#4f7d34','#628f3a','#3f6a30')]; BLADES=[lin(h) for h in ('#6fa344','#86b552','#558a3a')]; FALLEN=[lin(h) for h in ('#b3a04e','#8f9a48','#a9783c')]
def place(draw):
    if MODE=='tile':
        (a,b),(c,d)=Q.choice(EDGES); k=Q.random()
        x,z=(a+(c-a)*k+H)%T-H,(b+(d-b)*k+H)%T-H; st=Q.getstate()
        for ox in (-T,0,T):
            for oz in (-T,0,T):
                if abs(x+ox)<H+1 and abs(z+oz)<H+1: Q.setstate(st); draw(x+ox,z+oz)
    else:
        a=Q.uniform(0,math.tau); r=Q.uniform(3.0,3.3); draw(math.cos(a)*r,math.sin(a)*r)   # chỉ quanh vành trận đồ, giữ quẻ rõ
def blob(x,z,r,col,y,n=9): P.poly([(x+math.cos(i*math.tau/n)*r*Q.uniform(.55,1.3),y,z-math.sin(i*math.tau/n)*r*Q.uniform(.55,1.3)) for i in range(n)],col)
def mossy(x,z):   # một đám rêu gồm nhiều đốm chồng nhau
    c=Q.choice(MOSSES)
    for _ in range(9): blob(x+Q.gauss(0,.13),z+Q.gauss(0,.11),Q.uniform(.05,.16),tuple(v*Q.uniform(.8,1.15) for v in c),.31+Q.uniform(0,.01),7)
def blades(x,z):
    c=Q.choice(BLADES)
    for _ in range(9):
        a=Q.uniform(0,6.28); l=Q.uniform(.1,.24); w=.024; u,v=math.cos(a),math.sin(a)
        P.poly([(x-v*w,.33,z+u*w),(x+v*w,.33,z-u*w),(x+u*l,.35,z+v*l)],tuple(q*Q.uniform(.85,1.15) for q in c))
def leaf(x,z):
    a=Q.uniform(0,6.28); l=Q.uniform(.12,.2); u,v=math.cos(a),math.sin(a)
    P.poly([(x-u*l,.34,z-v*l),(x+v*l*.28,.34,z-u*l*.28),(x+u*l,.34,z+v*l),(x-v*l*.28,.34,z+u*l*.28)][::-1],Q.choice(FALLEN))
for draw,n in ((mossy,(6 if GATE else 24) if MODE=='tile' else 16),(blades,34 if MODE=='tile' else 18),(leaf,0 if GATE else 14 if MODE=='tile' else 8)):
    for _ in range(n): place(draw)
P.make('cover',material('cover',.12,None,T if MODE=='tile' else 0))
S.make('slabs',material('stone',.16,lin('#4a7038'),T if MODE=='tile' else 0)); G.make('soil',material('soil',.25,None,T if MODE=='tile' else 0))
render_floor(out,MODE,H,size,samples)

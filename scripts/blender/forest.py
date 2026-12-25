"""Rừng gần thôn nhà (rung_thon trong src/data/arenas.ts): cây cổ thụ, đá, thân cây đổ, bụi rậm quanh trảng, nền cỏ và nền đá cổ.
Tham số: props <thư mục ra> xuất props.glb và shadow.jpg; tile hoặc medallion <thư mục ra> <cỡ ảnh> <số mẫu> chụp mặt sàn."""
import sys, os, math, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *
ARGS=sys.argv[sys.argv.index('--')+1:]; MODE=ARGS[0]; out=os.path.abspath(ARGS[1]); clear(); R=random.Random(17)
H=16.5   # nửa cạnh sân, phải bằng halfSize của rung_thon
# Vật cản, chép đúng pillars và buildings của rung_thon
TREES=((-4.5,-14,1.5,5.2),(9.5,-14.2,1.3,4.6))
ROCKS=((-10,-5.5,2,1.5),(6.5,-8,1.5,1.1),(12.5,2.5,1.9,1.6),(-6,9.5,1.6,1.2),(4.5,12,1.4,1))
LOGS=((-11.8,3.2,1,4.6),(8.6,7.4,4.8,1))
BARK=[lin(h) for h in ('#6b4f38','#5a4230','#7a5d42')]; STONE=[lin(h) for h in ('#7d8a78','#8f9a86','#68756a')]; MOSS=lin('#5f8a3c')
LEAF=[lin(h) for h in ('#4c7d34','#3d6b2f','#64943c','#77a045','#87a03e')]; AUTUMN=[lin(h) for h in ('#b0803a','#9a5f30','#c29a48')]
GRASS=[lin(h) for h in ('#587f38','#496f32','#6c9342','#3f6430')]; DIRT=[lin(h) for h in ('#575636','#5f5a3a','#50502f')]
def floor(size,samples):
    T=11; h=T/2 if MODE=='tile' else 3.4; G=Mesh(); D=Mesh(); K=3*h
    D.poly([(-K,0,K),(K,0,K),(K,0,-K),(-K,0,-K)],lin('#54613a'))
    def wrap(x,z,draw):   # vẽ lại ở ô bên cạnh để mép nối liền
        st=R.getstate()
        for ox in (-T,0,T):
            for oz in (-T,0,T):
                if abs(x+ox)<h+1.2 and abs(z+oz)<h+1.2: R.setstate(st); draw(x+ox,z+oz)
    def patch(x,z,r,col,y,n=9): G.poly([(x+math.cos(i*math.tau/n)*r*R.uniform(.75,1.2),y,z-math.sin(i*math.tau/n)*r*R.uniform(.75,1.2)) for i in range(n)],col)
    def blades(x,z):
        c=R.choice(GRASS); k=R.uniform(.5,.78)
        for _ in range(6):
            a=R.uniform(0,6.28); l=R.uniform(.1,.26); w=.022; u,v=math.cos(a),math.sin(a); y=R.uniform(.03,.07)
            G.poly([(x-v*w,y,z+u*w),(x+v*w,y,z-u*w),(x+u*l,y+.02,z+v*l)],tuple(q*k*R.uniform(.85,1.15) for q in c))
    items=[(lambda x,z:patch(x,z,R.uniform(.25,.7),R.choice(DIRT),.004+R.uniform(0,.003),14),34),
           (blades,2300),(lambda x,z:patch(x,z,R.uniform(.03,.07),R.choice(STONE),.075,6),60),
           (lambda x,z:patch(x,z,R.uniform(.035,.06),R.choice(AUTUMN),.08,5),60)]
    if MODE=='tile':
        for draw,n in items:
            for _ in range(n): plain(wrap,draw,h)
    else:
        for _ in range(1700): blades(R.uniform(-h,h),R.uniform(-h,h))
        # Nền đá cổ: ba vòng phiến đá đã nứt và lệch, cỏ mọc giữa các khe
        for r0,r1,n in ((0,.95,1),(1.05,2.05,9),(2.15,3.3,15)):
            for i in range(n):
                if n>1 and R.random()<.14: continue
                a0,a1=(i+.03)*math.tau/n,(i+.97)*math.tau/n; m=5 if n>1 else 18; q=lambda r,a:(math.cos(a)*r*R.uniform(.985,1.01),math.sin(a)*r*R.uniform(.985,1.01))
                p=[q(r1,a0+(a1-a0)*k/m) for k in range(m+1)]+([q(r0,a1+(a0-a1)*k/m) for k in range(m+1)] if n>1 else [])
                cx=sum(a for a,_ in p)/len(p); cz=sum(b for _,b in p)/len(p); g=R.uniform(.55,.75); c=tuple(v*g for v in R.choice(STONE))
                rr=lambda k,y:[(cx+(a-cx)*k,y,cz+(b-cz)*k) for a,b in p][::-1]
                G.poly(rr(1,.10),tuple(v*.45 for v in c)); G.poly(rr(.95,.12),c)
        for _ in range(130):
            a,r=R.uniform(0,6.28),R.choice((1,2.1,3.3,R.uniform(0,3.3)))+R.gauss(0,.05); x,z=math.cos(a)*r,math.sin(a)*r
            patch(x,z,R.uniform(.05,.16),MOSS,.13+R.uniform(0,.01),7)
    G.make('cover',material('cover',.12,None,T if MODE=='tile' else 0)); D.make('soil',material('soil',.3,lin('#4a6a30'),T if MODE=='tile' else 0))
    render_floor(out,MODE,h,size,samples)
def plain(wrap,draw,h): wrap(R.uniform(-h,h),R.uniform(-h,h),draw)
if MODE!='props': floor(int(ARGS[2]),int(ARGS[3])); sys.exit()

ST=Mesh(True); WO=Mesh(True); CA=Mesh(); LE=Mesh(); GR=Mesh()
def rock(x,z,r,h,sides=8):
    ph=R.uniform(0,6); col=R.choice(STONE); j=[R.uniform(.82,1.12) for _ in range(sides)]; ox,oz=R.uniform(-.12,.12)*r,R.uniform(-.12,.12)*r
    rs=[[(x+ox*y+math.cos(ph+i*math.tau/sides)*r*s*j[i]*R.uniform(.94,1.06),h*y*R.uniform(.93,1.04),z+oz*y+math.sin(ph+i*math.tau/sides)*r*s*j[i]*R.uniform(.94,1.06)) for i in range(sides)] for y,s in ((0,1),(.35,1),(.72,.76),(.95,.42),(1,.18))]
    ST.loft(rs,lambda i:MOSS if i>=3 else tuple(v*(.82+.1*i) for v in col),jit=.1,rnd=R)
def blob(x,y,z,r,col,m=CA):
    """Một tán lá tròn: tối ở dưới, sáng ở đỉnh."""
    n=7; ph=R.uniform(0,6); rs=[]
    for t in (-.75,0,.6,.94):
        rs.append([(x+math.cos(ph+i*math.tau/n)*r*math.sqrt(1-t*t)*R.uniform(.85,1.15),y+r*t*.8,z+math.sin(ph+i*math.tau/n)*r*math.sqrt(1-t*t)*R.uniform(.85,1.15)) for i in range(n)])
    m.poly(rs[0],tuple(v*.4 for v in col)); m.loft(rs,lambda i:tuple(v*(.5+.24*i) for v in col),jit=.12,rnd=R)
    for _ in range(int(r*10)):
        a,t=R.uniform(0,6.28),R.uniform(-.5,.95); k=r*math.sqrt(1-t*t)*1.04; cx,cy,cz=x+math.cos(a)*k,y+r*t*.82,z+math.sin(a)*k; b=a+R.uniform(-.7,.7); L=R.uniform(.2,.4); u,v=math.cos(b),math.sin(b); w=.1
        LE.poly([(cx,cy,cz),(cx+u*L*.5-v*w,cy-.03,cz+v*L*.5+u*w),(cx+u*L,cy-.14,cz+v*L),(cx+u*L*.5+v*w,cy-.03,cz+v*L*.5-u*w)],tuple(q*(.7+.4*t+.3) for q in R.choice(LEAF)))
def tree(x,z,r,h,crown,col=None):
    """r là bán kính gốc, h là chiều cao thân, crown là bán kính cả tán."""
    a,ln=R.uniform(0,6.28),R.uniform(.02,.09)*h; bark=R.choice(BARK); col=col or R.choice(LEAF[:4]); n=8; f=[R.uniform(.75,1.25) for _ in range(n)]
    pos=lambda t:(x+math.cos(a)*ln*t*t,h*t,z+math.sin(a)*ln*t*t); rs=[]
    for t,k in ((0,1),(.06,.8),(.18,.62),(.5,.5),(.8,.42),(1,.3)):
        px,py,pz=pos(t); rs.append([(px+math.cos(i*math.tau/n)*r*k*(1+(f[i]-1)*(1-t)),py,pz+math.sin(i*math.tau/n)*r*k*(1+(f[i]-1)*(1-t))) for i in range(n)])
    WO.loft(rs,lambda i:tuple(v*(.8+.08*i) for v in bark),jit=.14,rnd=R)
    px,py,pz=pos(1); blob(px,py+crown*.35,pz,crown*.68,col)
    for i in range(4):
        b=i*math.tau/4+R.uniform(-.4,.4); blob(px+math.cos(b)*crown*.55,py+R.uniform(-.1,.3)*crown,pz+math.sin(b)*crown*.55,crown*R.uniform(.4,.55),tuple(v*R.uniform(.85,1.15) for v in col))
def bush(x,z,r):
    for _ in range(3): blob(x+R.uniform(-.5,.5)*r,r*.4,z+R.uniform(-.5,.5)*r,r*R.uniform(.5,.75),R.choice(LEAF[:3]))
def tuft(x,z,k=1):
    c=R.choice(GRASS)
    for _ in range(R.randint(4,7)):
        b=R.uniform(0,6.28); h=R.uniform(.14,.36)*k; u,v=math.cos(b),math.sin(b); w=.035
        GR.poly([(x-v*w,0,z+u*w),(x+v*w,0,z-u*w),(x+u*h*.6,h,z+v*h*.6)],tuple(q*R.uniform(.85,1.3) for q in c))
def log(x,z,w,d):
    """Thân cây đổ nằm dọc cạnh dài, hai đầu lộ vân gỗ."""
    L,r=max(w,d),min(w,d)/2; along=w>d; n=9; p=lambda t,a,k:((x+t,r*.92+math.sin(a)*r*k,z+math.cos(a)*r*k) if along else (x-math.cos(a)*r*k,r*.92+math.sin(a)*r*k,z+t))
    rs=[[p(-L/2+L*i/6,j*math.tau/n,R.uniform(.88,1)*(1-.12*i/6)) for j in range(n)] for i in range(7)]; bark=R.choice(BARK); wood=lin('#b08a58')
    for i in range(6):
        for j in range(n):
            m=(j+1)%n; top=math.sin((j+.5)*math.tau/n)>.75 and R.random()<.6
            WO.poly([rs[i][j],rs[i+1][j],rs[i+1][m],rs[i][m]][::-1],tuple(v*R.uniform(.85,1.12) for v in (MOSS if top else bark)))
    WO.poly(rs[0],wood); WO.poly(rs[-1][::-1],wood)
for x,z,s,h in TREES: tree(x,z,s*.52,h,2.3); rock(x+s*.55,z+.3,.28,.3)
for x,z,s,h in ROCKS: rock(x,z,s*.53,h); rock(x+s*.5,z+s*.42,s*.17,h*.25); rock(x-s*.52,z+s*.36,s*.13,h*.2)
for l in LOGS: log(*l)
# Bờ trảng: đá thấp và bụi rậm xen nhau, cao cỡ 0.5 vì quái nhảy qua chừng đó
for side in range(4):
    t=-H-.2
    while t<H+.2:
        o=H+.3+R.uniform(0,.12); px,pz={0:(t,-o),1:(t,o),2:(-o,t),3:(o,t)}[side]
        if R.random()<.58: rock(px,pz,R.uniform(.34,.5),R.uniform(.34,.55),7)
        else: bush(px,pz,R.uniform(.42,.56))
        t+=R.uniform(.62,.86)
# Rừng quanh trảng: bắc và hai bên cao, phía nam gần camera chỉ có bụi và đá thấp để không che sân
done=[]
def free(x,z,gap):
    if any((x-a)**2+(z-b)**2<gap*gap for a,b in done): return False
    done.append((x,z)); return True
for _ in range(1500):
    x,z=R.uniform(-36,36),R.uniform(-34,15)
    if max(abs(x),-z)<H+2.4 or not free(x,z,4.1): continue
    near=max(abs(x),-z)<H+5; tree(x,z,R.uniform(.28,.42),R.uniform(2.6,3.4) if near else R.uniform(3.4,5),R.uniform(1.5,1.9) if near else R.uniform(1.9,2.6),R.choice(AUTUMN) if R.random()<.07 else None)
for _ in range(400):
    x,z=R.uniform(-34,34),R.uniform(-32,27)
    if max(abs(x),abs(z))<H+1.5 or not free(x,z,1.9): continue
    if R.random()<.6: bush(x,z,R.uniform(.5,.95))
    else: rock(x,z,R.uniform(.4,.95),R.uniform(.35,.95))
for _ in range(1500):
    x,z=R.uniform(-36,36),R.uniform(-32,27)
    if max(abs(x),abs(z))>H+.7: tuft(x,z,1.3)
for _ in range(260):   # cỏ cao trong trảng, dày hơn ở gần bờ
    x,z=(max(-H+.3,min(H-.3,R.gauss(0,11))) for _ in 'xz')
    if math.hypot(x,z)>3.7: tuft(x,z,.8)
for _ in range(90):   # viền nền đá cổ
    a=R.uniform(0,6.28); tuft(math.cos(a)*3.42,math.sin(a)*3.42,.6)
for x,z,w,d in [(x,z,s,s) for x,z,s,_ in TREES+ROCKS]+list(LOGS):
    for _ in range(12):
        a=R.uniform(0,6.28); tuft(x+math.cos(a)*(w/2+.12)*1.1,z+math.sin(a)*(d/2+.12)*1.1,.8)
export_props(out,((ST,'stone'),(WO,'wood'),(CA,'canopy'),(LE,'leaves'),(GR,'grass')),shade=(ST,WO,CA,LE))

"""Rừng gần thôn nhà (rung_thon trong src/data/arenas.ts): cây cổ thụ, đá, thân cây đổ, bụi rậm quanh trảng, nền cỏ và nền đá cổ.
Bờ trảng lượn ra ngoài và góc bo bằng cỏ thấp; ô đi lại vẫn vuông (va chạm ở arenas.ts).
Tham số: props <thư mục ra> xuất props.glb và shadow.jpg; tile hoặc medallion <thư mục ra> <cỡ ảnh> <số mẫu> chụp mặt sàn."""
import sys, os, math, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *
from nature import *
ARGS=sys.argv[sys.argv.index('--')+1:]; MODE=ARGS[0]; out=os.path.abspath(ARGS[1]); clear()
H=16.5   # nửa cạnh sân, phải bằng halfSize của rung_thon
# Vật cản, chép đúng pillars và buildings của rung_thon
TREES=((-4.5,-14,1.5,5.2),(9.5,-14.2,1.3,4.6))
ROCKS=((-10,-5.5,2,1.5),(6.5,-8,1.5,1.1),(12.5,2.5,1.9,1.6),(-6,9.5,1.6,1.2),(4.5,12,1.4,1))
LOGS=((-11.8,3.2,1,4.6),(8.6,7.4,4.8,1))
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

for x,z,s,h in TREES: tree(x,z,s*.52,h,2.3); rock(x+s*.55,z+.3,.28,.3)
for x,z,s,h in ROCKS: rock(x,z,s*.53,h); rock(x+s*.5,z+s*.42,s*.17,h*.25); rock(x-s*.52,z+s*.36,s*.13,h*.2)
for l in LOGS: log(*l)
# Bờ trảng: đá thấp và bụi rậm xen nhau, cao cỡ 0.5 vì quái nhảy qua chừng đó. Hàng đá lượn ra ngoài (tối đa 1.5) và thỉnh
# thoảng hở một đám cỏ, để sân bớt vuông. Chỉ lượn ra ngoài, vì ô đi lại vẫn vuông và đá lấn vào thì đi xuyên qua được
def wave(t,side): return max(0,min(1,.45+.45*math.sin(t*.37+side*2.1)+.3*math.sin(t*.83+side*4.7)))
def place(side,t,o): return {0:(t,-o),1:(t,o),2:(-o,t),3:(o,t)}[side]
for side in range(4):
    t=-H-.2
    while t<H+.2:
        o=H+.3+1.5*wave(t,side)+R.uniform(-.05,.2); px,pz=place(side,t,o)
        k=R.random()
        if k<.5:
            r=R.uniform(.28,.6); rock(px,pz,r,r*R.uniform(.85,1.15),7)
            if R.random()<.35: rock(px+R.uniform(-.5,.5),pz+R.uniform(-.5,.5),r*.45,r*.4,6)
        elif k<.9: bush(px,pz,R.uniform(.38,.62))
        for _ in range(int(3+(o-H)*9)): tuft(*place(side,t+R.uniform(-.45,.45),R.uniform(H+.05,o)),R.uniform(.75,1.25))
        t+=R.uniform(.55,.95)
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
# Bụi cỏ cao tới gối trong trảng, rạp xuống khi có người đi qua. Đặt sau cùng để cây, đá ở trên không đổi chỗ
for cx,cz,r in ((-8,1.2,1.5),(-12.3,-9.3,1.7),(1.6,-10.2,1.6),(10.6,-3.6,1.6),(6.2,3.2,1.3),(-11,9.8,1.7),(-1.2,9.2,1.5),(11.8,11.4,1.8),(-6,-9.8,1.3)):
    for _ in range(int(r*r*62)):
        a,d=R.uniform(0,6.28),r*math.sqrt(R.random()); reed(cx+math.cos(a)*d,cz+math.sin(a)*d*.8,1.2-.4*d/r)
# Cỏ thấp và hoa dại dày thêm ở viền trảng và chân đá, chừa giữa sân cho dễ đánh. Đặt sau cùng để mọi thứ trên không đổi chỗ
FLOWERS=[lin(h) for h in ('#d8d3b0','#d9b84a','#c98a9a','#a9a4cf')]
def flower(x,z):
    tuft(x,z,.45); c=R.choice(FLOWERS)
    for _ in range(R.randint(4,7)):
        u,v,y,r=x+R.uniform(-.22,.22),z+R.uniform(-.22,.22),R.uniform(.11,.2),R.uniform(.05,.072)
        GR.poly([(u+math.cos(i*math.tau/5)*r,y,v-math.sin(i*math.tau/5)*r) for i in range(5)],c)
def edge(depth):
    t,e=R.uniform(-H+.2,H-.2),(H-.15-abs(R.gauss(0,depth)))*R.choice((-1,1))
    return (t,e) if R.random()<.5 else (e,t)
for _ in range(520): tuft(*edge(.9),R.uniform(.55,.85))
for _ in range(70): flower(*edge(.8))
for x,z,s,_ in ROCKS:
    for i in range(20):
        a,d=R.uniform(0,6.28),s/2+R.uniform(.12,.6)
        (flower if i<3 else lambda u,v:tuft(u,v,.65))(x+math.cos(a)*d,z+math.sin(a)*d)
# Cỏ thấp lấn vào trong theo từng đợt và bo tròn bốn góc. Cỏ thấp đi xuyên được nên ô đi lại không đổi
for side in range(4):
    for _ in range(330):
        t=R.uniform(-H,H); tuft(*place(side,t,H-R.random()*1.3*wave(t*1.7,side+.5)),R.uniform(.5,.85))
CORNER=3.6
for sx in (-1,1):
    for sz in (-1,1):
        for i in range(240):
            u,v=R.uniform(0,CORNER),R.uniform(0,CORNER)   # u, v: khoảng cách vào tâm cung, tính từ hai cạnh
            if math.hypot(CORNER-u,CORNER-v)<CORNER*.93: continue
            x,z=sx*(H-u),sz*(H-v)
            (flower if i%17==0 else lambda a,b:tuft(a,b,R.uniform(.7,1)))(x,z)
tag(ST,[('stone',s) for s in STONE]+[('grass',MOSS)]); tag(WO,[('wood',b) for b in BARK]+[('grass',MOSS)]); tag(CA,'leaf')
export_props(out,((ST,'stone'),(WO,'wood'),(CA,'canopy'),(LE,'leaves'),(GR,'grass')),shade=(ST,WO,CA,LE),contact=True)

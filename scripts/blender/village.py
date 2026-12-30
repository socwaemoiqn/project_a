"""Thôn nhà Vương Lâm (thon_que trong src/data/arenas.ts), theo bố cục: quảng trường ở giữa, nhà cha ở tây bắc, chợ và lò rèn phía đông,
truyền tống trận giữa quảng trường, động phủ bế quan phía tây, cổng đá phong ấn ở đông bắc, ruộng và ao ở tây nam, xóm nhỏ ở đông nam, cổng thôn phía bắc.
Cỏ hoa viền đường, sen trên ao và bóng chân vật.
Tham số như forest.py: props <thư mục ra>; tile hoặc medallion <thư mục ra> <cỡ ảnh> <số mẫu>."""
import sys, os, math, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *
from nature import *
ARGS=sys.argv[sys.argv.index('--')+1:]; MODE=ARGS[0]; out=os.path.abspath(ARGS[1]); clear(); R.seed(23)
H=32       # nửa cạnh sân, phải bằng halfSize của thon_que
PLAZA=8    # phải bằng medallionRadius của thon_que
GATE=2.6   # nửa bề rộng lối đi qua cổng thôn
# Nhà cửa: (x, z, rộng, sâu, góc xoay). Va chạm ở buildings của thon_que là hình chữ nhật thẳng bao quanh từng món
HOME=(-18.5,-18.5,8.6,4.8,4); HOUSES=((8.6,14,6,4.2,-7),(20.5,10.5,6.6,4.2,5),(11.5,25.5,6,4.2,6),(24.5,24,6.2,4.2,-6)); SHEDS=((29,15.5,3.2,2.6,0),(18.6,28.6,2.8,2.4,4))
STALLS=((9.5,-21.5,0,'#d9cba6'),(17.6,-20,6,'#d9cba6'),(13.6,-12.4,-6,'#b8604a'),(18.4,-5.6,5,'#cfc7a8')); FORGE=(26,-15.5); HERB=(27.4,-6)
PORTAL=(0,0); CAVE=(-21.5,-1.2); TREE=(5.6,-5.6); ARCH=(24.5,-28.2); STACKS=((-28.2,22.5,1.25),(-25,26.6,1.4),(-28.6,29,1.15)); PONDZ=(14,20.4); BRIDGE=-19
# Trụ của trận: (x, z, cao). Phải trùng các trụ trong pillars của thon_que. Trụ phía nam thấp để không che nhân vật
PILLARS=tuple((round(math.cos(a)*4.4,2),round(math.sin(a)*4.4,2),1.0 if math.sin(a)>.3 else 3.8 if math.sin(a)<-.5 else 2.3) for a in (math.pi/8+i*math.tau/8 for i in range(8)))
BEDS=((-26,6,6.4,5),(-16.4,7,6.4,5),(-7.2,17.6,5.4,5.4),(-15.6,27,5.6,5),(-8.2,27,5.6,5))
YARD=(-28.6,-8.4,-24,-6.2)   # rào quanh nhà cha: x0, x1, z0, z1
c=lambda h,k=1.0:lin(h,k)
STRAW=[c(h) for h in ('#c9a24e','#b88f42','#d8b562','#a97f38')]; MUD=c('#cfae7c'); BAMBOO=[c(h) for h in ('#b9a04e','#a68c42','#c8b062')]; TIMBER=[c(h) for h in ('#7a5434','#694628','#8a6240')]
EARTH=[c(h) for h in ('#b8965f','#c2a069','#ab8a56')]; SOIL=c('#6e4c30'); GREEN=[c(h) for h in ('#6f9a3e','#7ca848','#5f8a36','#88b254')]; GREY=[c(h) for h in ('#8d948c','#9ba29a','#7b837c')]; JADE=(.25,1,.62)
def patch(m,x,z,r,col,y,n=9,k=(.75,1.2)): m.poly([(x+math.cos(i*math.tau/n)*r*R.uniform(*k),y,z-math.sin(i*math.tau/n)*r*R.uniform(*k)) for i in range(n)],col)
def floor(size,samples):
    """tile: bãi cỏ. medallion: quảng trường lát đá theo vòng, cỏ mọc ở khe."""
    T=11; h=T/2 if MODE=='tile' else PLAZA+.05; G=Mesh(); D=Mesh(); K=3*h
    D.poly([(-K,0,K),(K,0,K),(K,0,-K),(-K,0,-K)],c('#5f7f38'))
    def blades(x,z):
        g=R.choice(GREEN); k=R.uniform(.62,.95)
        for _ in range(6):
            a=R.uniform(0,6.28); l=R.uniform(.1,.26); w=.022; u,v=math.cos(a),math.sin(a); y=R.uniform(.03,.07)
            G.poly([(x-v*w,y,z+u*w),(x+v*w,y,z-u*w),(x+u*l,y+.02,z+v*l)],tuple(q*k*R.uniform(.88,1.12) for q in g))
    if MODE=='tile':
        for draw,n in ((lambda x,z:patch(G,x,z,R.uniform(.3,.9),tuple(q*R.uniform(.7,.95) for q in R.choice(GREEN)),.004+R.uniform(0,.003),14),44),(blades,2300),(lambda x,z:patch(G,x,z,R.uniform(.03,.06),R.choice(GREY),.075,6),30)):
            for _ in range(n):
                x,z=R.uniform(-h,h),R.uniform(-h,h); st=R.getstate()   # vẽ lại ở ô bên cạnh để mép nối liền
                for ox in (-T,0,T):
                    for oz in (-T,0,T):
                        if abs(x+ox)<h+1.2 and abs(z+oz)<h+1.2: R.setstate(st); draw(x+ox,z+oz)
    else:
        rings=[0,.8]+[.8+i*.93 for i in range(1,8)]+[PLAZA-.04]
        for r0,r1 in zip(rings,rings[1:]):
            edge=r1>PLAZA-.1; n=1 if r0==0 else max(6,round(r0*math.tau/(1.25 if edge else 1.05))); ph=R.uniform(0,6)
            cuts=[ph+(i+(0 if edge or n==1 else R.uniform(-.2,.2)))*math.tau/n for i in range(n)]
            for i in range(n):
                a0,a1=cuts[i],cuts[(i+1)%n]+(math.tau if i==n-1 else 0); m=5 if n>1 else 16
                q=lambda r,a:(math.cos(a)*r,math.sin(a)*r)
                p=[q(r1,a0+(a1-a0)*k/m) for k in range(m+1)]+([q(r0,a1+(a0-a1)*k/m) for k in range(m+1)] if n>1 else [])
                cx=sum(a for a,_ in p)/len(p); cz=sum(b for _,b in p)/len(p); g=R.uniform(.62,.85)*(1.08 if edge else 1); col=tuple(v*g for v in R.choice(GREY))
                w=max(.55,r1-r0); rr=lambda d,y:[(cx+(a-cx)*(1-d/w),y,cz+(b-cz)*(1-d/w)) for a,b in p][::-1]
                G.poly(rr(.05,.10),tuple(v*.45 for v in col)); G.poly(rr(.1,.12),col)
        for _ in range(520):
            a,r=R.uniform(0,6.28),R.choice(rings[2:])+R.gauss(0,.05); patch(G,math.cos(a)*r,math.sin(a)*r,R.uniform(.05,.16),R.choice(GREEN),.13+R.uniform(0,.01),7)
    G.make('cover',material('cover',.10,None,T if MODE=='tile' else 0)); D.make('soil',material('soil',.2,None,T if MODE=='tile' else 0))
    render_floor(out,MODE,h,size,samples)
if MODE!='props': floor(int(ARGS[2]),int(ARGS[3])); sys.exit()

HO=Mesh(True); GL=Mesh(); PA=Mesh(); WA=Mesh(); MASK=Mesh()
def worn(x,z,r,k=(.86,1.14)):
    """Vệt đất trên cỏ, ghi vào path.jpg. Ba vòng sáng dần vào trong, shader trộn cỏ với đất theo độ sáng đó nên mép đường mềm."""
    for i,(w,v) in enumerate(((1.3,.22),(1.08,.5),(.84,1))): patch(MASK,x,z,r*w,(v,v,v),.01*(i+1),13,k)
LIGHTS=[]
def light(x,y,z):
    """Mốc LIGHT_: game đặt quầng sáng và đèn thật ở đây."""
    o=bpy.data.objects.new(f'LIGHT_{len(LIGHTS)}',None); o.location=(x,-z,y); bpy.context.collection.objects.link(o); LIGHTS.append(o)
def box(m,x,y,z,w,h,d,col,ch=.03,top=1): m.loft([sq(x,y,z,w,d,ch),sq(x,y+h,z,w*top,d*top,ch)],col,jit=.05,rnd=R)
def beam(m,a,b,r,col):
    """Thanh gỗ hoặc tre vuông nối hai điểm bất kỳ."""
    dx,dy,dz=(b[i]-a[i] for i in range(3)); L=math.sqrt(dx*dx+dy*dy+dz*dz) or 1; dx,dy,dz=dx/L,dy/L,dz/L
    ux,uz=(-dz,dx) if abs(dy)<.95 else (1,0); s=math.hypot(ux,uz) or 1; ux,uz=ux/s,uz/s; vx,vy,vz=dy*uz,dz*ux-dx*uz,-dy*ux
    q=lambda p:[(p[0]+(ux*i+vx*j)*r,p[1]+vy*j*r,p[2]+(uz*i+vz*j)*r) for i,j in ((1,1),(-1,1),(-1,-1),(1,-1))]; A,B=q(a),q(b); k=R.uniform(.88,1.1); cc=tuple(v*k for v in col)
    for i in range(4):
        j=(i+1)%4; f=[A[i],B[i],B[j],A[j]]; n=(ux*(i in(3,0))-ux*(i in(1,2)),0,0)
        m.poly(f,cc); m.poly(f[::-1],cc)
    m.poly(B,cc); m.poly(B[::-1],cc); m.poly(A,cc); m.poly(A[::-1],cc)
def gable(m,x,y,z,w,d,h,cols=STRAW,layers=5,sticks=True):
    """Mái tranh hai dốc, nóc chạy theo x. Mỗi lớp rạ phủ lên lớp dưới, mép dưới so le."""
    hw,hd=w/2,d/2; under=tuple(v*.45 for v in cols[1])
    for s in (-1,1):
        P=lambda u,t,up=0:(x+u,y+h*(1-t)+up,z+s*hd*t)   # t: 0 ở nóc, 1 ở mép
        for i in range(layers):
            t1=(layers-i)/layers; t0=max(0,t1-1/layers-.05); n=max(8,round(w/.24)); up=.05+.045*i
            for j in range(n):
                a,b=-hw+w*j/n,-hw+w*(j+1)/n; e=t1+R.uniform(.0,.055); k=R.uniform(.84,1.08); col=tuple(v*k for v in R.choice(cols))
                f=[P(a,t0,up),P(a,e,up),P(b,e+R.uniform(-.02,.02),up),P(b,t0,up)]; m.poly(f if s>0 else f[::-1],col)
                g=[P(a,e,up),P(a,e,up-.1),P(b,e,up-.1),P(b,e,up)]; m.poly(g if s>0 else g[::-1],tuple(v*.55 for v in col))
        f=[P(-hw,0),P(-hw,1),P(hw,1),P(hw,0)]; m.poly(f[::-1] if s>0 else f,under)
    for e in (-1,1):   # bề dày rạ ở hai đầu hồi
        q=[(x+e*hw,y+h+.27,z),(x+e*hw,y+.05,z+hd),(x+e*hw,y-.12,z+hd*.98),(x+e*hw,y+h-.06,z),(x+e*hw,y-.12,z-hd*.98),(x+e*hw,y+.05,z-hd)]
        for f in ([q[0],q[1],q[2],q[3]],[q[0],q[3],q[4],q[5]]): m.poly(f,tuple(v*.75 for v in cols[1])); m.poly(f[::-1],tuple(v*.75 for v in cols[1]))
    beam(m,(x-hw-.1,y+h+.3,z),(x+hw+.1,y+h+.3,z),.09,TIMBER[1])
    if sticks:
        for i in range(max(3,round(w/1.3))):
            u=x-hw+w*(i+.5)/max(3,round(w/1.3))
            for s in (-1,1): beam(m,(u,y+h+.52,z-s*.22),(u,y+h-.02,z+s*.5),.045,TIMBER[2])
def hut(m,g,w,d,h=2.1,porch=0):
    """Nhà vách đất khung gỗ, chân đá, cửa chính lệch giữa hai cửa sổ có chấn song."""
    box(m,0,0,0,w+.3,.5,d+.3,GREY[2],ch=.02); f=d/2; box(m,0,.4,0,w,h,d,MUD,ch=.005)
    for i in range(round(w/.55)):   # đá kè chân tường mặt trước
        box(m,-w/2+w*(i+.5)/round(w/.55),R.uniform(-.02,.04),f+.12,.5,R.uniform(.36,.48),.14,R.choice(GREY),ch=.15)
    top=.4+h
    for s in (-1,1):
        for z in (f,-f): box(m,s*w/2,.1,z,.24,top,.24,TIMBER[0],ch=.1)
        # Vách đầu hồi hình tam giác và khung gỗ của nó
        t=[(s*(w/2-.02),top,f),(s*(w/2-.02),top,-f),(s*(w/2-.02),top+d*.36,0)]; m.poly(t if s>0 else t[::-1],MUD); beam(m,(s*w/2,top,0),(s*w/2,top+d*.34,0),.09,TIMBER[1]); beam(m,(s*w/2,top,-f),(s*w/2,top,f),.1,TIMBER[0])
    beam(m,(-w/2,top-.05,f+.02),(w/2,top-.05,f+.02),.1,TIMBER[0]); beam(m,(-w/2,.62,f+.02),(w/2,.62,f+.02),.07,TIMBER[1])
    dx=w*.06; box(m,dx,.4,f+.02,1.2,1.75,.06,c('#3a281a')); box(m,dx-.33,.42,f+.07,.56,1.66,.05,TIMBER[1]); 
    for e in (-1,1): box(m,dx+e*.66,.4,f+.05,.14,1.85,.14,TIMBER[0])
    box(m,dx,2.2,f+.05,1.5,.14,.16,TIMBER[0]); box(m,dx,0,f+.42,1.5,.2,.7,GREY[1],ch=.06); box(m,dx,0,f+.3,1.3,.38,.4,GREY[0],ch=.06)
    for wx in (-w*.3,w*.34):
        g.poly([(wx-.42,1.2,f+.03),(wx+.42,1.2,f+.03),(wx+.42,1.95,f+.03),(wx-.42,1.95,f+.03)],(.95,.6,.26))
        for i in range(5): box(m,wx-.36+i*.18,1.18,f+.06,.05,.8,.05,TIMBER[1])
        for y in (1.12,1.95): box(m,wx,y,f+.07,1.05,.1,.1,TIMBER[0])
    gable(m,0,top-.12,0,w+1.1,d+1.5,d*.42+.25)
    if porch:   # chái chứa củi bên trái
        x=-w/2-1; gable(m,x,1.35,.3,2.1,2.6,.55,layers=3,sticks=False)
        for s in (-1,1): box(m,x+s*.85,0,1.4,.13,1.5,.13,TIMBER[0],ch=.1)
        for row in range(3):
            for i in range(5-row): log(m,x-.66+i*.33+row*.16,.18+row*.29,.5,.16,1.3)
def log(m,x,y,z,r,L):
    cc=R.choice(TIMBER); p=[[(x+math.cos(k*math.tau/7)*r,y+math.sin(k*math.tau/7)*r,z+s*L/2) for k in range(7)] for s in (-1,1)]
    for k in range(7): j=(k+1)%7; m.poly([p[1][k],p[0][k],p[0][j],p[1][j]][::-1],cc)
    m.poly(p[1],c('#d2ab6e')); m.poly(p[0][::-1],c('#d2ab6e'))
def barrel(m,x,z,r=.3,h=.7,col=None): m.loft([ring(x,0,z,r*.85,9),ring(x,h*.5,z,r,9),ring(x,h,z,r*.85,9)],col or R.choice(TIMBER),jit=.1,rnd=R); m.poly(ring(x,h+.01,z,r*.7,9)[::-1],c('#3a281a'))
def crate(m,x,z,s=.6,y=0): box(m,x,y,z,s,s*.8,s,TIMBER[2],ch=.02); box(m,x,y+s*.8,z,s*1.06,.05,s*1.06,TIMBER[0],ch=.02)
def place(x,z,deg,fn,*a,**k):
    m,g=Mesh(True),Mesh(); fn(m,g,*a,**k); q,s=math.cos(math.radians(deg)),math.sin(math.radians(deg))
    for src,dst in ((m,HO),(g,GL)):
        n=len(dst.v); dst.v+=[(u*q-v*s+x,u*s+v*q-z,y) for u,v,y in src.v]; dst.f+=[tuple(n+i for i in f) for f in src.f]; dst.c+=src.c
def stall(m,g,col):
    for a in (-1,1):
        for b in (-1,1): beam(m,(a*1.3,0,b*.95),(a*1.3,2.15 if b>0 else 2.45,b*.95),.06,TIMBER[0])
    n=8; Y=lambda u,v:2.3-.15*v-.22*(1-u*u)*(1-v*v)+.05; cc=c(col)
    for i in range(n):
        for j in range(4):
            u0,u1,v0,v1=-1+2*i/n,-1+2*(i+1)/n,-1+j/2,-1+(j+1)/2; f=[(u*1.45,Y(u,v),v*1.1) for u,v in ((u0,v0),(u0,v1),(u1,v1),(u1,v0))]; k=.92+.08*(i%2); cw=tuple(v*k for v in cc); m.poly(f,cw); m.poly(f[::-1],tuple(v*.6 for v in cw))
    box(m,0,0,.35,2.3,.85,.75,TIMBER[1],ch=.02); box(m,0,.85,.35,2.5,.08,.95,TIMBER[2],ch=.02)
    for i in range(6): r=R.uniform(.1,.17); x=-1+i*.4; m.loft([ring(x,.93,.35+R.uniform(-.2,.2),r,7),ring(x,.93+r,.35,r*.6,7)],R.choice([c('#a8552f'),c('#c9a24e'),c('#6f9a3e'),c('#b9a58a')]),jit=.1,rnd=R)
    crate(m,1.65,-.3,.55); barrel(m,-1.7,.2,.27,.6)
def forge(m,g):
    for a in (-1,1):
        for b in (-1,1): box(m,a*2,0,b*1.6,.22,2.6 if b>0 else 2.6,.22,TIMBER[0],ch=.1)
    gable(m,0,2.5,0,5,4.2,1.3,cols=TIMBER,layers=4,sticks=False)
    box(m,1,0,-.7,1.6,1.1,1.3,GREY[2],ch=.12); m.loft([ring(1,1.1,-.7,.7,10),ring(1,1.7,-.7,.5,10),ring(1,2.1,-.7,.28,10),ring(1,4.6,-.7,.26,10)],GREY[0],jit=.08,rnd=R)
    g.poly([(.6,.35,-.03),(1.4,.35,-.03),(1.4,.8,-.03),(1,1.02,-.03),(.6,.8,-.03)],(1,.42,.1)); box(m,-.8,0,.3,.6,.42,.45,TIMBER[1]); box(m,-.8,.42,.3,.34,.2,.3,c('#4a5056')); box(m,-.8,.62,.3,1,.16,.36,c('#626a70'),ch=.1); barrel(m,-1.6,-1,.36,.8); crate(m,1.9,1.2,.6)
def herb(m,g):
    hut(m,g,3.2,3,1.9); 
    for i in range(6): x=-1.45+i*.36; beam(m,(x,2.1,1.72),(x,1.72,1.74),.07,R.choice(GREEN))
    for x in (-1.9,-1.4,1.7): barrel(m,x,2.05,.24,.45,c('#a8653c'))
def shed(m,g,w,d): box(m,0,0,0,w-.4,1.7,d-.4,TIMBER[1],ch=.01); [box(m,-w/2+.3+i*.4,0,d/2-.18,.05,1.7,.06,TIMBER[0]) for i in range(int((w-.4)/.4)+1)]; gable(m,0,1.6,0,w+.3,d+.5,.8,cols=TIMBER,layers=3,sticks=False)
place(*HOME[:2],HOME[4],hut,*HOME[2:4],2.3,porch=1)
for x,z,w,d,a in HOUSES: place(x,z,a,hut,w,d); barrel(HO,x+w*.42,z+d/2+.7); crate(HO,x-w*.4,z+d/2+.75,.6)
for x,z,w,d,a in SHEDS: place(x,z,a,shed,w,d)
for x,z,a,col in STALLS: place(x,z,a,stall,col)
place(*FORGE,0,forge); place(*HERB,0,herb)
def pole(x,z,h,r=.07): WO.loft([ring(x,0,z,r,6),ring(x+R.uniform(-.03,.03),h,z,r*.9,6)],R.choice(BAMBOO),jit=.08,rnd=R)
def fence(a,b,h=1.05,tight=.3):
    """Rào tre: cọc to cách quãng, nan nhỏ đứng sát nhau, hai thanh ngang."""
    L=math.hypot(b[0]-a[0],b[1]-a[1]); at=lambda t:(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t); n=max(1,round(L/2.4)); k=max(1,round(L/tight))
    for i in range(n+1): pole(*at(i/n),h*1.18,.09)
    for i in range(k): x,z=at((i+.5)/k); beam(WO,(x,.03,z),(x,h*R.uniform(.86,1),z),.035,R.choice(BAMBOO))
    for y in (.3,.76): beam(WO,(*(p:=at(0)),)[:1]+(h*y,)+(p[1],),(at(1)[0],h*y,at(1)[1]),.045,BAMBOO[1])
o=H+.3
for a,b in (((-o,-o),(-GATE-2.6,-o)),((GATE+2.6,-o),(o,-o)),((-o,-o),(-o,o)),((o,-o),(o,o)),((-o,o),(o,o))): fence(a,b,1.25)
x0,x1,z0,z1=YARD
for a,b in (((x0,z0),(x1,z0)),((x0,z0),(x0,z1)),((x0,z1),(x1,z1)),((x1,z0),(x1,-16)),((x1,-11.6),(x1,z1))): fence(a,b,.9)   # chừa cửa ở phía đông
for a,b in (((-29.4,3),(-13,3)),((-4.2,14.4),(-4.2,20.6)),((-4.6,24),(-4.6,30))): fence(a,b,.7,.8)
# Cổng thôn ba gian, mái tranh, bốn đèn lồng đỏ
def lantern(x,y,z): GL.loft([ring(x,y,z,.13,9),ring(x,y+.14,z,.24,9),ring(x,y+.42,z,.24,9),ring(x,y+.56,z,.13,9)],lambda i:(1,.2+.05*i,.09)); box(WO,x,y+.56,z,.06,.3,.06,TIMBER[1])
for s in (-1,1):
    for x,h in ((GATE,3.7),(GATE+2.5,2.7)): box(WO,s*x,0,-o,.4,h,.4,TIMBER[0],ch=.12); box(WO,s*x,0,-o,.62,.35,.62,GREY[0],ch=.12)
    box(WO,s*(GATE+1.25),.2,-o,2.1,1,.12,TIMBER[1]); box(WO,s*(GATE+1.25),2.35,-o,2.6,.2,.22,TIMBER[0]); gable(HO,s*(GATE+1.5),2.6,-o,3,2,.7,layers=3,sticks=False)
    lantern(s*(GATE+.45),1.75,-o+.45); lantern(s*(GATE+2.2),1.75,-o+.45); light(s*(GATE+1.3),2,-o+.6)
# Cột đèn lồng giấy ở đầu cầu, ngã đường và sân nhà cha. Cột có va chạm ở pillars của thon_que
for x,z,s in ((-16.8,12.4,-1),(-21.2,22,1),(-10.4,-2.5,1),(10.4,2.5,-1),(-2.7,-18.4,1),(-14.6,-11.2,-1),(15.6,-9.4,1),(17.6,20.3,-1)):
    box(WO,x,0,z,.34,.24,.34,GREY[0],ch=.15); box(WO,x,0,z,.14,2.5,.14,TIMBER[0],ch=.1); beam(WO,(x-s*.12,2.36,z),(x+s*.62,2.36,z),.045,TIMBER[1]); beam(WO,(x,2.02,z),(x+s*.3,2.34,z),.03,TIMBER[1])
    u=x+s*.5; GL.loft([ring(u,1.5+y,z,r,10) for y,r in ((0,.12),(.1,.21),(.27,.25),(.44,.21),(.54,.12))],lambda i:(1,.3+.07*(i%2),.05)); beam(WO,(u,2.03,z),(u,2.36,z),.02,TIMBER[1]); box(WO,u,1.44,z,.2,.07,.2,TIMBER[1],ch=.2); box(WO,u,2.03,z,.2,.06,.2,TIMBER[1],ch=.2); light(u,1.78,z)
box(WO,0,3.3,-o,GATE*2+.9,.24,.28,TIMBER[0]); box(WO,0,2.72,-o+.05,2,.56,.1,TIMBER[1]); box(WO,0,2.8,-o+.12,1.7,.4,.04,c('#c9a552')); gable(HO,0,3.65,-o,GATE*2+1.6,2.5,1,layers=4,sticks=False)
# Quảng trường: đài truyền tống trận ở giữa (PORTAL trong src/data/story.ts) và cây cổ thụ. Trận đồ, tinh thể giữa và cột sáng vẽ ở
# TeleportArray. Mặt đài thấp sát đất vì người chơi đi trên đó. Trụ nằm trong nhóm house, để trụ che nhân vật thì bóng người hiện xuyên qua.
x,z=PORTAL
BRONZE=[c(h) for h in ('#8a6a38','#9c7b44')]; SPIRIT=(.22,.7,1); PALE=(.5,.9,1)
def annulus(m,r0,r1,y,n,cols,gap=.94,rot=0):
    """Một vòng phiến đá ghép, nằm ngang."""
    for i in range(n):
        a0=rot+i*math.tau/n; a1=a0+math.tau/n*gap; k=R.uniform(.82,1.08); col=tuple(v*k for v in R.choice(cols))
        m.poly([(x+math.cos(a)*r,y,z-math.sin(a)*r) for r,a in ((r0,a0),(r1,a0),(r1,(a0+a1)/2),(r1,a1),(r0,a1),(r0,(a0+a1)/2))],col)
DEEP=[c(h) for h in ('#454f58','#4d5862')]; FLAG=[c(h) for h in ('#5c6670','#66707a','#555f69')]
annulus(PA,0,4.95,.012,8,[c('#2f353a')],1,math.pi/8)
annulus(PA,4.15,4.8,.03,24,[GREY[2],GREY[0]])
annulus(PA,2.6,4.05,.026,18,FLAG,.96,.1)
annulus(PA,1.1,2.5,.03,12,DEEP,.97)
annulus(PA,0,1.0,.034,8,FLAG,1)
def band(m,px,y,pz,r,col,h=.07):
    """Đai phù văn quanh trụ."""
    m.loft([ring(px,y,pz,r,8,math.pi/8),ring(px,y+h,pz,r,8,math.pi/8)],col,cap=False)
def crystal(px,y,pz,r,h,col):
    low=ring(px,y,pz,.02,6); mid=ring(px,y+h*.4,pz,r,6); top=ring(px,y+h,pz,.02,6)
    GL.loft([low,mid,top],lambda i:tuple(v*(.8+.3*i) for v in col))
for px,pz,h in PILLARS:
    HO.loft([ring(px,0,pz,.62,8,math.pi/8),ring(px,.22,pz,.58,8,math.pi/8)],GREY[2],jit=.1,rnd=R)
    HO.loft([ring(px,.22,pz,.5,8,math.pi/8),ring(px,.36,pz,.44,8,math.pi/8)],GREY[0],jit=.1,rnd=R)
    n=max(2,round(h/.55)); base=.36
    for i in range(n):   # thân trụ ghép từng khúc đá, thon dần lên
        r0=.4-.1*i/n; r1=.4-.1*(i+1)/n; y0=base+h*i/n; k=R.uniform(.85,1.12); col=tuple(v*k for v in R.choice(GREY))
        HO.loft([ring(px,y0+.02,pz,r0,8,math.pi/8+R.uniform(-.05,.05)),ring(px,y0+h/n-.02,pz,r1,8,math.pi/8+R.uniform(-.05,.05))],col,jit=.08,rnd=R)
    for q in (.3,.72):
        r=.4-.1*q+.025; band(HO,px,base+h*q-.11,pz,r+.02,GREY[2],.11); band(GL,px,base+h*q,pz,r,SPIRIT,.055)
    top=base+h
    HO.loft([ring(px,top,pz,.32,8,math.pi/8),ring(px,top+.2,pz,.52,8,math.pi/8)],GREY[0],jit=.08,rnd=R)
    HO.loft([ring(px,top+.2,pz,.54,8,math.pi/8),ring(px,top+.36,pz,.22,8,math.pi/8)],BRONZE[0],jit=.1,rnd=R)
    crystal(px,top+.5,pz,.24,.8 if h>2 else .6,SPIRIT if px*x>=0 else PALE)
for i in range(8):   # linh thạch nhỏ cắm giữa các trụ
    a=i*math.tau/8; crystal(x+math.cos(a)*4.5,.05,z+math.sin(a)*4.5,.11,.5,SPIRIT)
def ancient(x,z):
    """Cây cổ thụ: rễ nổi, thân nghiêng, ba cành lớn, tán thành nhiều cụm trên cao."""
    for i in range(8): a=i*math.tau/8+R.uniform(-.2,.2); L=R.uniform(1.2,1.9); WO.loft([ring(x+math.cos(a)*.4,-.05,z+math.sin(a)*.4,.34,6),ring(x+math.cos(a)*.35,.75,z+math.sin(a)*.35,.16,6)],BARK[0],jit=.1,rnd=R); beam(WO,(x+math.cos(a)*.4,.3,z+math.sin(a)*.4),(x+math.cos(a)*L,.0,z+math.sin(a)*L),.13,BARK[2])
    pts=((0,0,0,.95),(.05,.7,0,.68),(.2,1.7,-.1,.55),(.05,2.8,-.25,.48),(-.1,3.7,-.4,.4)); WO.loft([ring(x+a,y,z+b,r,10) for a,y,b,r in pts],lambda i:tuple(v*(.8+.07*i) for v in BARK[2]),jit=.16,rnd=R)
    for dx,y,dz,r in ((-2.4,4.6,.1,1.35),(2.5,4.8,-.3,1.4),(0,5.6,-.9,1.7),(-1.2,5.3,-1.9,1.3),(1.5,5.4,-1.9,1.3),(.5,4.9,.7,1.2)): beam(WO,(x-.05,3.3,z-.3),(x+dx*.8,y-.3,z+dz*.8),.15,BARK[0]); blob(x+dx,y,z+dz,r,R.choice(LEAF[:3]))
ancient(*TREE)
# Cổng đá cổ bị phong ấn
x,z=ARCH
for i,(w,d) in enumerate(((7.4,5),(6.6,4.2),(5.8,3.4))): box(ST,x,i*.26,z-.4*i*.5,w,.27,d,R.choice(GREY),ch=.05)
for i in range(3): box(ST,x,0,z+2.7+.42*(2-i),2.6,.26*(i+1)-.04,.45,GREY[1],ch=.04)
y=.78
for s in (-1,1):
    box(ST,x+s*1.55,y,z-.6,1.05,.4,1.05,GREY[0],ch=.1); box(ST,x+s*1.55,y+.4,z-.6,.8,2.7,.8,GREY[2],ch=.08); box(ST,x+s*1.55,y+3.1,z-.6,1.1,.35,1.1,GREY[0],ch=.1)
    for k in range(6):
        ry=y+.75+k*.36
        for _ in range(3): a=R.uniform(-.2,.2); b=R.uniform(-.1,.1); q=R.uniform(.08,.2); u=R.random()<.5; p=(x+s*1.55+a,ry+b); GL.poly([(p[0],p[1],z-.18),(p[0]+(q if u else .04),p[1],z-.18),(p[0]+(q if u else .04),p[1]+(.04 if u else q),z-.18),(p[0],p[1]+(.04 if u else q),z-.18)],JADE)
box(ST,x,y,z-.7,2.2,3.1,.3,c('#6c7a72'),ch=.02); box(ST,x,y,z-.54,.05,3.05,.04,c('#3c4a44'))
n=28
for r0 in (.78,.5):
    for i in range(n):
        a,b=i*math.tau/n,(i+.72)*math.tau/n; GL.poly([(x+math.cos(t)*r,y+1.65+math.sin(t)*r,z-.52) for t,r in ((a,r0),(b,r0),(b,r0+.055),(a,r0+.055))][::-1],JADE); GL.poly([(x+math.cos(t)*r,y+1.65+math.sin(t)*r,z-.52) for t,r in ((a,r0),(b,r0),(b,r0+.055),(a,r0+.055))],JADE)
box(ST,x,y+3.45,z-.6,4.9,.7,1.3,GREY[0],ch=.05); box(ST,x-.4,y+4.15,z-.6,3.2,.5,1.1,GREY[1],ch=.08); box(ST,x+.3,y+4.65,z-.6,1.5,.4,.9,MOSS,ch=.15)
for i in range(26):
    s=R.choice((-1,1)); box(ST,x+s*R.uniform(2.5,4.2),0,z+R.uniform(-2.6,1.8),R.uniform(.5,1),R.uniform(.3,1.5),R.uniform(.5,.9),R.choice(GREY+[tuple(v*.9 for v in MOSS)]),ch=.08)
# Ao, cầu gỗ
z0,z1=PONDZ; mid=(z0+z1)/2
def blobshape(cx,cz,rx,rz,y,col,m,n=26,seed=3):
    q=random.Random(seed); ph=[q.uniform(0,6) for _ in range(3)]; w=lambda a:1+.07*math.sin(2*a+ph[0])+.05*math.sin(3*a+ph[1]); m.poly([(cx+math.cos(a)*rx*w(a),y,cz-math.sin(a)*rz*w(a)) for a in (i*math.tau/n for i in range(n))],col)
def shore(t,seed=3,rx=8.35,rz=3.5):
    """Đường bờ thu nhỏ còn t, méo tự nhiên. Vào trong thì tròn dần."""
    q=random.Random(seed); ph=[q.uniform(0,6) for _ in range(4)]; res=[]
    for i in range(56):
        a=i*math.tau/56; w=1+t*(.06*math.sin(2*a+ph[0])+.045*math.sin(3*a+ph[1])+.03*math.sin(7*a+ph[2])+.02*math.sin(11*a+ph[3])); res.append((BRIDGE+math.cos(a)*rx*w*t,.05,mid-math.sin(a)*rz*w*t))
    return res
# Màu của mặt nước là độ sâu: 0 ở mép, 1 ở giữa ao
RINGS=[(shore(t),d) for t,d in ((1,0),(.95,.1),(.86,.3),(.7,.62),(.45,.9),(.2,1))]
for (a,da),(b,db) in zip(RINGS,RINGS[1:]):
    for i in range(56):
        j=(i+1)%56; n=len(WA.c); WA.poly([a[i],a[j],b[j],b[i]],(0,0,0)); WA.c[n:]=[(v,v,v,1) for v in (da,da,db,db)]
WA.poly(RINGS[-1][0],(1,1,1))
for k,(t,v) in enumerate(((1.16,.3),(1.09,.6),(1.03,1))): MASK.poly([(x,.05+.01*k,z) for x,_,z in shore(t)],(v,v,v))
for _ in range(20): a,r=R.uniform(0,6.28),R.uniform(.3,.85); u=BRIDGE+math.cos(a)*7.4*r; (abs(u-BRIDGE)>1.7) and patch(PA,u,mid+math.sin(a)*2.7*r,R.uniform(.16,.3),R.choice(GREEN),.095,8,(.9,1.05))
for i in range(34):
    a=i*math.tau/34; u,v=BRIDGE+math.cos(a)*8.6,mid+math.sin(a)*3.7
    if abs(u-BRIDGE)>1.8: rock(u,v,R.uniform(.12,.3),R.uniform(.1,.28),7) if R.random()<.35 else tuft(u+R.uniform(-.3,.3),v+R.uniform(-.2,.2),1.4)
def reeds(x,z,n):
    """Cụm lau sậy: lá dài cong và bông nâu. Phần cỏ nên lay theo gió."""
    for _ in range(n):
        u,v=x+R.gauss(0,.32),z+R.gauss(0,.2); h=R.uniform(.7,1.45); a=R.uniform(0,6.28); b=h*R.uniform(.12,.3); p,q=math.cos(a),math.sin(a); w=.035; g=tuple(m*R.uniform(.8,1.15) for m in R.choice(GREEN[:3]))
        GR.poly([(u-w,0,v),(u+w,0,v),(u+w*.8+p*b*.4,h*.6,v+q*b*.4),(u-w*.8+p*b*.4,h*.6,v+q*b*.4)],g); GR.poly([(u-w*.8+p*b*.4,h*.6,v+q*b*.4),(u+w*.8+p*b*.4,h*.6,v+q*b*.4),(u+p*b,h,v+q*b)],g)
        if R.random()<.3: GR.poly([(u-.045,h*.8,v),(u+.045,h*.8,v),(u+.045,h*1.12,v),(u-.045,h*1.12,v)],c('#7a4e2c')); GR.poly([(u-.012,0,v),(u+.012,0,v),(u+.012,h*.8,v),(u-.012,h*.8,v)],GREEN[2])
for a,n in ((.35,2),(1.05,3),(2.2,2),(2.75,3),(3.6,2),(4.15,3),(5.2,2),(5.9,3)):   # cụm đá to nhỏ cạnh nhau, lau mọc quanh
    u,v=BRIDGE+math.cos(a)*8.7,mid+math.sin(a)*3.75; rock(u,v,R.uniform(.45,.62),R.uniform(.4,.6),8); rock(u+R.uniform(.5,.7),v+R.uniform(-.2,.3),R.uniform(.26,.36),R.uniform(.2,.32),7); rock(u-R.uniform(.45,.6),v+R.uniform(.1,.3),R.uniform(.16,.26),.16,7)
    for _ in range(n): reeds(u+R.uniform(-1.3,1.3),v+R.uniform(-.25,.25),9)
for i in range(26): zz=z0-.6+(z1-z0+1.2)*(i+.5)/26; box(WO,BRIDGE,.03,zz,2.7,.09,(z1-z0+1.2)/26*.9,R.choice(TIMBER),ch=.02)
for s in (-1,1):
    P=[z0-.6+(z1-z0+1.2)*i/4 for i in range(5)]
    for p in P: box(WO,BRIDGE+s*1.42,0,p,.18,1,.18,TIMBER[0],ch=.1)
    e=z0-.6 if s<0 else z1+.6; f=[(BRIDGE-1.9,.004,e+s*1.5),(BRIDGE+1.9,.004,e+s*1.5),(BRIDGE+1.4,.125,e-s*.05),(BRIDGE-1.4,.125,e-s*.05)]; PA.poly(f if s>0 else f[::-1],tuple(v*.92 for v in EARTH[0]))   # dốc đất nối mặt cầu với đường
    for t in (-1.5,0,1.5): worn(BRIDGE+t,e+s*.7,1.5)   # đất mòn phủ quá mép dốc, để không lộ hình chữ nhật
    for t in (-1,1): g=[(BRIDGE+t*1.9,.004,e+s*1.5),(BRIDGE+t*2.1,.004,e-s*.05),(BRIDGE+t*1.4,.125,e-s*.05)]; PA.poly(g if s*t>0 else g[::-1],EARTH[2])
    beam(WO,(BRIDGE+s*1.42,.86,P[0]),(BRIDGE+s*1.42,.86,P[-1]),.07,TIMBER[2]); beam(WO,(BRIDGE+s*1.42,.45,P[0]),(BRIDGE+s*1.42,.45,P[-1]),.05,TIMBER[2])
# Luống rau
for x,z,w,d in BEDS:
    n=round(d/1); crop=R.randrange(3)
    for i in range(n):
        cz=z-d/2+d*(i+.5)/n; PA.loft([sq(x,0,cz,w,d/n*.84,ch=.1),sq(x,.13,cz,w-.24,d/n*.5,ch=.1)],SOIL,jit=.08,rnd=R)
        for j in range(round(w/.55)):
            cx=x-w/2+.35+j*.55; g=R.choice(GREEN)
            for k in range(5+crop):
                a=k*math.tau/(5+crop)+R.uniform(-.2,.2); u,v=math.cos(a),math.sin(a); l=R.uniform(.17,.27)
                GR.poly([(cx-v*.03,.13,cz+u*.03),(cx+u*l*.6+v*.08,.2+.07*crop,cz+v*l*.6-u*.08),(cx+u*l,.18+.09*crop,cz+v*l),(cx+u*l*.6-v*.08,.2+.07*crop,cz+v*l*.6+u*.08)],tuple(q*R.uniform(.85,1.2) for q in g))
# Đống rơm; củi, bàn ghế trong sân nhà cha
for x,z,r in STACKS:
    n=18; prof=((0,.96),(.18,1.06),(.6,1.1),(1.05,1.02),(1.45,.84),(1.8,.58),(2.08,.28),(2.2,.09)); size=lambda y:next(a+(b-a)*(y-p)/(q-p) for (p,a),(q,b) in zip(prof,prof[1:]) if y<=q)
    HO.loft([[(x+math.cos(i*math.tau/n+k*.17)*r*w*R.uniform(.96,1.04),y*r,z+math.sin(i*math.tau/n+k*.17)*r*w*R.uniform(.96,1.04)) for i in range(n)] for k,(y,w) in enumerate(prof)],lambda i:tuple(v*(.8+.045*i) for v in STRAW[i%2]),jit=.12,rnd=R)
    beam(HO,(x,1.9*r,z),(x+.04,2.95*r,z),.055,TIMBER[0])   # cọc giữa đống rơm
    for _ in range(150):   # sợi rơm buông xuống theo sườn
        a,y=R.uniform(0,6.28),R.uniform(.3,2.1); w0,w1=size(y)*r+.02,size(max(0,y-.28))*r+.06; b=a+R.uniform(-.1,.1); u,v=-math.sin(a)*.03,math.cos(a)*.03; k=tuple(m*R.uniform(.85,1.2) for m in R.choice(STRAW)); HO.poly([(x+math.cos(b)*w1+u,(y-.28)*r,z+math.sin(b)*w1+v),(x+math.cos(b)*w1-u,(y-.28)*r,z+math.sin(b)*w1-v),(x+math.cos(a)*w0-u,y*r,z+math.sin(a)*w0-v),(x+math.cos(a)*w0+u,y*r,z+math.sin(a)*w0+v)],k)
    worn(x,z,r*1.35)
    for _ in range(26): a,k=R.uniform(0,6.28),r*R.uniform(1.05,1.6); patch(PA,x+math.cos(a)*k,z+math.sin(a)*k,R.uniform(.06,.18),R.choice(STRAW),.018+R.uniform(0,.006),5)
for row in range(3):
    for i in range(5-row): log(WO,-25.6+i*.36+row*.18,.17+row*.3,-10.4,.17,1.7)
x,z=-20.5,-9.8; box(WO,x,.62,z,2,.12,1.1,TIMBER[2],ch=.02)
for a in (-.85,.85):
    for b in (-.42,.42): box(WO,x+a,0,z+b,.12,.62,.12,TIMBER[1])
for zz in (-1.05,1.05): box(WO,x,.34,z+zz,1.7,.09,.36,TIMBER[0],ch=.02); [box(WO,x+a,0,z+zz,.1,.34,.3,TIMBER[1]) for a in (-.7,.7)]
barrel(HO,-13.2,-15.4); barrel(HO,-12.5,-15.8,.24,.5); crate(HO,-21.4,-15.3,.7)
# Đường đất: dải phủ nhiều lớp, mép lồi lõm
WAY=[]
def road(pts,w):
    """Dải đường đi qua các điểm, vẽ vào path.jpg. Chỉ sỏi là hình thật."""
    P=[]
    for (ax,az),(bx,bz) in zip(pts,pts[1:]): n=max(1,round(math.hypot(bx-ax,bz-az)/.55)); P+=[(ax+(bx-ax)*i/n,az+(bz-az)*i/n) for i in range(n)]
    P.append(pts[-1])
    for (x,z) in P: worn(x+R.gauss(0,.1),z+R.gauss(0,.1),w*1.02*R.uniform(.9,1.06))
    WAY.extend(P)
    for (x,z) in P:   # sỏi dồn về hai mép đường
        for _ in range(2):
            a,k=R.uniform(0,6.28),w*R.uniform(.55,1.05); patch(PA,x+math.cos(a)*k,z+math.sin(a)*k,R.uniform(.03,.085),R.choice(GREY),.016+R.uniform(0,.006),6)
road([(0,-8.6),(.3,-20),(0,-H-9)],2.1); road([(0,8.4),(-.4,18),(0,H-.6)],1.9); road([(-8.6,0),(-13,.6),(-18.6,.7)],1.6); road([(8.6,0),(H-.6,0)],1.7)
road([(math.cos(i*math.tau/40)*(PLAZA+.9),math.sin(i*math.tau/40)*(PLAZA+.9)) for i in range(41)],1.35)
road([(-6,-7),(-8.4,-13.8),(-14,-13.4),(-18,-14)],1.3); road([(6.5,-6.5),(11.5,-16),(20,-24),(24.5,-24.4)],1.35); road([(11,-15.6),(21.5,-12),(23,-3),(23,0)],1.3); road([(1,-19),(8,-18.6),(17,-17)],1)
road([(6.6,6.4),(14.8,17.6),(24.5,19.4),(28,18.5)],1.2); road([(14.6,17.4),(16.5,29),(12,29.6)],.95); road([(.2,20.6),(8,19.6),(14.6,18)],.95); road([(-6.4,6.6),(-11.4,11.4),(-19,12.6)],1.1); road([(-19,21.6),(-20,25),(-23,24)],1); road([(-2,23),(-10,23),(-19,22)],.9)
# Đất mòn trước nhà, quanh sạp chợ, lò rèn, tiệm thuốc và bàn trong sân
for x,z,w,d,_ in HOUSES: worn(x,z+d/2+1,1.3); worn(x+1.4,z+d/2+.9,.9)
for x,z,*_ in STALLS: worn(x-.7,z+.9,1.3); worn(x+.8,z+1,1.2)
for x,z,r in ((*FORGE,2.6),(FORGE[0]-1,FORGE[1]+1.8,1.6),(HERB[0],HERB[1]+2.2,1.6),(-20.5,-9.8,1.5),(-25,-10,1.3)): worn(x,z,r)
# Cây trong thôn đứng ở chỗ không che đường đi
INNER=((-29.4,-28,1.5),(-9.6,-28.4,1.5),(13.8,-29,1.4),(29.4,5.6,1.4),(6.6,-29.4,1.1))
for x,z,k in INNER: tree(x,z,.3,2.9,k,R.choice(LEAF[:3]))
def pine(x,z,h):
    """Cây tùng: bốn tầng lá hình nón chồng lên nhau."""
    WO.loft([ring(x,0,z,.24,7),ring(x,h*.4,z,.15,7)],BARK[1],jit=.1,rnd=R); col=c(R.choice(('#2f5a36','#38663a','#2a5038')))
    for i in range(4):
        y=h*(.24+.18*i); r=h*(.27-.05*i); n=10; ph=R.uniform(0,6); rs=[[(x+math.cos(ph+j*math.tau/n)*r*(1 if j%2 else .74)*k,y+yy-(0 if j%2 else -.12),z+math.sin(ph+j*math.tau/n)*r*(1 if j%2 else .74)*k) for j in range(n)] for k,yy in ((1,0),(.5,h*.13),(.05,h*.29))]
        CA.poly(rs[0],tuple(v*.4 for v in col)); CA.loft(rs,lambda q:tuple(v*(.78+.22*q+.06*i) for v in col),jit=.14,rnd=R)
# Động phủ bế quan phía tây (SECLUSION trong src/data/story.ts): vách đá có cửa động, hai hồ sen, bệ tụ linh, đèn đá, tùng. Va chạm ở
# pillars và buildings của thon_que. Trận tụ linh, thác, vân nước và bọt vẽ ở SeclusionAltar. Vách nằm trong nhóm house để người đứng
# sau vẫn thấy bóng.
CX,CZ=CAVE; PZ=CZ+1.6
def boulder(px,py,pz,r,h,col=None):
    col=col or R.choice(CRAG); ph=R.uniform(0,6); n=9; j=[R.uniform(.82,1.18) for _ in range(n)]
    rs=[[(px+math.cos(ph+i*math.tau/n)*r*s*j[i]*R.uniform(.88,1.12),py+h*y+R.uniform(-.05,.05)*h,pz+math.sin(ph+i*math.tau/n)*r*s*j[i]*.8*R.uniform(.88,1.12)) for i in range(n)] for y,s in ((0,.96),(.22,1.08),(.48,.92),(.68,.94),(.88,.66),(1,.3))]
    HO.loft(rs,lambda i:tuple(v*(.78+.07*i) for v in col),jit=.2,rnd=R)
CRAG=[c(h) for h in ('#66675e','#75716a','#555952')]
for s in (-1,1):
    for dx,dz,r,h in ((2.5,-2.3,1.45,3.7),(4.2,-2.1,1.45,2.7),(5.7,-1.5,1.15,1.7),(3.4,-.85,.75,1.0)): boulder(CX+s*dx,0,CZ+dz,r,h)
for dx,y,r,h in ((0,2.5,2.3,1.8),(-1.9,2.9,1.6,2.1),(2.0,2.7,1.7,1.9),(.4,3.7,1.6,1.4)): boulder(CX+dx,y,CZ-3.0,r,h)
boulder(CX,0,CZ-3.7,2.5,3.4,CRAG[2])
def arch(w,h,z,col):
    pts=[(-w,0),(-w,h)]+[(-math.cos(i*math.pi/12)*w,h+math.sin(i*math.pi/12)*w) for i in range(1,12)]+[(w,h),(w,0)]
    ST.poly([(CX+px,py,z) for px,py in pts][::-1],col)
    for (ax,ay),(bx,by) in zip(pts,pts[1:]): ST.poly([(CX+bx,by,z),(CX+ax,ay,z),(CX+ax,ay,z-.6),(CX+bx,by,z-.6)],tuple(v*.8 for v in col))
arch(1.7,1.8,CZ-1.1,GREY[0]); arch(1.3,1.7,CZ-1.06,c('#0d1c1a'))
box(ST,CX,3.4,CZ-1.25,2.9,.42,.6,GREY[1],ch=.04)   # phiến đá ngang trên cửa
for px,pz in ((CX-6.6,CZ-.1),(CX+6.6,CZ-.1)): pine(px,pz,4.2)
for s in (-1,1):   # hai hồ sen, đá quanh bờ
    px,pz=CX+s*4.3,CZ+.6
    ell=lambda t:[(px+math.cos(i*math.tau/24)*1.55*t,.04,pz-math.sin(i*math.tau/24)*1.15*t) for i in range(24)]
    for (a,da),(b,db) in zip([(ell(1),0),(ell(.75),.35),(ell(.4),.7)],[(ell(.75),.35),(ell(.4),.7)]):
        for i in range(24):
            j=(i+1)%24; n=len(WA.c); WA.poly([a[i],a[j],b[j],b[i]],(0,0,0)); WA.c[n:]=[(v,v,v,1) for v in (da,da,db,db)]
    WA.poly(ell(.4),(.7,.7,.7))
    for i in range(12):
        a=i*math.tau/12+R.uniform(-.1,.1); rock(px+math.cos(a)*1.65,pz+math.sin(a)*1.22,R.uniform(.2,.34),R.uniform(.18,.36),7)
    for i in range(4): u,v=px+R.uniform(-.8,.8),pz+R.uniform(-.45,.55); patch(PA,u,v,.2,R.choice(GREEN),.06+i*.003,9,(.9,1.05))
    patch(PA,px+.2,pz+.1,.1,c('#f2b8cc'),.09,6)
# Bệ tụ linh trước cửa động
annulus_c=lambda r0,r1,y,n,col,gap:[PA.poly([(CX+math.cos(a)*r,y,PZ-math.sin(a)*r) for r,a in ((r0,a0),(r1,a0),(r1,a0+math.tau/n*gap/2),(r1,a0+math.tau/n*gap),(r0,a0+math.tau/n*gap),(r0,a0+math.tau/n*gap/2))],tuple(v*R.uniform(.82,1.08) for v in col)) for a0 in (i*math.tau/n+math.pi/8 for i in range(n))]
annulus_c(0,2.55,.012,8,c('#2f3430'),1); annulus_c(1.55,2.3,.03,16,GREY[2],.95); annulus_c(.6,1.5,.026,10,c('#5f6a62'),.96); annulus_c(0,.55,.032,8,GREY[0],1)
for s in (-1,1):
    px,pz=CX+s*2.55,CZ+.35
    box(ST,px,0,pz,.7,.25,.7,GREY[2],ch=.12); box(ST,px,.25,pz,.24,.9,.24,GREY[0],ch=.12); box(ST,px,1.15,pz,.6,.12,.6,GREY[1],ch=.1)
    GL.loft([ring(px,y,pz,.2,6) for y in (1.27,1.6)],(1,.42,.1)); box(ST,px,1.6,pz,.8,.22,.8,GREY[2],ch=.2,top=.3); light(px,1.45,pz)
    for k in range(3):
        u,v=CX+s*(1.75+k*.22),CZ-.55+R.uniform(-.2,.3); h=.6+.35*(k==1)
        GL.loft([ring(u,0,v,.04,6),ring(u,h*.45,v,.14,6),ring(u,h,v,.02,6)],lambda i:(.15*(1+i),.8+.1*i,.65+.1*i))
box(ST,CX+3.0,0,PZ+1.1,.9,.18,.9,GREY[2],ch=.1); box(ST,CX+3.0,.18,PZ+1.1,.55,1.35,.24,GREY[0],ch=.08)   # bia đá
done=[]
def free(x,z,gap):
    if any((x-a)**2+(z-b)**2<gap*gap for a,b in done): return False
    done.append((x,z)); return True
for _ in range(2600):   # rừng: bắc và hai bên cao, phía nam gần camera chỉ có bụi thấp
    x,z=R.uniform(-46,46),R.uniform(-48,30)
    if max(abs(x),-z)<H+2.4 or abs(x)<3.4 or not free(x,z,3.6): continue
    near=max(abs(x),-z)<H+5
    if R.random()<.55: pine(x,z,R.uniform(4.4,5.6) if near else R.uniform(5.6,8))
    else: tree(x,z,R.uniform(.28,.42),R.uniform(2.6,3.4) if near else R.uniform(3.4,4.8),R.uniform(1.5,2.3))
for _ in range(700):
    x,z=R.uniform(-44,44),R.uniform(-44,43)
    if max(abs(x),abs(z))<H+1.4 or abs(x)<3 and z<0 or not free(x,z,2): continue
    if R.random()<.7: bush(x,z,R.uniform(.45,.9))
    else: rock(x,z,R.uniform(.4,1),R.uniform(.35,1))
lots=[(x,z,w/2+1,d/2+1) for x,z,w,d,_ in (HOME,)+HOUSES+SHEDS]+[(x,z,w/2,d/2) for x,z,w,d in BEDS]+[(BRIDGE,mid,8.6,4)]+[(x,z,2,1.5) for x,z,*_ in STALLS]+[(*FORGE,3,2.6),(*HERB,2.4,2.4),(*ARCH,4.5,4),(CAVE[0],CAVE[1]-1,7,4.2)]
def grass(x,z): return math.hypot(x,z)>PLAZA+2.4 and not any(abs(x-a)<w and abs(z-b)<d for a,b,w,d in lots)
from collections import defaultdict
cell=defaultdict(list)
for x,z in WAY: cell[(int(x//1),int(z//1))].append((x,z))
def onroad(x,z): return any((x-a)**2+(z-b)**2<4.4 for i in (-2,-1,0,1,2) for j in (-2,-1,0,1,2) for a,b in cell[(int(x//1)+i,int(z//1)+j)])
for _ in range(1500):
    x,z=R.uniform(-H+.4,H-.4),R.uniform(-H+.4,H-.4)
    if grass(x,z) and not onroad(x,z): tuft(x,z,.75)
for _ in range(70):
    x,z=R.uniform(-H+1,H-1),R.uniform(-H+1,H-1)
    if grass(x,z) and not onroad(x,z): rock(x,z,R.uniform(.12,.24),R.uniform(.1,.2),6)
for _ in range(1100):
    x,z=R.uniform(-43,43),R.uniform(-43,43)
    if max(abs(x),abs(z))>H+.6 and (abs(x)>2.6 or z>0): tuft(x,z,1.2)
# Cỏ, hoa dại hai bên đường và trong sân nhà cha; sen trên ao. Đặt sau cùng nên mọi thứ ở trên không đổi chỗ
FLOWERS=[c(h) for h in ('#f1ead2','#f0c94f','#e58fa6','#b9a4dd')]
def flower(x,z):
    tuft(x,z,.5); col=R.choice(FLOWERS)
    for _ in range(R.randint(3,6)):
        u,v,y,r=x+R.uniform(-.24,.24),z+R.uniform(-.24,.24),R.uniform(.12,.2),R.uniform(.055,.08); patch(GR,u,v,r,col,y,5,(1,1))
def roadgap(x,z):
    """Khoảng cách tới tim đường gần nhất, tính tới 4 đơn vị."""
    return min((math.hypot(x-a,z-b) for i in range(-4,5) for j in range(-4,5) for a,b in cell[(int(x//1)+i,int(z//1)+j)]),default=9)
def open_ground(x,z): return max(abs(x),abs(z))<H-.4 and grass(x,z)
made=0
while made<900:   # viền cỏ và hoa sát mép đường, từng đám
    a,b=R.choice(WAY); t,d=R.uniform(0,6.28),R.uniform(1.6,3); x,z=a+math.cos(t)*d,b+math.sin(t)*d
    if not open_ground(x,z) or roadgap(x,z)<1.75: continue
    made+=1
    if made%5==0: flower(x,z)
    else: tuft(x,z,R.uniform(.55,.9))
x0,x1,z0,z1=YARD
for i in range(170):   # chân rào trong sân nhà cha
    x,z=R.choice(((R.uniform(x0,x1),R.choice((z0+.35,z1-.35))),(R.choice((x0+.35,x1-.35)),R.uniform(z0,z1))))
    if roadgap(x,z)>1.5: (flower if i%6==0 else lambda u,v:tuft(u,v,.7))(x,z)
LOTUS=c('#f2b8cc')
for i in range(7):
    u=BRIDGE+R.choice((-1,1))*R.uniform(2.4,6.2); v=mid+R.uniform(-1.8,1.8); patch(PA,u,v,R.uniform(.3,.42),R.choice(GREEN),.1,9,(.92,1.04))
    for k,(n,h,o) in enumerate(((7,.14,.3),(5,.22,.18))):
        for j in range(n):
            a=j*math.tau/n+k*.5; p,q=math.cos(a),math.sin(a); GR.poly([(u,.11,v),(u+p*o*.6-q*.07,.11+h*.55,v+q*o*.6+p*.07),(u+p*o,.11+h,v+q*o),(u+p*o*.6+q*.07,.11+h*.55,v+q*o*.6-p*.07)],tuple(m*(.85+.15*k) for m in LOTUS))
TONES=[(k,col) for k,cols in (('thatch',STRAW),('plaster',[MUD]+[c(s[3]) for s in STALLS]),('wood',TIMBER+BARK),('dirt',EARTH+[SOIL]),('stone',GREY+[c('#4a5056'),c('#626a70')]),('leaf',GREEN)) for col in cols]
def kind(name,q):
    """Vân bề mặt của một mặt. Mesh có nhiều loại thì đoán theo sắc màu, vì màu gốc chỉ bị nhân sáng tối."""
    if name in ('house','path'): return nearest(TONES,q)
    return {'stone':layer('stone'),'wood':layer('wood'),'canopy':layer('leaf')}.get(name,1)
def tiles(parts,size=22):
    """Chia mỗi mesh theo ô vuông, để camera chỉ vẽ phần thôn đang thấy."""
    res=[]
    for m,name in parts:
        groups=defaultdict(Mesh); at=0
        for f in m.f:
            p=[m.v[i] for i in f]; x=sum(q[0] for q in p)/len(p); y=sum(q[1] for q in p)/len(p); g=groups[(max(-2,min(1,int(x//size))),max(-2,min(1,int(y//size))))]; n=len(g.v)
            k=kind(name,m.c[at]); g.v+=p; g.c+=[(*q[:3],k) for q in m.c[at:at+len(f)]]; g.f.append(tuple(range(n,n+len(f)))); at+=len(f)
        res+=[(g,f'{name}_{i}') for i,(_,g) in enumerate(sorted(groups.items()))]
    return res
# Cánh cổng đóng: mesh riêng tên gate, game chỉ hiện khi lối ra bị khoá. Không có bóng bake sẵn.
GA=Mesh(True)
for s in (-1,1):
    for i in range(5): box(GA,s*(.25+i*.48),.08,-o,.45,2.5-.05*(i%2),.12,TIMBER[i%2])
    for y in (.55,1.9): box(GA,s*1.2,y,-o+.1,2.35,.2,.1,TIMBER[0])
box(GA,0,1.15,-o+.2,3.4,.24,.16,TIMBER[1])
tag(GA,'wood')
export_props(out,[(GA,'gate')]+tiles(((ST,'stone'),(WO,'wood'),(HO,'house'),(GL,'glow'),(WA,'water'),(PA,'path'),(CA,'canopy'),(LE,'leaves'),(GR,'grass'))),shade=(ST,WO,HO,CA,LE),SUN=(-9,8,5),mask=MASK,contact=True)   # nắng chiều, phải bằng sun.from của thon_que

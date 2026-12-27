"""Linh Mạch Cổ Đàm (linh_mach trong src/data/arenas.ts): bệ đá cổ giữa đầm nước, tượng đầu rồng, thác, cột xích phong ấn, tinh thể ngọc.
Tham số: props <thư mục ra> xuất props.glb và shadow.jpg; tile hoặc medallion <thư mục ra> <cỡ ảnh> <số mẫu> chụp mặt sàn.
Rêu, cỏ kẽ đá, cánh sen trên sàn; cỏ hoa dọc gờ bệ và bóng chân vật."""
import sys, os, math, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *
import nature
from nature import R, ST, WO, CA, LE, GR, rock, tree, tuft, reed
ARGS=sys.argv[sys.argv.index('--')+1:]; MODE=ARGS[0]; out=os.path.abspath(ARGS[1]); clear(); R.seed(29)
H=16.5     # nửa cạnh sân, phải bằng halfSize của linh_mach
DISC=6     # bán kính trận đồ, phải bằng medallionRadius
# Vật cản, chép đúng pillars và buildings của linh_mach
LOW=((-8.4,-8.4,1.2,1.3),(8.4,-8.4,1.2,1.3),(-8.4,8.4,1.2,1.1),(8.4,8.4,1.2,1.1))
TALL=((-13.6,-13.4,1.5,4.4),(13.6,-13.4,1.5,4.4),(-14.4,-2.5,1.3,2.4),(14.4,-2.5,1.3,2.4),(-10.6,13.8,1.3,1))
CRYSTALS=((-13.4,6.8,1.6,1.7),(13,11.2,1.7,1.5))
C=[lin(h) for h in ('#6f8a8c','#7f9a99','#5d777b','#68838a')]; DARK=lin('#33484d'); JADE=lin('#8fb3a4'); MOSS=lin('#4a7558')
GLOW=(.05,.62,.56); GL=Mesh(); WA=Mesh()
nature.STONE[:]=C; nature.MOSS=MOSS; nature.REED[:]=[lin(h) for h in ('#4f8f72','#63a582','#3f7a63')]; nature.GRASS[:]=[lin(h) for h in ('#4a7d58','#5c9168','#3b6a4c')]
nature.LEAF[:]=[lin(h) for h in ('#3f7a58','#356a50','#55906a','#6aa37a','#82b38a')]; nature.BARK[:]=[lin(h) for h in ('#5a5044','#4a4238','#685c4c')]

def floor(size,samples):
    """Ô sàn đá xám xanh lặp được, hoặc trận đồ rồng cuộn."""
    T=11; h=T/2 if MODE=='tile' else DISC; S=Mesh(); G=Mesh(); EDGES=[]; K=3*h; G.poly([(-K,0,K),(K,0,K),(K,0,-K),(-K,0,-K)],lin('#203a3c'))
    def slab(p,col,y,ch=.1,m=S):
        cx=sum(a for a,_ in p)/len(p); cz=sum(b for _,b in p)/len(p); tx,tz=R.uniform(-.014,.014),R.uniform(-.014,.014)
        def r(d,yy):
            q=[]
            for a,b in p: l=math.hypot(a-cx,b-cz) or 1; k=max(.2,1-d/l); a,b=cx+(a-cx)*k,cz+(b-cz)*k; q.append((a,yy+(a-cx)*tx+(b-cz)*tz,b))
            return q
        m.loft([r(.03,0),r(.035,y-.05),r(ch,y)],col)
    if MODE=='tile':
        shades=['#48626a','#3f585f','#526e74','#465d5f','#567072','#5f7468','#6a7a70']; z=-h
        for d in (2.5,1.7,2.6,1.6,2.6):
            ws=[]
            while sum(ws)<T-3.6: ws.append(R.uniform(1.9,3.3))
            ws.append(T-sum(ws)); x=-h+R.uniform(0,3)
            for w in ws:
                e=.06; J=lambda:R.uniform(0,e); p=[(x+J(),z+d-J()),(x+w-J(),z+d-J()),(x+w-J(),z+J()),(x+J(),z+J())]; parts=[p]
                if R.random()<.3:   # phiến đã vỡ đôi theo một đường chéo
                    a,b=R.uniform(.3,.7),R.uniform(.3,.7); u=(x+w*a,z+d); v=(x+w*b,z); parts=[[p[0],u,v,p[3]],[u,p[1],p[2],v]]
                for q in parts:
                    EDGES+=[(q[i-1],q[i]) for i in range(len(q))]   # để rải rêu, cỏ đúng kẽ đá
                    c=lin(R.choice(shades),R.uniform(.9,1.1)); y=R.uniform(.12,.2); st=R.getstate()
                    for ox in (-T,0,T):
                        for oz in (-T,0,T): R.setstate(st); slab([(a+ox,b+oz) for a,b in q],c,y)
                x+=w
            z+=d
    else:
        pol=lambda a,r:(math.cos(a)*r,math.sin(a)*r)
        def arc(r0,r1,a0,a1,y,col,m=S,k=10,ch=.05):
            p=[pol(a0+(a1-a0)*i/k,r0) for i in range(k+1)]+[pol(a1+(a0-a1)*i/k,r1) for i in range(k+1)]; slab(p[::-1],col,y,ch,m)
        def flat(p,y,col):   # luôn quay mặt lên trên
            if sum(a*d-c*b for (a,b),(c,d) in zip(p,p[1:]+p[:1]))>0: p=p[::-1]
            S.poly([(a,y,b) for a,b in p],col)
        ring2=lambda r:[pol(i*math.tau/40,r) for i in range(40)]
        def line(pts,w,y,col):
            for (a,b),(c,d) in zip(pts,pts[1:]):
                l=math.hypot(c-a,d-b) or 1; u,v=-(d-b)/l*w,(c-a)/l*w; flat([(a+u,b+v),(c+u,d+v),(c-u,d-v),(a-u,b-v)],y,col)
        tone=lambda k=1:tuple(v*k*R.uniform(.88,1.1) for v in lin(R.choice(('#5d797d','#54706f','#66838a'))))
        n=22
        for i in range(n): arc(5.02,5.97,(i+.02)*math.tau/n,(i+.98)*math.tau/n,.2,tone())
        n=16
        for i in range(n): arc(4.25,4.62,(i+.02)*math.tau/n,(i+.98)*math.tau/n,.17,tone(.8))
        S.loft([ring(0,.02,0,4.12,96)[::-1],ring(0,.09,0,4.1,96)[::-1]],lin('#2c464c'))
        cy=lin('#46d8c6')
        ringline=lambda r,w,y:line([pol(i*math.tau/120,r) for i in range(121)],w,y,cy)
        ringline(4.82,.045,.1); ringline(4.17,.03,.12)
        for i in range(8):   # mạch linh khí toả ra mép
            a=i*math.tau/8+.2; pts=[pol(a,4.83)]
            for k in range(1,6): pts.append(pol(a+R.uniform(-.05,.05),4.83+k*.24))
            line(pts,.035,.27,cy)
        # Rồng cuộn đuổi viên châu ở tâm: thân xoắn từ ngoài vào, tới cổ thì ngoặt vào giữa
        N=170; body=[]; a=.9
        for i in range(N+1):
            t=i/N; k=max(0,(t-.86)/.14); a+=8.3/N*(1-.75*k); r=3.52-1.35*t-.75*k*k+.07*math.sin(t*30); body.append((*pol(a,r),.05+.47*math.sin(min(1,t*1.5)*math.pi/2)**.8*(1-.3*k)))
        side=[]
        for i in range(N+1): x0,z0,_=body[max(0,i-1)]; x1,z1,_=body[min(N,i+1)]; l=math.hypot(x1-x0,z1-z0); side.append((-(z1-z0)/l,(x1-x0)/l))
        def pt(i,k): i=max(0,min(N,i)); j=int(i); j2=min(N,j+1); f=i-j; q=[body[j][c]*(1-f)+body[j2][c]*f for c in range(3)]; u=[side[j][c]*(1-f)+side[j2][c]*f for c in (0,1)]; return (q[0]+u[0]*q[2]*k,q[1]+u[1]*q[2]*k)
        light,mid,deep=lin('#93b9ab'),lin('#6f978c'),lin('#182c31')
        for i in range(N): flat([pt(i,1.22),pt(i+1,1.22),pt(i+1,-1.22),pt(i,-1.22)],.13,deep)
        for i in range(3,N-6,5): flat([pt(i,-1),pt(i+3,-1),pt(i-1.5,-1.85)],.14,mid)   # vây lưng ở phía ngoài
        for i in range(N): flat([pt(i,1),pt(i+1,1),pt(i+1,-1),pt(i,-1)],.16,tuple(v*.6 for v in mid))
        for i in range(0,N-1,3):   # vảy so le ở lưng, đốt bụng ở phía trong
            flat([pt(i,.98),pt(i+2.3,.98),pt(i+2.3,.42),pt(i,.42)],.18,light)
            for j in range(4):
                c=.22-j*.33; o=i+(j%2)*1.5; w=.17; flat([pt(o,c),pt(o+1.2,c+w),pt(o+2.7,c),pt(o+1.2,c-w)],.18,tuple(v*R.uniform(.8,1.05)*(1-.08*j) for v in light))
        x,z,w=body[-1]; l=math.hypot(x,z); d=(-x/l,-z/l); x0,z0,_=body[-6]; m=math.hypot(x-x0,z-z0); f=(d[0]*.6+(x-x0)/m*.4,d[1]*.6+(z-z0)/m*.4); l=math.hypot(*f); f=(f[0]/l,f[1]/l); s=(-f[1],f[0]); P=lambda u,v:(x+f[0]*u*.92+s[0]*v*.92,z+f[1]*u*.92+s[1]*v*.92)
        def shape(p,y,c): flat([P(*k) for k in p],y,c)
        for q,y,c in ((1.16,.19,deep),(1,.21,light)): shape([(-.3,.42*q),(.1,.56*q),(.5,.34*q),(.95,.3*q),(1.1*q,.14),(1.1*q,-.14),(.95,-.3*q),(.5,-.34*q),(.1,-.56*q),(-.3,-.42*q)],y,c)
        shape([(-.1,.12),(.9,.06),(.9,-.06),(-.1,-.12)],.22,mid)
        for k in (1,-1):
            for u,v in ((-.75,.95),(-.95,.6),(-.45,1.15)): shape([(.05,k*.45),(u,k*v),(-.25,k*.3)],.17,mid)   # bờm
            shape([(.12,k*.2),(-.3,k*.42),(-1.05,k*.5),(-.35,k*.26)],.24,lin('#c4d6c2')); shape([(.26,k*.2),(.52,k*.2),(.3,k*.36)],.24,cy); line([P(.98,k*.24),P(1.12,k*.62),P(.8,k*.95),P(.95,k*1.25)],.025,.22,light)
        for i,k in ((62,1),(104,-1)):   # chân có vuốt
            a0,b0=pt(i,k*.9),pt(i+9,k*2); line([a0,b0],.15,.15,mid)
            for t in (-3,1,5): line([b0,pt(i+9+t,k*2.75)],.04,.16,light)
        for r,y,c in ((.5,.25,deep),(.42,.255,lin('#2aa79c')),(.28,.26,cy),(.12,.265,lin('#c8fff4'))): flat(ring2(r),y,c)
    # Rêu và bụi sẫm đọng ở khe
    for _ in range(70 if MODE=='tile' else 40):
        x,z,r=R.uniform(-h,h),R.uniform(-h,h),R.uniform(.03,.12); g=R.uniform(.3,.5); c=tuple(v*g for v in MOSS); st=R.getstate()
        if MODE!='tile' and math.hypot(x,z)<4.2: continue
        for ox in ((-T,0,T) if MODE=='tile' else (0,)):
            for oz in ((-T,0,T) if MODE=='tile' else (0,)):
                R.setstate(st); G.poly([(x+ox+math.cos(i*math.tau/8)*r*R.uniform(.6,1.2),.205,z+oz-math.sin(i*math.tau/8)*r*R.uniform(.6,1.2)) for i in range(8)],c)
    # Đám rêu, cỏ kẽ đá và cánh sen rụng. Dùng dãy số riêng nên phiến đá ở trên không đổi chỗ
    Q=random.Random(31); P=Mesh()
    MOSSES=[lin(c) for c in ('#3f7a5a','#529063','#33664f')]; BLADES=[lin(c) for c in ('#5fa06e','#79b684','#478a60')]; PETALS=[lin(c) for c in ('#e3b9cb','#d9dcd0')]
    def place(draw):
        if MODE=='tile':
            (a,b),(c,d)=Q.choice(EDGES); k=Q.random(); x,z=(a+(c-a)*k+h)%T-h,(b+(d-b)*k+h)%T-h; st=Q.getstate()
            for ox in (-T,0,T):
                for oz in (-T,0,T):
                    if abs(x+ox)<h+1 and abs(z+oz)<h+1: Q.setstate(st); draw(x+ox,z+oz)
        else: a=Q.uniform(0,math.tau); r=Q.uniform(5.75,6); draw(math.cos(a)*r,math.sin(a)*r)   # chỉ ở vành ngoài, giữ rồng rõ
    def mossy(x,z):
        c=Q.choice(MOSSES)
        for _ in range(9):
            u,v,r,k=x+Q.gauss(0,.13),z+Q.gauss(0,.11),Q.uniform(.05,.16),Q.uniform(.8,1.15); P.poly([(u+math.cos(i*math.tau/7)*r*Q.uniform(.55,1.3),.215+Q.uniform(0,.008),v-math.sin(i*math.tau/7)*r*Q.uniform(.55,1.3)) for i in range(7)],tuple(q*k for q in c))
    def blades(x,z):
        c=Q.choice(BLADES)
        for _ in range(8):
            a=Q.uniform(0,6.28); l=Q.uniform(.1,.23); w=.023; u,v=math.cos(a),math.sin(a)
            P.poly([(x-v*w,.23,z+u*w),(x+v*w,.23,z-u*w),(x+u*l,.25,z+v*l)],tuple(q*Q.uniform(.85,1.15) for q in c))
    def petal(x,z):
        a=Q.uniform(0,6.28); l=Q.uniform(.08,.13); u,v=math.cos(a),math.sin(a)
        P.poly([(x-u*l,.24,z-v*l),(x+v*l*.55,.24,z-u*l*.55),(x+u*l,.24,z+v*l),(x-v*l*.55,.24,z+u*l*.55)][::-1],Q.choice(PETALS))
    for draw,n in ((mossy,22 if MODE=='tile' else 18),(blades,30 if MODE=='tile' else 20),(petal,9 if MODE=='tile' else 6)):
        for _ in range(n): place(draw)
    P.make('cover',material('cover',.12,None,T if MODE=='tile' else 0))
    S.make('slabs',material('stone',.15,lin('#3f6f55') if MODE=='tile' else None,T if MODE=='tile' else 0)); G.make('soil',material('soil',.2,None,T if MODE=='tile' else 0)); render_floor(out,MODE,h,size,samples)
if MODE!='props': floor(int(ARGS[2]),int(ARGS[3])); sys.exit()

def block(x,y,z,w,h,col,d=None,ch=.12,top=1,bev=.05,rot=0):
    d=d or w; S=lambda yy,k,i:sq(x,yy,z,w*k-i,d*k-i,ch,rot); ST.loft([S(y,1,bev),S(y+bev,1,0),S(y+h-bev,top,0),S(y+h,top,bev*1.6)],col,jit=.07,rnd=R)
def sweep(m,pts,radii,col,n=7,flatten=1,cap=True):
    """Ống tròn thon dần đi theo các điểm: sừng, rễ cây, râu rồng, mắt xích."""
    rs=[]
    for i,p in enumerate(pts):
        a,b=pts[max(0,i-1)],pts[min(len(pts)-1,i+1)]; d=[b[k]-a[k] for k in range(3)]; l=math.sqrt(sum(v*v for v in d)) or 1; d=[v/l for v in d]
        up=(0,1,0) if abs(d[1])<.9 else (1,0,0); u=[up[1]*d[2]-up[2]*d[1],up[2]*d[0]-up[0]*d[2],up[0]*d[1]-up[1]*d[0]]; l=math.sqrt(sum(v*v for v in u)); u=[v/l for v in u]
        v=[u[1]*d[2]-u[2]*d[1],u[2]*d[0]-u[0]*d[2],u[0]*d[1]-u[1]*d[0]]; r=radii[i] if isinstance(radii,(list,tuple)) else radii
        rs.append([tuple(p[k]+(math.cos(j*math.tau/n)*u[k]+math.sin(j*math.tau/n)*v[k]*flatten)*r for k in range(3)) for j in range(n)])
    m.loft(rs,col,cap=cap,jit=.09,rnd=R)
def curve(ctrl,n):
    """Đường cong Catmull-Rom qua các điểm."""
    q=[ctrl[0],*ctrl,ctrl[-1]]; r=[]
    for s in range(len(ctrl)-1):
        for i in range(n):
            t=i/n; a,b,c,d=q[s:s+4]; r.append(tuple(.5*(2*b[k]+(c[k]-a[k])*t+(2*a[k]-5*b[k]+4*c[k]-d[k])*t*t+(3*b[k]-a[k]-3*c[k]+d[k])*t**3) for k in range(3)))
    return r+[ctrl[-1]]
def moss(x,y,z,w,d=None,n=6):
    d=d or w
    for _ in range(n):
        a,b,s=x+R.uniform(-.4,.4)*w,z+R.uniform(-.4,.4)*d,R.uniform(.1,.22)*min(w,d,1.6); ST.loft([ring(a,y,b,s,6),ring(a,y+.04,b,s*.6,6)],MOSS,jit=.15,rnd=R)
def crystal(x,z,r,h,lean=(0,0),y=0):
    """Tinh thể sáu mặt. Mesh phát sáng không nhận đèn, nên mỗi mặt tự có độ đậm nhạt."""
    ph=R.uniform(0,1); a=[(x+math.cos(ph+i*math.tau/6)*r,y,z+math.sin(ph+i*math.tau/6)*r) for i in range(6)]; b=[(p[0]+lean[0]*.75+(x-p[0])*.12,y+h*.72,p[2]+lean[1]*.75+(z-p[2])*.12) for p in a]; t=(x+lean[0],y+h,z+lean[1])
    for i in range(6):
        j=(i+1)%6; m=ph+(i+.5)*math.tau/6; k=.2+.5*max(0,math.cos(m-2.1))+R.uniform(0,.08); q=lambda g:tuple(v*g for v in GLOW)
        n=len(GL.c); GL.poly([a[i],b[i],b[j],a[j]],q(k)); GL.c[n]=GL.c[n+3]=(*q(k*.45),1); GL.poly([b[i],t,b[j]],tuple(min(1,v*(k+.25)+.05) for v in GLOW))
def cluster(x,z,s,h):
    rock(x,z,s*.5,h*.28,8); crystal(x,z,s*.2,h,(R.uniform(-.1,.1),-.08))
    for i in range(6): a=i*math.tau/6+R.uniform(-.3,.3); d=s*R.uniform(.22,.36); crystal(x+math.cos(a)*d,z+math.sin(a)*d,s*R.uniform(.07,.13),h*R.uniform(.4,.75),(math.cos(a)*.22,math.sin(a)*.22))
def chain(ctrl,n):
    p=curve(ctrl,n); L=[p[0]]; step=.3
    for q in p[1:]:
        while math.dist(L[-1],q)>=step: k=step/math.dist(L[-1],q); L.append(tuple(L[-1][i]+(q[i]-L[-1][i])*k for i in range(3)))
    for i,(a,b) in enumerate(zip(L,L[1:])):
        d=[(b[k]-a[k])/step for k in range(3)]; s=(-d[2],0,d[0]); l=math.hypot(s[0],s[2]) or 1; s=(s[0]/l,0,s[2]/l) if l>.05 else (1,0,0)
        if i%2: s=(d[1]*s[2]-d[2]*s[1],d[2]*s[0]-d[0]*s[2],d[0]*s[1]-d[1]*s[0])
        c=[(a[k]+b[k])/2 for k in range(3)]; loop=[tuple(c[k]+d[k]*math.cos(t*math.tau/8)*.24+s[k]*math.sin(t*math.tau/8)*.13 for k in range(3)) for t in range(9)]; sweep(WO,loop,.045,lin('#4d4a44'),4,cap=False)

# Mạch linh khí nứt trên sàn, chạy từ mép vào trận đồ. Để tối hơn tinh thể cho khỏi lẫn với vùng cảnh báo
def vein(x,z,a,l,w):
    p=[(x,z)]
    while l>0: d=R.uniform(.5,1.1); l-=d; a+=R.uniform(-.5,.5); p.append((p[-1][0]+math.cos(a)*d,p[-1][1]+math.sin(a)*d))
    return p
def lay(p,w):
    for i,((a,b),(c,d)) in enumerate(zip(p,p[1:])):
        l=math.hypot(c-a,d-b) or 1; k0,k1=w*(1-i/len(p)),w*(1-(i+1)/len(p)); u,v=-(d-b)/l,(c-a)/l; at=len(GL.c); GL.poly([(a+u*k0,.008,b+v*k0),(c+u*k1,.008,d+v*k1),(c-u*k1,.008,d-v*k1),(a-u*k0,.008,b-v*k0)],tuple(q*R.uniform(.3,.42) for q in GLOW))
for i in range(8):
    a=i*math.tau/8+.2; p=[(math.cos(a)*(DISC-.02),math.sin(a)*(DISC-.02))]; b=a
    while max(abs(p[-1][0]),abs(p[-1][1]))<H-.4 and len(p)<30: b=a+R.uniform(-.75,.75); d=R.uniform(.5,1.1); p.append((max(-H,min(H,p[-1][0]+math.cos(b)*d)),max(-H,min(H,p[-1][1]+math.sin(b)*d))))
    lay(p,.07)
    for j in range(2,len(p)-2,3): lay(vein(*p[j],a+R.choice((-1,1))*R.uniform(.6,1.1),R.uniform(1.2,2.8),0),.04)
# Bốn cột thấp gần tâm, cột xích phong ấn ở rìa
for x,z,s,h in LOW:
    block(x,0,z,s,.26,C[0]); block(x,.26,z,s*.8,.14,C[1]); n=8
    ST.loft([ring(x,.4,z,s*.33,n),ring(x,h*.75,z,s*.31,n),[(a,h*.85+R.uniform(0,.25),b) for a,_,b in ring(x,0,z,s*.3,n)]],C[1],jit=.1,rnd=R); moss(x,.4,z,s*.8); rock(x+s*.45,z+s*.3,.16,.18)
    GL.loft([ring(x,h*.56,z,s*.335,n),ring(x,h*.62,z,s*.333,n)],tuple(v*.55 for v in GLOW),cap=False)
for x,z,s,h in TALL:
    block(x,0,z,s,.34,C[2]); block(x,.34,z,s*.82,.16,C[1])
    if h<1.5: ST.loft([ring(x,.5,z,s*.36,8),[(a,.7+R.uniform(0,.35),b) for a,_,b in ring(x,0,z,s*.34,8)]],C[0],jit=.1,rnd=R); moss(x,.5,z,s); continue
    block(x,.5,z,s*.62,h-1.05,C[0],ch=.28,top=.88)
    for k in (.3,.62): GL.loft([sq(x,h*k,z,s*.625*(1-.12*k)+.02,ch=.28),sq(x,h*k+.09,z,s*.625*(1-.12*k)+.015,ch=.28)],tuple(v*.6 for v in GLOW),cap=False)
    block(x,h-.55,z,s*.78,.2,C[1]); block(x,h-.35,z,s*.95,.2,C[2]); block(x,h-.15,z,s*.6,.3,C[0],top=.45); moss(x,h-.15,z,s*.8)
    for i in range(3):   # xích quấn quanh thân cột
        y=h*(.34+.13*i); chain([(x+math.cos(a)*s*.42,y+.05*math.sin(a*2+i),z+math.sin(a)*s*.42) for a in [j*math.tau/10 for j in range(11)]],2)
for c in CRYSTALS: cluster(*c)

# Gờ đá quanh bệ, vỡ từng đoạn, và các phiến đá chìm nửa dưới nước ở ngoài
for side in range(4):
    t=-H; at=lambda u,o:{0:(u,-o),1:(u,o),2:(-o,u),3:(o,u)}[side]
    while t<H-.01:
        l=R.uniform(1.2,2.3); l=H-t if H-t-l<.9 else l; px,pz=at(t+l/2,H+.27); w,d=(l-.04,.56) if side<2 else (.56,l-.04)
        if R.random()<.8:
            h=R.uniform(.3,.46); block(px,0,pz,w,h,R.choice(C),d=d,ch=.07,bev=.04)
            if R.random()<.5: moss(px,h,pz,w*.9,d*.9)
        else: rock(px,pz,.3,.26); rock(px+R.uniform(-.4,.4),pz+R.uniform(-.1,.1),.2,.16)
        t+=l
    for _ in range(15):
        px,pz=at(R.uniform(-H-1,H+1),H+R.uniform(1.1,3.6)); s=R.uniform(.7,1.7); block(px,-.02,pz,s,R.uniform(.05,.16),tuple(v*.72 for v in R.choice(C)),d=s*R.uniform(.6,1),ch=.16,bev=.03,rot=R.uniform(0,3))
for x in (-1,1):
    for z in (-1,1): block(x*(H+.27),0,z*(H+.27),.85,.8,C[1],ch=.15); block(x*(H+.27),.8,z*(H+.27),.6,.16,C[2],top=.5)

# Tượng đầu rồng khổng lồ, vươn từ đầm lên, há miệng nhả nước
def mass(sections,col,belly,n=14,m=ST):
    """Khối dọc theo z. Mỗi lát (z, tâm y, nửa rộng, nửa cao); nửa dưới dẹt lại còn `belly`."""
    rs=[]
    for z,cy,w,h in sections: rs.append([(math.cos(j*math.tau/n)*w,cy-math.sin(j*math.tau/n)*h*(1 if math.sin(j*math.tau/n)<0 else belly),z) for j in range(n)])
    m.poly(rs[0],col); m.loft(rs,lambda i:tuple(v*(.9+.05*(i%3)) for v in col),jit=.09,rnd=R)
HEAD=lin('#7fa39c'); SHADE=lin('#5f8280')
mass([(-31,.5,3.2,3.2),(-28,1.6,3,3),(-25.6,2.7,2.7,2.5),(-24,3.3,2.7,2.1)],SHADE,1.2)
mass([(-25,3.5,2.3,1.9),(-23.9,3.9,2.8,2.0),(-22.7,3.9,2.75,1.9),(-21.6,3.6,2.1,1.35),(-20.4,3.25,1.65,1.05),(-19.3,3.15,1.6,1.05),(-18.5,3.05,1.55,1),(-17.9,2.8,1.05,.65)],HEAD,.4)
mass([(-24.5,1.7,2.2,1),(-22.5,1.35,1.95,.75),(-20.6,1,1.6,.55),(-19.2,.9,1.35,.45),(-18.4,.95,.85,.32)],SHADE,1)
mass([(-24,2.4,1.9,1),(-21,2.05,1.35,.75),(-19.4,1.9,1.1,.4)],lin('#1c2c30'),1)
for s in (-1,1):
    sweep(ST,curve([(s*.7,5.0,-20.9),(s*1.7,5.35,-21.7),(s*2.6,5.15,-22.7),(s*3.3,5.3,-24)],5),[.16+.3*math.sin(i/15*math.pi) for i in range(16)],HEAD)   # gờ mày
    GL.loft([ring(s*1.72,y,-21.45,r,8) for y,r in ((4.25,.2),(4.45,.42),(4.72,.42),(4.9,.16))],(.1,.95,.85))
    whole=s<0   # sừng phải đã gãy
    horn=curve([(s*1.35,5.3,-23.2),(s*1.9,6.6,-24.6),(s*2.9,7.7,-26.2),(s*4.6,8.6,-27.2)],5)[:16 if whole else 8]; sweep(ST,horn,[.52*(1-i/17) for i in range(len(horn))],JADE,8)
    if whole: sweep(ST,curve([horn[8],(s*3.6,7.6,-24.6),(s*4.3,8.3,-24.2)],4),[.26*(1-i/9.5) for i in range(9)],JADE)
    sweep(ST,curve([(s*1.45,3.2,-18.7),(s*3,3.9,-18.1),(s*4.5,3.1,-18.4),(s*5.4,1.4,-18.9)],5),[.17*(1-i/18) for i in range(16)],JADE,6)   # râu
    ST.loft([ring(s*.72,y,-18.45,r,8) for y,r in ((3.7,.42),(4.05,.4),(4.22,.2))],HEAD,jit=.08,rnd=R)   # cánh mũi
    for i in range(6):   # bờm đá sau má
        y=2.1+i*.62; sweep(ST,curve([(s*2.4,y,-23.9),(s*(3.4+.12*i),y+.35,-24.9),(s*(4.4-.1*abs(i-2)),y+.2+.16*i,-26.3)],3),[.46,.42,.36,.28,.2,.12,.03],SHADE if i%2 else HEAD,6,.6)
    for i in range(6):   # răng
        z=-18.6-i*.55; w=1.32+i*.05; L=(.75 if i in (0,3) else .42); sweep(ST,[(s*w,2.72,z),(s*w*.97,2.72-L*.6,z+.05),(s*w*.94,2.72-L,z+.12)],[.15,.1,.02],lin('#d8dccb'),6)
        if i<5: sweep(ST,[(s*w*.86,1.25,z-.25),(s*w*.84,1.62,z-.2),(s*w*.82,1.95 if i==1 else 1.72,z-.12)],[.13,.09,.02],lin('#d8dccb'),6)
for i in range(7): z=-21.8-i*1.25; y=[5.25,5.95,5.85,5.35,4.9,4.6,4.1][i]; sweep(ST,[(0,y-.3,z+.3),(0,y+.35,z-.1),(0,y+.9,z-.85)],[.36,.26,.03],JADE,6,.5)
for x,y,z,w in ((0,5.75,-23.4,2),(-1,5.55,-24.5,1.6),(.3,4.15,-19.6,1.2),(1.2,5.4,-23.9,1.2),(0,4.45,-26.5,2.6)): moss(x,y,z,w,n=8)
for x,z,r,h in ((-3.6,-20.2,.9,.8),(3.8,-20.6,1.1,1),(-4.6,-22.5,1.3,1.5),(4.9,-23,1.4,1.7),(2.6,-18.4,.5,.4),(5.4,-19.6,.6,.5)): rock(x,z,r,h)
sweep(ST,curve([(6.4,.25,-19.4),(7.4,.5,-20.4),(8.8,.3,-20.8)],4),[.5*(1-i/10) for i in range(9)],JADE,8)   # khúc sừng gãy nằm dưới nước

# Vách núi ôm ba phía, phía nam để trống cho camera
def cliff(x,z,r,h):
    n=9; ph=R.uniform(0,6); j=[R.uniform(.75,1.25) for _ in range(n)]; col=R.choice(C); rs=[]
    for y,s in ((0,1.08),(.25,1),(.3,.9),(.55,.86),(.6,.72),(.85,.66),(1,.42)): rs.append([(x+math.cos(ph+i*math.tau/n)*r*s*j[i]*R.uniform(.95,1.05),h*y*(R.uniform(.95,1.05) if y<1 else R.uniform(.85,1.1)),z+math.sin(ph+i*math.tau/n)*r*s*j[i]*R.uniform(.95,1.05)) for i in range(n)])
    ST.loft(rs,lambda i:tuple(v*.62 for v in MOSS) if i==3 else tuple(v*(.5+.06*i) for v in col),jit=.12,rnd=R)
    for _ in range(3): a=R.uniform(0,6.28); LE_at=(x+math.cos(a)*r*.5,h*.93,z+math.sin(a)*r*.5); nature.blob(*LE_at,R.uniform(.6,1.1),R.choice(nature.LEAF[:3]))
FALLS=(-10.5,10.5)
for x in range(-36,37,5):
    if min(abs(x-f) for f in FALLS)<2.4: cliff(x,-37.5,3.8,9.5); continue
    cliff(x+R.uniform(-.8,.8),-33.5+R.uniform(-1.2,.8),R.uniform(3.4,4.4),R.uniform(8,12)); cliff(x+2,-39,4.4,R.uniform(11,15))
for z in range(-28,18,5):
    for s in (-1,1): cliff(s*(31+R.uniform(-.8,1.6)+(z+28)*.05),z+R.uniform(-1,1),R.uniform(2.8,3.8),R.uniform(5,8)-(z+28)*.07); cliff(s*37,z+2,4.2,R.uniform(7,10))
def cascade(prof,f,w):
    """Màn nước theo mặt cắt (cao, z). Dải nông xen dải sâu thành vệt bọt trắng."""
    n=12; k=[R.choice((.015,.03,.2,.35,.5)) for _ in range(n+1)]; k[0]=k[-1]=0
    for (y0,z0),(y1,z1) in zip(prof,prof[1:]):
        for i in range(n): a,b=f-w/2+w*i/n,f-w/2+w*(i+1)/n; at=len(WA.c); WA.poly([(a,y1,z1),(b,y1,z1),(b,y0,z0),(a,y0,z0)],(0,0,0)); WA.c[at:]=[(v,)*3+(1,) for v in (k[i],k[i+1],k[i+1],k[i])]
for f in FALLS:   # thác hai tầng, tầng dưới đủ gần để thấy từ trong sân
    cascade([(9.6,-34.6),(9.2,-33.2),(6,-32.4),(3.4,-31.6)],f,3); cascade([(3.45,-31.8),(3.4,-25.2),(3.1,-24.6),(1.6,-24.1),(0,-23.7)],f,3.6)
    block(f,0,-28.4,5,3.25,C[2],d=7,ch=.1,top=.94)
    for x,z,r,h in ((-2.5,-24.4,1.2,3.6),(2.6,-24.6,1.3,4),(-3.4,-26.5,1.6,4.6),(3.6,-27,1.7,4.8),(-2.4,-31,1.5,5),(2.5,-31,1.5,5.4),(-1.2,-23.3,.5,.5),(.7,-23.1,.6,.45),(1.8,-23.2,.45,.65),(-2.2,-22.9,.6,.5)): rock(f+x,z,r,h)
for i in range(6):   # nước từ miệng rồng
    a,b=-.75+i*.25,-.5+i*.25
    for (y0,z0),(y1,z1) in (((1.5,-19.8),(1.42,-18.5)),((1.42,-18.5),(.9,-17.95)),((.9,-17.95),(0,-17.65))):
        at=len(WA.c); k=lambda u:.02+.4*(1-abs(u)/.75); WA.poly([(a,y1,z1),(b,y1,z1),(b,y0,z0),(a,y0,z0)],(0,0,0)); WA.c[at:]=[(k(u),)*3+(1,) for u in (a,b,b,a)]

# Mặt đầm: nông ở mép bệ và chân thác, sâu dần ra xa
def depth(x,z):
    d=max(abs(x),abs(z))-H-.45; e=min(math.hypot((x-f)*.7,z+23.4)-.8 for f in FALLS); g=math.hypot(x,z+17.6)-.7; r=34-math.hypot(x*.95,(z+4)*.85)
    return max(0,min(1,min(d/4.5,e/3,g/2,(r+3)/5)))
cuts=sorted(set([-44+i*2.2 for i in range(41)]+[s*(H+.2+k) for s in (-1,1) for k in (-1.2,.45,1.1,2)]))
for x0,x1 in zip(cuts,cuts[1:]):
    for z0,z1 in zip(cuts,cuts[1:]):
        if max(abs(x0+x1),abs(z0+z1))/2<H-1: continue
        at=len(WA.c); p=[(x0,z1),(x1,z1),(x1,z0),(x0,z0)]; WA.poly([(a,-.016,b) for a,b in p],(0,0,0)); WA.c[at:]=[(depth(a,b),)*3+(1,) for a,b in p]
# Lá sen và hoa sen
PAD=[lin(h) for h in ('#3f7f5c','#4d9068','#356f52')]
def pad(x,z,r):
    a=R.uniform(0,6.28); n=11; GR.poly([(x,.03,z)]+[(x+math.cos(a-i*5.6/n)*r,.03+R.uniform(0,.02),z+math.sin(a-i*5.6/n)*r) for i in range(n+1)],tuple(v*R.uniform(.85,1.15) for v in R.choice(PAD)))
def lotus(x,z,r):
    for k,(n,h,o) in enumerate(((8,.5,1),(6,.8,.65),(4,1,.32))):
        for i in range(n):
            a=i*math.tau/n+k*.4; u,v=math.cos(a),math.sin(a); w=r*.3; c=tuple(q*(.75+.13*k) for q in lin('#f2c4d2')); GR.poly([(x,.05,z),(x+u*r*o*.6-v*w,.05+r*h*.5,z+v*r*o*.6+u*w),(x+u*r*o,.05+r*h,z+v*r*o),(x+u*r*o*.6+v*w,.05+r*h*.5,z+v*r*o*.6-u*w)],c)
for cx,cz,n in ((-20.5,-7,9),(-21.5,8,11),(20.8,-10,8),(21.5,4,10),(-13,-20,6),(13.5,-20.5,6),(-8,20,10),(7,20.4,9),(17,19.6,7),(-19,18.6,8),(24,14,7),(-25,-1,7)):
    for i in range(n):
        x,z=cx+R.gauss(0,1.2),cz+R.gauss(0,1)
        if max(abs(x),abs(z))>H+1.1: pad(x,z,R.uniform(.28,.68))
    for _ in range(2):
        x,z=cx+R.gauss(0,.9),cz+R.gauss(0,.8)
        if max(abs(x),abs(z))>H+1.1: lotus(x,z,R.uniform(.28,.42))
# Rễ cổ thụ bò từ vách xuống, cây, đá và tinh thể quanh đầm
for s in (-1,1):
    tree(s*22.5,-21,.95,4.6,3.2); tree(s*27,-13,.6,4.2,2.4); tree(s*26.5,9,.5,3.4,2)
    for a,l,h in ((.5,5.4,.8),(1.25,6.2,.7),(2,4.6,.9),(2.8,3.6,.7),(-.4,3.4,.8)):   # rễ bò xuống nước, uốn lượn
        p=[(22.5,h+.5,-21)]
        for i in range(1,6): t=i/5; b=a+.45*math.sin(t*5+a*3); p.append((22.5-math.cos(b)*(.6+l*t),h*(1-t)**1.6+.2*math.sin(t*math.pi)-.1*t,-21+math.sin(b)*(.6+l*t)))
        sweep(WO,curve([(s*x,y,z) for x,y,z in p],4),[.48*(1-i/22) for i in range(21)],R.choice(nature.BARK),7)
    for x,z,q,h in ((18.9,-11.5,.9,1.6),(20.5,11.6,1.1,1.9),(23.5,-3.5,1,1.5),(16.2,-21.8,1.1,2.1)): cluster(s*x,z+(1.4 if s>0 else 0),q,h)
    for x,z,r,h in ((19.3,1.5,.8,.7),(18.6,15.8,1,.8),(24,-17,1.2,1.3),(22,18.5,1.3,1),(10,22,.9,.6),(27,2,1.6,1.8)): rock(s*x,z+R.uniform(-1,1),r,h)
chain([(-13.3,3.7,-13.9),(-9.5,2.6,-16.8),(-5.2,4.1,-21.5),(-2.8,4.8,-23.4)],8); chain([(13.3,3.7,-13.9),(12.6,2.2,-15.6),(12.4,.1,-17.6),(11.6,0,-19.6)],8)
for s in (-1,1): chain([(s*14.9,1.7,-2.5),(s*16.2,1.1,-2.2),(s*17.6,.12,-1.6),(s*19.4,0,-.4)],8)
# Cỏ mọc khe đá và vài khóm sậy cao
for px,pz,s,_ in LOW+TALL+CRYSTALS:
    for _ in range(9): a=R.uniform(0,6.28); tuft(px+math.cos(a)*s*.68,pz+math.sin(a)*s*.68,.7)
for _ in range(120): t=R.uniform(-H+.2,H-.2); e=R.uniform(H-.35,H-.05)*R.choice((-1,1)); tuft(*((t,e) if R.random()<.5 else (e,t)),.8)
for cx,cz,r in ((-12.4,-9.4,1.3),(11.8,-10,1.2),(-12.8,2.6,1.4),(13,3.6,1.3),(-4.2,13.2,1.4),(6,13.6,1.2),(-13.6,12.6,1.2),(5.4,-13,1.1),(-6.2,-13.2,1.2)):
    for _ in range(int(r*r*50)): a,d=R.uniform(0,6.28),r*math.sqrt(R.random()); reed(cx+math.cos(a)*d,cz+math.sin(a)*d*.8,1.1-.4*d/r)
# Cỏ thấp và hoa trắng dọc gờ bệ, chân cột, chân tinh thể. Đặt sau cùng nên mọi thứ ở trên không đổi chỗ
FLOWERS=[lin(c) for c in ('#e6ecdc','#bfe3dc','#e3b9cb')]
def flower(x,z):
    tuft(x,z,.45); c=R.choice(FLOWERS)
    for _ in range(R.randint(3,6)):
        u,v,y,r=x+R.uniform(-.2,.2),z+R.uniform(-.2,.2),R.uniform(.1,.18),R.uniform(.045,.065)
        GR.poly([(u+math.cos(i*math.tau/5)*r,y,v-math.sin(i*math.tau/5)*r) for i in range(5)],c)
for _ in range(300):
    t=R.uniform(-H+.2,H-.2); e=(H-.1-abs(R.gauss(0,.35)))*R.choice((-1,1)); x,z=(t,e) if R.random()<.5 else (e,t)
    (flower if R.random()<.12 else lambda a,b:tuft(a,b,R.uniform(.5,.8)))(x,z)
for px,pz,s,_ in LOW+TALL+CRYSTALS:
    for i in range(12):
        a,d=R.uniform(0,6.28),s*.68+R.uniform(.05,.5)
        (flower if i<2 else lambda u,v:tuft(u,v,.6))(px+math.cos(a)*d,pz+math.sin(a)*d)
tag(ST,'stone'); tag(WO,'wood'); tag(CA,'leaf')
export_props(out,((ST,'stone'),(WO,'wood'),(CA,'canopy'),(LE,'leaves'),(GR,'grass'),(GL,'glow'),(WA,'water')),shade=(ST,WO,CA,LE),contact=True)

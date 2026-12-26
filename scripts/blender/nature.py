"""Cây, đá, bụi rậm, cỏ và thân cây đổ dùng chung cho các sân ngoài trời (forest.py, village.py, spring.py).
Mọi hàm vẽ vào năm mesh bên dưới và lấy số ngẫu nhiên từ R; sân khác muốn dáng khác thì gọi R.seed."""
import math, random
from common import *
R=random.Random(17)
BARK=[lin(h) for h in ('#6b4f38','#5a4230','#7a5d42')]; STONE=[lin(h) for h in ('#7d8a78','#8f9a86','#68756a')]; MOSS=lin('#5f8a3c')
LEAF=[lin(h) for h in ('#4c7d34','#3d6b2f','#64943c','#77a045','#87a03e')]; AUTUMN=[lin(h) for h in ('#b0803a','#9a5f30','#c29a48')]
REED=[lin(h) for h in ('#6d8c39','#7f9a45','#5f7f33')]; GRASS=[lin(h) for h in ('#587f38','#496f32','#6c9342','#3f6430')]; DIRT=[lin(h) for h in ('#575636','#5f5a3a','#50502f')]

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
def reed(x,z,k=1):
    """Khóm cỏ cao, k=1 cao cỡ 0.6: lá đứng hơn tuft và gập làm hai đoạn, để cong được khi bị đè."""
    c=R.choice(REED)
    for _ in range(R.randint(5,7)):
        b=R.uniform(0,6.28); h=R.uniform(.42,.7)*k; u,v=math.cos(b),math.sin(b); w=.05; e=h*R.uniform(.25,.5); q=tuple(t*R.uniform(.8,1.35) for t in c)
        m=(x+u*e*.35,h*.55,z+v*e*.35)
        GR.poly([(x-v*w,0,z+u*w),(x+v*w,0,z-u*w),(m[0]+v*w*.8,m[1],m[2]-u*w*.8),(m[0]-v*w*.8,m[1],m[2]+u*w*.8)],tuple(t*.7 for t in q))
        GR.poly([(m[0]-v*w*.8,m[1],m[2]+u*w*.8),(m[0]+v*w*.8,m[1],m[2]-u*w*.8),(x+u*e,h,z+v*e)],q)
def log(x,z,w,d):
    """Thân cây đổ nằm dọc cạnh dài, hai đầu lộ vân gỗ."""
    L,r=max(w,d),min(w,d)/2; along=w>d; n=9; p=lambda t,a,k:((x+t,r*.92+math.sin(a)*r*k,z+math.cos(a)*r*k) if along else (x-math.cos(a)*r*k,r*.92+math.sin(a)*r*k,z+t))
    rs=[[p(-L/2+L*i/6,j*math.tau/n,R.uniform(.88,1)*(1-.12*i/6)) for j in range(n)] for i in range(7)]; bark=R.choice(BARK); wood=lin('#b08a58')
    for i in range(6):
        for j in range(n):
            m=(j+1)%n; top=math.sin((j+.5)*math.tau/n)>.75 and R.random()<.6
            WO.poly([rs[i][j],rs[i+1][j],rs[i+1][m],rs[i][m]][::-1],tuple(v*R.uniform(.85,1.12) for v in (MOSS if top else bark)))
    WO.poly(rs[0],wood); WO.poly(rs[-1][::-1],wood)

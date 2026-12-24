"""Dựng mặt sàn đá thật rồi chụp thẳng từ trên xuống thành texture. Tham số: tile (ô sàn lặp được) hoặc medallion (trận đồ), thư mục ra, cỡ ảnh, số mẫu."""
import bpy, sys, os, math, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *
MODE=sys.argv[-4]; out,size,samples=os.path.abspath(sys.argv[-3]),int(sys.argv[-2]),int(sys.argv[-1]); clear(); R=random.Random(11)
T=11; H=5.5 if MODE=='tile' else 3.3; S=Mesh(); G=Mesh()
K=3*H; G.poly([(-K,0,K),(K,0,K),(K,0,-K),(-K,0,-K)], lin('#2f4a33'))
shades=['#4a665c','#435e55','#506c61','#475f5a','#546a5c']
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
    z=-H
    for d in (1.9,1.6,2.2,1.9,1.6,1.8):
        ws=[]
        while sum(ws)<T-3: ws.append(R.uniform(1.6,2.7))
        ws.append(T-sum(ws)); x=-H+R.uniform(0,2.5)
        for w in ws:
            e=.05; p=[(x+R.uniform(0,e),z+d-R.uniform(0,e)),(x+w-R.uniform(0,e),z+d-R.uniform(0,e)),(x+w-R.uniform(0,e),z+R.uniform(0,e)),(x+R.uniform(0,e),z+R.uniform(0,e))]
            parts=[p]
            if R.random()<.26: parts=split(p)
            for q in parts:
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
S.make('slabs',material('stone',.16,lin('#4a7038'),T if MODE=='tile' else 0)); G.make('soil',material('soil',.25,None,T if MODE=='tile' else 0))
s=bpy.context.scene; cd=bpy.data.cameras.new('c'); cd.type='ORTHO'; cd.ortho_scale=2*H; c=bpy.data.objects.new('c',cd); c.location=(0,0,10); bpy.context.collection.objects.link(c); s.camera=c
w=bpy.data.worlds.new('w'); s.world=w; w.use_nodes=True; bg=next(n for n in w.node_tree.nodes if n.type=='BACKGROUND'); bg.inputs[0].default_value=(1,1,1,1); bg.inputs[1].default_value=.8
l=bpy.data.lights.new('l','SUN'); l.energy=1.0; l.use_shadow=False; lo=bpy.data.objects.new('l',l); lo.rotation_euler=(math.radians(-40),math.radians(-35),0); bpy.context.collection.objects.link(lo)
s.render.engine='CYCLES'; s.cycles.device='CPU'; s.cycles.samples=samples; s.cycles.use_denoising=True; s.cycles.max_bounces=1
s.render.threads_mode='FIXED'; s.render.threads=8
s.view_settings.view_transform='Standard'; s.render.resolution_x=s.render.resolution_y=size; s.render.resolution_percentage=100
s.render.image_settings.file_format='JPEG'; s.render.image_settings.quality=90; s.render.filepath=os.path.join(out,MODE+'.jpg'); bpy.ops.render.render(write_still=True)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(out,MODE+'.blend'))

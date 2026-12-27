"""Hàm dựng hình dùng chung: gom đỉnh, mặt, màu rồi tạo mesh. Toạ độ viết theo game (x, y lên, z về phía camera)."""
import bpy, math, os, random
def lin(h, k=1.0):
    h = h.lstrip('#'); c = [int(h[i:i+2], 16)/255 for i in (0, 2, 4)]
    return tuple(min(1, (v/12.92 if v <= .04045 else ((v+.055)/1.055)**2.4)*k) for v in c)
class Mesh:
    def __init__(s, ground=False): s.v=[]; s.f=[]; s.c=[]; s.ground=ground
    def poly(s, pts, col):
        n=len(s.v); s.v+=[(x,-z,y) for x,y,z in pts]; s.f.append(tuple(range(n,n+len(pts))))
        a=col[3] if len(col)>3 else 1   # kênh alpha ghi loại vân bề mặt, xem SURFACES
        for _,y,_ in pts:
            k = .55+.45*min(1,max(0,y)/.7) if s.ground else 1   # tối dần ở chân, thay cho bake khe
            s.c.append((col[0]*k,col[1]*k,col[2]*k,a))
    def loft(s, rings, col, cap=True, jit=0, rnd=random):
        """Nối các vòng điểm từ dưới lên. col là màu hoặc hàm(tầng)->màu."""
        g = col if callable(col) else (lambda i: col)
        n=len(rings[0])
        for i in range(len(rings)-1):
            a,b=rings[i],rings[i+1]
            for j in range(n):
                k=1+rnd.uniform(-jit,jit); c=tuple(v*k for v in g(i)); m=(j+1)%n
                s.poly([a[j],b[j],b[m],a[m]],c)
        if cap: s.poly(rings[-1][::-1], g(len(rings)-1)); 
    def make(s, name, mat):
        me=bpy.data.meshes.new(name); me.from_pydata(s.v,[],s.f)
        a=me.color_attributes.new('Col','BYTE_COLOR','CORNER')
        a.data.foreach_set('color',[x for c in s.c for x in c]); me.color_attributes.active_color=a
        me.materials.append(mat); o=bpy.data.objects.new(name,me); bpy.context.collection.objects.link(o)
        print(name,'tris',sum(len(f)-2 for f in s.f)); return o
def sq(x,y,z,w,d=None,ch=.12,rot=0):
    """Vòng chữ nhật vát góc, ngược chiều kim đồng hồ nhìn từ trên."""
    d=d or w; a,b=w/2,d/2; e=min(a,b)*ch*2
    p=[(a,b-e),(a-e,b),(-a+e,b),(-a,b-e),(-a,-b+e),(-a+e,-b),(a-e,-b),(a,-b+e)]
    c,t=math.cos(rot),math.sin(rot)
    return [(x+u*c-v*t,y,z+u*t+v*c) for u,v in p]
def ring(x,y,z,r,n,rot=0): return [(x+math.cos(rot+i*math.tau/n)*r,y,z+math.sin(rot+i*math.tau/n)*r) for i in range(n)]
def clear():
    for o in list(bpy.data.objects): bpy.data.objects.remove(o)
def material(name, noise=0, moss=None, tile=0):
    m=bpy.data.materials.new(name); m.use_nodes=True; nt=m.node_tree; N=nt.nodes; L=nt.links
    b=next(n for n in N if n.type=='BSDF_PRINCIPLED'); b.inputs['Roughness'].default_value=1
    b.inputs['Specular IOR Level'].default_value=0
    a=N.new('ShaderNodeVertexColor'); a.layer_name='Col'; out=a.outputs['Color']
    if noise:
        g=N.new('ShaderNodeNewGeometry')
        def torus():
            x=N.new('ShaderNodeSeparateXYZ'); L.new(g.outputs['Position'],x.inputs[0]); r=[]
            for axis in 'XY':
                for op in ('COSINE','SINE'):
                    a=N.new('ShaderNodeMath'); a.operation='MULTIPLY'; a.inputs[1].default_value=math.tau/tile; L.new(x.outputs[axis],a.inputs[0])
                    b=N.new('ShaderNodeMath'); b.operation=op; L.new(a.outputs[0],b.inputs[0])
                    c=N.new('ShaderNodeMath'); c.operation='MULTIPLY'; c.inputs[1].default_value=tile/math.tau; L.new(b.outputs[0],c.inputs[0]); r.append(c.outputs[0])
            v=N.new('ShaderNodeCombineXYZ')
            for i in range(3): L.new(r[i],v.inputs[i])
            return v.outputs[0],r[3]
        wrap=torus() if tile else None
        def tex(scale,detail=6):
            t=N.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value=scale; t.inputs['Detail'].default_value=detail
            
            if wrap: t.noise_dimensions='4D'; L.new(wrap[0],t.inputs['Vector']); L.new(wrap[1],t.inputs['W'])
            else: L.new(g.outputs['Position'],t.inputs['Vector'])
            return t.outputs[0]
        def mapr(src,a0,a1,b0,b1):
            r=N.new('ShaderNodeMapRange'); L.new(src,r.inputs[0])
            for i,v in enumerate((a0,a1,b0,b1),1): r.inputs[i].default_value=v
            return r.outputs[0]
        def mul(col,fac):
            v=N.new('ShaderNodeVectorMath'); v.operation='SCALE'; L.new(col,v.inputs[0]); L.new(fac,v.inputs['Scale']); return v.outputs[0]
        out=mul(out,mapr(tex(1.3),.3,.7,1-noise,1+noise)); out=mul(out,mapr(tex(14,8),.35,.65,1-noise*.7,1+noise*.7))
        if moss:
            mx=N.new('ShaderNodeMix'); mx.data_type='RGBA'
            ins=[i for i in mx.inputs if i.type=='RGBA']
            mm=N.new('ShaderNodeMath'); mm.operation='MULTIPLY'
            L.new(mapr(tex(.55,3),.55,.68,0,1),mm.inputs[0]); L.new(mapr(tex(7,9),.44,.56,0,.8),mm.inputs[1])
            L.new(mm.outputs[0],mx.inputs[0]); L.new(out,ins[0]); ins[1].default_value=(*moss,1)
            out=next(o for o in mx.outputs if o.type=='RGBA')
    L.new(out,b.inputs['Base Color']); return m
# Vân bề mặt: thứ tự phải trùng SURFACES trong src/data/surfaces.ts. Alpha 1 là không có vân.
SURFACES=('stone','wood','thatch','dirt','grass','leaf','plaster','water')
def layer(name): return SURFACES.index(name)/8
def hue(q): return [v/(sum(q[:3]) or 1) for v in q[:3]]
def nearest(tones,q):
    """Alpha loại vân của màu q, đoán theo sắc màu gần nhất trong tones [(loại, màu)], vì màu gốc chỉ bị nhân sáng tối. Loại None là không có vân."""
    k=min(tones,key=lambda t:sum((a-b)**2 for a,b in zip(hue(t[1]),hue(q))))[0]; return layer(k) if k else 1
def tag(m,tones):
    """Ghi loại vân cho từng mặt của mesh. tones là tên một loại, hoặc danh sách cho nearest."""
    at=0
    for f in m.f:
        k=layer(tones) if isinstance(tones,str) else nearest(tones,m.c[at])
        m.c[at:at+len(f)]=[(*q[:3],k) for q in m.c[at:at+len(f)]]; at+=len(f)
AREA=84   # cạnh vùng bóng phủ, phải bằng SHADOW_AREA trong arenaModel.ts
SUN=(-5,10,5.5)   # hướng nắng mặc định, phải bằng sun.from của sân trong arenas.ts
def cpu(sc,samples):
    sc.render.engine='CYCLES'; sc.cycles.device='CPU'; sc.cycles.samples=samples; sc.render.threads_mode='FIXED'; sc.render.threads=8
def export_props(out, parts, shade, SUN=SUN, mask=None, contact=False):
    """Xuất props.glb từ các cặp (mesh, tên), rồi chụp bóng nắng của các mesh trong `shade` thành shadow.jpg.
    contact: thêm quầng tối mềm quanh chân mọi vật trong `shade`."""
    for m,n in parts: m.make(n,material(n))
    bpy.ops.export_scene.gltf(filepath=os.path.join(out,'props.glb'),export_format='GLB',export_vertex_color='ACTIVE',export_yup=True,export_texcoords=False,export_normals=False,export_meshopt_compression_enable=True)
    # Bóng nắng: ép mọi đỉnh xuống sàn theo hướng nắng rồi chụp từ trên xuống, trắng là bóng
    if mask: shoot(out,'path.jpg',mask,1024,4)
    flat=Mesh()
    for m in shade:
        n=len(flat.v); flat.v+=[(x-h*SUN[0]/SUN[1],y+h*SUN[2]/SUN[1],0) for x,y,h in m.v]; flat.f+=[tuple(n+i for i in f) for f in m.f]; flat.c+=[(1,1,1,1)]*len(m.c)
    shoot(out,'shadow.jpg',flat,2048,2.5)
    if contact: add_contact(os.path.join(out,'shadow.jpg'),shade)
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(out,'props.blend')); print('GLB',os.path.getsize(os.path.join(out,'props.glb')))
def add_contact(path, meshes, low=.3, spread=.32, strength=.95):
    """Bóng tiếp xúc: đánh dấu hình chiếu của mọi mặt chạm thấp hơn `low`, làm nhoè cỡ `spread`, rồi gộp vào ảnh bóng
    (lấy chỗ đậm hơn). Ảnh bóng: trắng là tối, hàng đầu của `pixels` là phía nam (z dương)."""
    import numpy as np
    img=bpy.data.images.load(path); size=img.size[0]; px=np.empty(size*size*4,np.float32); img.pixels.foreach_get(px)
    shadow=px.reshape(size,size,4)[:,:,0].copy(); mask=np.zeros((size,size),np.float32); scale=size/AREA
    def to_px(v): return ((v[0]+AREA/2)*scale, (v[1]+AREA/2)*scale)   # v là đỉnh Blender: (x, -z, cao)
    for m in meshes:
        for f in m.f:
            if min(m.v[i][2] for i in f)>low: continue
            p=np.array([to_px(m.v[i]) for i in f],np.float32)
            for i in range(1,len(p)-1):
                a,b,c=p[0],p[i],p[i+1]; n=int(max(np.ptp([a,b,c],axis=0).max(),1))+2
                u,v=np.meshgrid(np.linspace(0,1,n),np.linspace(0,1,n)); keep=u+v<=1
                q=a+u[keep][:,None]*(b-a)+v[keep][:,None]*(c-a); ix=q.astype(int); ok=((ix>=0)&(ix<size)).all(axis=1)
                mask[ix[ok,1],ix[ok,0]]=1
    sigma=spread*scale; r=int(sigma*3); k=np.exp(-.5*(np.arange(-r,r+1)/sigma)**2); k/=k.sum()
    for axis in (0,1): mask=np.apply_along_axis(lambda line: np.convolve(line,k,'same'),axis,mask)
    soft=np.clip(mask*1.7,0,1)*strength
    px=px.reshape(size,size,4); px[:,:,:3]=np.maximum(shadow,soft)[:,:,None]; img.pixels.foreach_set(px.ravel())
    img.file_format='JPEG'; img.filepath_raw=path; img.save(quality=85)
def shoot(out, file, flat, size, blur):
    """Chụp một mesh phẳng từ trên xuống thành ảnh xám, sáng bằng đúng màu đỉnh. blur là độ rộng bộ lọc, tính bằng pixel."""
    for o in list(bpy.data.objects): o.hide_render=True
    white=bpy.data.materials.new('white'); white.use_nodes=True; nt=white.node_tree; nt.nodes.clear(); e=nt.nodes.new('ShaderNodeEmission'); v=nt.nodes.new('ShaderNodeVertexColor'); v.layer_name='Col'
    nt.links.new(v.outputs['Color'],e.inputs[0]); nt.links.new(e.outputs[0],nt.nodes.new('ShaderNodeOutputMaterial').inputs[0])
    flat.make(file,white)
    sc=bpy.context.scene; cam=bpy.data.cameras.new('top'); cam.type='ORTHO'; cam.ortho_scale=AREA; top=bpy.data.objects.new('top',cam); top.location=(0,0,10); bpy.context.collection.objects.link(top); sc.camera=top
    sky=bpy.data.worlds.new('dark'); sc.world=sky; sky.use_nodes=True; next(n for n in sky.node_tree.nodes if n.type=='BACKGROUND').inputs[1].default_value=0
    cpu(sc,24); sc.cycles.use_denoising=False; sc.cycles.max_bounces=0; sc.cycles.filter_width=blur; sc.view_settings.view_transform='Raw'
    sc.render.resolution_x=sc.render.resolution_y=size; sc.render.resolution_percentage=100
    sc.render.image_settings.file_format='JPEG'; sc.render.image_settings.color_mode='BW'; sc.render.image_settings.quality=85
    sc.render.filepath=os.path.join(out,file); bpy.ops.render.render(write_still=True)
def render_floor(out, name, H, size, samples):
    """Chụp thẳng từ trên xuống vùng vuông nửa cạnh H thành <name>.jpg."""
    s=bpy.context.scene; cd=bpy.data.cameras.new('c'); cd.type='ORTHO'; cd.ortho_scale=2*H; c=bpy.data.objects.new('c',cd); c.location=(0,0,10); bpy.context.collection.objects.link(c); s.camera=c
    w=bpy.data.worlds.new('w'); s.world=w; w.use_nodes=True; bg=next(n for n in w.node_tree.nodes if n.type=='BACKGROUND'); bg.inputs[0].default_value=(1,1,1,1); bg.inputs[1].default_value=.8
    l=bpy.data.lights.new('l','SUN'); l.energy=1.0; l.use_shadow=False; lo=bpy.data.objects.new('l',l); lo.rotation_euler=(math.radians(-40),math.radians(-35),0); bpy.context.collection.objects.link(lo)
    cpu(s,samples); s.cycles.use_denoising=True; s.cycles.max_bounces=1
    s.view_settings.view_transform='Standard'; s.render.resolution_x=s.render.resolution_y=size; s.render.resolution_percentage=100
    s.render.image_settings.file_format='JPEG'; s.render.image_settings.quality=90; s.render.filepath=os.path.join(out,name+'.jpg'); bpy.ops.render.render(write_still=True)
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(out,name+'.blend'))

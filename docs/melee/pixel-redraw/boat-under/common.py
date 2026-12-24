import bpy, math, random, time, sys
from mathutils import Vector
def start(seed):
    random.seed(seed); bpy.ops.wm.read_factory_settings(use_empty=True); return bpy.context.scene
def pr(m): return next(x for x in m.node_tree.nodes if x.type=='BSDF_PRINCIPLED')
def mat(name,c1,c2=None,metal=0,rough=.6,bump=0,scale=6,stretch=(1,1,1),emit=None,strength=0,dist=.02):
    m=bpy.data.materials.new(name); m.use_nodes=True; n=m.node_tree.nodes; l=m.node_tree.links; p=pr(m)
    p.inputs['Base Color'].default_value=(*c1,1); p.inputs['Metallic'].default_value=metal; p.inputs['Roughness'].default_value=rough
    if emit: p.inputs['Emission Color'].default_value=(*emit,1); p.inputs['Emission Strength'].default_value=strength
    if c2 or bump:
        t=n.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value=scale; t.inputs['Detail'].default_value=8
        c=n.new('ShaderNodeTexCoord'); mp=n.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=stretch
        l.new(c.outputs['Object'],mp.inputs['Vector']); l.new(mp.outputs['Vector'],t.inputs['Vector'])
        if c2:
            r=n.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position=.36; r.color_ramp.elements[1].position=.64
            r.color_ramp.elements[0].color=(*c1,1); r.color_ramp.elements[1].color=(*c2,1); l.new(t.outputs['Fac'],r.inputs['Fac']); l.new(r.outputs['Color'],p.inputs['Base Color'])
        if bump:
            b=n.new('ShaderNodeBump'); b.inputs['Strength'].default_value=bump; b.inputs['Distance'].default_value=dist
            l.new(t.outputs['Fac'],b.inputs['Height']); l.new(b.outputs['Normal'],p.inputs['Normal'])
    return m
def mesh(name,v,f,m,smooth=False):
    me=bpy.data.meshes.new(name); me.from_pydata(v,[],f); me.update(); o=bpy.data.objects.new(name,me); bpy.context.scene.collection.objects.link(o); o.data.materials.append(m)
    if smooth:
        for p in me.polygons: p.use_smooth=True
    return o
def box(l,d,m,r=(0,0,0),b=.02):
    x,y,z=[a/2 for a in d]
    o=mesh('box',[(-x,-y,-z),(x,-y,-z),(x,y,-z),(-x,y,-z),(-x,-y,z),(x,-y,z),(x,y,z),(-x,y,z)],[(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)],m)
    o.location=l; o.rotation_euler=r
    if b: k=o.modifiers.new('b','BEVEL'); k.width=b; k.segments=2
    return o
def tube(pts,r,m,cyc=False,taper=None):
    c=bpy.data.curves.new('t','CURVE'); c.dimensions='3D'; c.bevel_depth=r; c.bevel_resolution=3; c.use_fill_caps=True
    s=c.splines.new('POLY'); s.points.add(len(pts)-1); s.use_cyclic_u=cyc
    for i,p in enumerate(pts): s.points[i].co=(*p,1); s.points[i].radius=taper[i] if taper else 1
    s.use_smooth=True; o=bpy.data.objects.new('t',c); bpy.context.scene.collection.objects.link(o); c.materials.append(m); return o
def aim(o,t): o.rotation_euler=(Vector(t)-o.location).to_track_quat('-Z','Y').to_euler()
def lamp(kind,l,e,c,size=1,t=(0,0,0)):
    d=bpy.data.lights.new('l',kind); d.energy=e; d.color=c
    if kind=='AREA': d.size=size
    elif kind=='SUN': d.angle=size
    else: d.shadow_soft_size=size
    o=bpy.data.objects.new('l',d); o.location=l; aim(o,t); bpy.context.scene.collection.objects.link(o); return o
def shoot(path,w,h,cam,t,lens,samples,shift=(0,0),dof=None,look='AgX - Medium High Contrast',exposure=0):
    sc=bpy.context.scene; cd=bpy.data.cameras.new('c'); c=bpy.data.objects.new('c',cd); c.location=cam; aim(c,t); cd.lens=lens; cd.shift_x,cd.shift_y=shift; cd.sensor_fit='HORIZONTAL'
    if dof: cd.dof.use_dof=True; cd.dof.focus_distance=dof[0]; cd.dof.aperture_fstop=dof[1]
    sc.collection.objects.link(c); sc.camera=c; r=sc.render; r.engine='CYCLES'; sc.cycles.device='CPU'; sc.cycles.samples=samples; sc.cycles.use_denoising=True
    sc.cycles.max_bounces=5; r.threads_mode='FIXED'; r.threads=4; r.resolution_x=w; r.resolution_y=h; sc.view_settings.look=look; sc.view_settings.exposure=exposure
    r.filepath=path; a=time.time(); bpy.ops.render.render(write_still=True); print('RENDER',path,round(time.time()-a,1))

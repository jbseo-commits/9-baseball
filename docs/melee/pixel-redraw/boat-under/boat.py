import sys; sys.path.insert(0,sys.argv[1]); from common import *
sc=start(4); out=sys.argv[2]; W,H,S=1280,1000,24; NF=8
# 하늘
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; n=w.node_tree.nodes; l=w.node_tree.links; bg=next(x for x in n if x.type=='BACKGROUND')
co=n.new('ShaderNodeTexCoord'); sx=n.new('ShaderNodeSeparateXYZ'); l.new(co.outputs['Generated'],sx.inputs[0])
g=n.new('ShaderNodeValToRGB'); l.new(sx.outputs['Z'],g.inputs[0]); e=g.color_ramp.elements
e[0].position=0; e[0].color=(1.0,.36,.10,1); e[1].position=.75; e[1].color=(.022,.018,.05,1)
for p,c in ((.07,(.72,.20,.10)),(.17,(.33,.09,.12)),(.33,(.10,.042,.10))): q=e.new(p); q.color=(*c,1)
mp=n.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(2.2,2.2,15); l.new(co.outputs['Generated'],mp.inputs[0])
t=n.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value=1.6; t.inputs['Detail'].default_value=7; t.inputs['Roughness'].default_value=.55; l.new(mp.outputs[0],t.inputs['Vector'])
cr=n.new('ShaderNodeValToRGB'); cr.color_ramp.elements[0].position=.46; cr.color_ramp.elements[1].position=.66; l.new(t.outputs['Fac'],cr.inputs[0])
mx=n.new('ShaderNodeMixRGB'); mx.blend_type='MULTIPLY'; mx.inputs[2].default_value=(.34,.26,.42,1); l.new(cr.outputs[0],mx.inputs[0]); l.new(g.outputs[0],mx.inputs[1])
sd=Vector((.085,1,.066)).normalized()
d=n.new('ShaderNodeVectorMath'); d.operation='DOT_PRODUCT'; d.inputs[1].default_value=sd; nv=n.new('ShaderNodeVectorMath'); nv.operation='NORMALIZE'; l.new(co.outputs['Generated'],nv.inputs[0]); l.new(nv.outputs[0],d.inputs[0])
sr=n.new('ShaderNodeValToRGB'); l.new(d.outputs['Value'],sr.inputs[0]); s=sr.color_ramp.elements
s[0].position=.955; s[0].color=(0,0,0,1); s[1].position=.99935; s[1].color=(3.6,2.1,.72,1)
for p,c in ((.99,(.20,.055,.012)),(.9985,(.75,.25,.05)),(.99915,(1.1,.42,.10))): q=s.new(p); q.color=(*c,1)
ad=n.new('ShaderNodeMixRGB'); ad.blend_type='ADD'; ad.inputs[0].default_value=1; l.new(mx.outputs[0],ad.inputs[1]); l.new(sr.outputs[0],ad.inputs[2]); l.new(ad.outputs[0],bg.inputs[0]); bg.inputs[1].default_value=1
# 바다
wm=mat('water',(.006,.018,.034),rough=.15,bump=.35,scale=7,stretch=(1,2.4,1),dist=.03); pr(wm).inputs['IOR'].default_value=1.33
WV=[(random.uniform(-.75,.75),k,random.uniform(0,6.28),amp) for k,amp in ((.9,.05),(1.4,.036),(2.1,.028),(2.9,.021),(3.7,.017),(4.9,.013),(6.3,.010),(8.1,.0075),(10.5,.0055),(13,.0042)) for _ in range(2)]
def wave(x,y):
    z=0; damp=1/(1+y/55)
    for a_,k,p,am in WV: q=math.sin(k*(math.sin(a_)*x+math.cos(a_)*y)+p+PH*(1 if k<4 else 2)); z+=am*(1-2*abs(q)**.8+.3)
    return z*damp*.74
PH=0; NX=300; ys=[1.2*(140/1.2)**(i/520) for i in range(521)]
def seaverts(): return [(x,y,wave(x,y)) for y in ys for x in ((i/NX-.5)*(3+y*2.7) for i in range(NX+1))]
f=[(j*(NX+1)+i,j*(NX+1)+i+1,j*(NX+1)+i+NX+2,j*(NX+1)+i+NX+1) for j in range(520) for i in range(NX)]; v=seaverts()
SEA_O=mesh('sea',v,f,wm,True)
far=mesh('far',[(-900,140,-.05),(900,140,-.05),(900,2500,-.05),(-900,2500,-.05)],[(0,1,2,3)],mat('fw',(.006,.018,.026),rough=.16,bump=.5,scale=.5,dist=.6))
# 건너편 실루엣
sil=mat('sil',(.02,.013,.026),rough=1,emit=(.11,.028,.045),strength=.42); near=mat('near',(.012,.009,.018),rough=1,emit=(.06,.016,.03),strength=.4); win=mat('win',(1,.5,.15),emit=(1,.42,.1),strength=3)
def tower(x,y,h,r,m):
    box((x,y,h/2),(r*2,r*2,h),m,b=0); v=[(x-r*1.2,y-r*1.2,h),(x+r*1.2,y-r*1.2,h),(x+r*1.2,y+r*1.2,h),(x-r*1.2,y+r*1.2,h),(x,y,h+r*4.6)]; mesh('roof',v,[(0,1,4),(1,2,4),(2,3,4),(3,0,4),(3,2,1,0)],m)
    for k in range(4): box((x+(-1)**k*r*1.05,y-r*1.05,h+r*.25),(r*.35,r*.35,r*.7),m,b=0)
    if random.random()<.7: box((x+random.uniform(-.4,.4)*r,y-r-.05,h*random.uniform(.5,.8)),(r*.3,.05,r*.6),win,b=0)
for x,h,r in ((-46,15,2.1),(-39,23,2.4),(-34,13,3),(-27,18,1.8),(-22,11,3.4),(-15,15,1.6),(-10,8,2.6),(-3,10,1.4)): tower(x,150+random.uniform(-5,5),h,r,sil)
box((-28,152,3.2),(58,4,6.4),sil,b=0)
for i in range(46): box((-56+i*1.25,150,6.8),(.7,1,1),sil,b=0)
for i in range(11):   # 끊어진 다리
    x=27+i*11; box((x,120,5),(2.4,4,10),near,b=0)
    N=14; a=[(x+ (5.5+4.3*math.cos(k/N*math.pi)),4+4.6*math.sin(k/N*math.pi)) for k in range(N+1)]
    v=[];f=[]
    for X,Z in a: v+=[(X,118.5,Z),(X,118.5,10.4)]
    for k in range(N): f.append((2*k,2*k+1,2*k+3,2*k+2))
    mesh('arch',v,f,near)
box((86,120,10.8),(122,4.4,1.3),near,b=0); box((24.6,120,10.3),(2.4,3.6,.8),near,(0,.25,0),b=0)
for k_,(x0,x1,h) in enumerate(((-200,-86,9),(-150,-60,5.5),(-215,-140,15))):  # 왼쪽 먼 뭍
    N=40; vv=[]; ff=[]
    for i in range(N+1): t=i/N; z_=h*math.sin(t*math.pi)**.7*(.75+.18*math.sin(t*11+k_)+.10*math.sin(t*23+k_*2)); vv+=[(x0+(x1-x0)*t,168+k_*3,-.2),(x0+(x1-x0)*t,168+k_*3,z_)]
    for i in range(N): ff.append((2*i,2*i+1,2*i+3,2*i+2))
    mesh('hill',vv,ff,sil)
for x,h,r in ((-104,13,1.8),(-97,17,2.0),(-118,9,1.5)): tower(x,160,h,r,sil)
# 배: 단면을 이어 만든 겹판 나룻배
wood=mat('wood',(.085,.036,.018),(.22,.10,.045),rough=.42,bump=.45,scale=5,stretch=(1,9,9)); inner=mat('inner',(.06,.028,.016),(.17,.08,.04),rough=.6,bump=.4,scale=5,stretch=(1,8,8)); iron=mat('iron',(.03,.03,.035),metal=.9,rough=.45,bump=.3,scale=20)
L=2.25; ST=40; BX=.80; BY=5.7; grp=bpy.data.objects.new('boat',None); sc.collection.objects.link(grp); parts=[]
def sect(t):
    a=abs(t); hw=.70*max(0,1-a**2.6)**.75+.02; top=.40+.42*a**2.4; kee=-.16+.40*a**3.4; return hw,top,kee
RI=6
def side(t,s,u):  # u: 0 용골 → 1 뱃전
    hw,top,kee=sect(t); return (t*L,s*hw*math.sin(u*math.pi/2)**.72,kee+(top-kee)*(1-math.cos(u*math.pi/2))**.85)
for sgn in (-1,1):
    for k in range(RI):
        v=[];f=[]
        for i in range(ST+1):
            t=-1+2*i/ST; a=side(t,sgn,k/RI); b=side(t,sgn,(k+1)/RI+.02); lip=.030
            v+=[a,(b[0],b[1]+sgn*lip,b[2])]
        for i in range(ST): f.append((2*i,2*i+1,2*i+3,2*i+2))
        o=mesh('plank',v,f,wood,True); m=o.modifiers.new('s','SOLIDIFY'); m.thickness=.026; m.offset=0; parts.append(o)
    v=[];f=[]
    for i in range(ST+1):
        t=-1+2*i/ST
        for k in range(8): p=side(t,sgn,k/7); v.append((p[0]*.985,p[1]*.94,p[2]+.02))
    for i in range(ST):
        for k in range(7): q=i*8+k; f.append((q,q+1,q+9,q+8))
    parts.append(mesh('in',v,f,inner,True)); parts.append(tube([(lambda p:(p[0],p[1]+sgn*.02,p[2]+.02))(side(-1+2*i/ST,sgn,1)) for i in range(ST+1)],.036,wood))
    for i in range(2,ST-1,4):
        t=-1+2*i/ST; parts.append(tube([(lambda p:(p[0]*.98,p[1]*.9,p[2]+.03))(side(t,sgn,k/7)) for k in range(8)],.022,wood))
for t in (-1,1): parts.append(tube([(t*L*.93,0,-.05),(t*L*1.0,0,.45),(t*L*1.045,0,.98)],.052,wood,taper=[1,1,.8]))
for x in (-1.15,0,1.05):
    hw=sect(x/L)[0]; parts.append(box((x,0,.27),(.30,hw*1.86,.045),wood)); 
for k in (-1,0,1): parts.append(box((0,k*.17,.0),(3.0,.15,.03),wood))
def oar(a,b):
    a=Vector(a);b=Vector(b); parts.append(tube([a,b],.024,wood)); dv=(b-a).normalized(); o=box(b+dv*.26,(.62,.15,.022),wood,b=.01); o.rotation_euler=dv.to_track_quat('X','Z').to_euler(); parts.append(o)
oar((.55,.30,.42),(-1.0,.10,.40)); oar((.45,-.32,.52),(-.85,-1.32,.10))
# 뱃머리 등불
lx=1.92; parts.append(tube([(lx,0,.55),(lx,0,1.42),(lx-.20,0,1.47)],.024,iron)); lz=1.21; gl=mat('gl',(1,.5,.15),emit=(1,.42,.10),strength=16)
parts.append(box((lx-.20,0,lz),(.12,.12,.20),gl,b=.01)); 
for a in (-1,1):
    for b in (-1,1): parts.append(box((lx-.20+a*.075,b*.075,lz),(.016,.016,.25),iron,b=0))
parts+= [box((lx-.20,0,lz-.13),(.19,.19,.025),iron), box((lx-.20,0,lz+.13),(.19,.19,.025),iron), box((lx-.20,0,lz+.165),(.11,.11,.05),iron)]
pl=lamp('POINT',(lx-.45,-.1,lz-.05),26,(1,.50,.18),.08); parts.append(pl)
for o in parts: o.parent=grp
grp.location=(BX,BY,.02); grp.rotation_euler=(.05,-.02,-.36)

grp.location=(BX,BY,.03); grp.rotation_euler=(.07,-.02,-.30)
post=mat('post',(.030,.018,.014),(.11,.06,.038),rough=.7,bump=.8,scale=6,stretch=(5,5,.6),dist=.02); rope=mat('rope',(.20,.11,.045),(.42,.25,.11),rough=.85,bump=.5,scale=60,dist=.004)
px,py,pt=1.02,2.3,.66
tube([(px,py,-.4),(px,py,pt)],.17,post); tube([(px,py,pt),(px,py,pt+.03)],.182,post)
for r in range(4): tube([(px+.188*math.cos(i/40*math.tau),py+.188*math.sin(i/40*math.tau),pt-.13-r*.052) for i in range(40)],.027,rope,cyc=True)
a=Vector((px,py-.19,pt-.16)); b_=grp.matrix_basis@Vector((L*.98,0,.62)); tube([a.lerp(b_,t)+Vector((0,0,-.30*math.sin(t*math.pi))) for t in [i/16 for i in range(17)]],.020,rope)
lamp('SUN',(sd*50),3.4,(1,.46,.18),.03); lamp('AREA',(-4,.5,5),190,(.40,.48,.95),4,(.8,5.7,.3)); lamp('AREA',(3.5,2.0,3.2),70,(1,.55,.32),2,(.8,5.7,.4))
for o in sc.objects:
    if o.type=='LIGHT': o.visible_camera=False
shoot(out,W,H,(0,0,1.95),(0,20,1.95),15.0,S,shift=(0,.0406),look='AgX - Medium High Contrast',exposure=.15)
r=sc.render; r.use_border=True; r.use_crop_to_border=False; r.border_min_x,r.border_max_x,r.border_min_y,r.border_max_y=0,1,0,.46; sc.cycles.samples=14
import os
for fr in map(int,os.environ.get('FRAMES','1,2,3,4,5,6,7').split(',')):  # 물결은 마루가 뾰족한 |sin|이라 한 바퀴가 pi다
    PH=math.pi*fr/NF; SEA_O.data.vertices.foreach_set('co',[c for q in seaverts() for c in q]); SEA_O.data.update(); r.filepath=out.replace('.png','-%d.png'%fr); bpy.ops.render.render(write_still=True); print('FRAME',fr,flush=True)
PH=0; SEA_O.data.vertices.foreach_set('co',[c for q in seaverts() for c in q]); SEA_O.data.update(); r.use_border=False
# 부품 지도: 물체마다 다른 번호를 평평한 색으로 한 번 더 찍는다
import json
ids={}
for n_,o in enumerate([o for o in sc.objects if o.type in('MESH','CURVE')],1):
    base=o.data.materials[0].name.split('.')[0]; ids[n_]=base; m=bpy.data.materials.new('id'); m.use_nodes=True; nn=m.node_tree.nodes; nn.clear(); e=nn.new('ShaderNodeEmission'); e.inputs[0].default_value=((n_*37%251)/255,(n_//251)/255,(n_%251)/255,1); u=nn.new('ShaderNodeOutputMaterial'); m.node_tree.links.new(e.outputs[0],u.inputs[0]); o.data.materials.clear(); o.data.materials.append(m)
    if o.type=='MESH':
        for p in o.data.polygons: p.material_index=0
bg.inputs[1].default_value=0; [l_ for l_ in list(bg.inputs[0].links) and [w.node_tree.links.remove(x) for x in list(bg.inputs[0].links)]]
json.dump(ids,open(out.replace('.png','-id.json'),'w')); sc.view_settings.view_transform='Raw'; sc.view_settings.look='None'; sc.view_settings.exposure=0; sc.cycles.samples=1; sc.cycles.use_denoising=False; sc.cycles.pixel_filter_type='BOX'; sc.cycles.filter_width=.01; sc.render.dither_intensity=0
sc.render.filepath=out.replace('.png','-id.png'); bpy.ops.render.render(write_still=True)


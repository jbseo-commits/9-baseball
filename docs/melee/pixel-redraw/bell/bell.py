import sys; sys.path[:0]=['../cards','../boat-under']
# 첫 종: 금이 간 청동 종. 흔들리는 다섯 장
from props import *
m=begin(95,(.05,.06,.12),.55); bz=mat('gold',(.20,.10,.035),(.46,.25,.09),metal=.75,rough=.38,bump=.35,scale=7,dist=.02); hi=mat('band',(.42,.24,.08),(.66,.40,.14),metal=.85,rough=.30,bump=.2,scale=12)
prof=[(.0,1.16),(.30,1.15),(.46,1.08),(.55,.94),(.59,.74),(.62,.45),(.66,.15),(.72,-.15),(.82,-.40),(.95,-.58),(1.02,-.66),(1.0,-.72),(.90,-.72)]
g=[lathe(prof[::-1],bz,n=72)]
for r,z,w in ((.575,.86,.035),(.60,.60,.028),(.735,-.17,.034),(.985,-.62,.055)): g.append(ring(r,w,hi,(0,0,z),n=72))
for i in range(18): a=i/18*math.tau; g.append(box((.605*math.cos(a),.605*math.sin(a),.73),(.07,.07,.10),hi,(0,0,a),b=.015))
def on(a,z,r): return V3((r*math.sin(a),-r*math.cos(a),z))
q=[on(-.02,.42,.665),on(.24,.14,.70),on(-.02,-.10,.735),on(-.28,.14,.70)]; g.append(tube(q,.022,hi,cyc=True)); g.append(tube([on(-.02,.30,.68),on(-.02,.0,.715)],.020,hi))
cr_=[(.42,-.70,1.03),(.36,-.54,.95),(.44,-.40,.84),(.37,-.26,.79),(.46,-.10,.74),(.42,.04,.71)]; g.append(tube([on(a,z,r+.004) for a,z,r in cr_],.026,m['dark'],taper=[1.6,1.4,1.2,1,.7,.2])); g.append(tube([on(a+.05,z,r+.004) for a,z,r in cr_],.010,hi,taper=[1,1,1,1,.7,.2]))
for s in (-1,1): g.append(tube([(s*.10,0,1.12),(s*.26,0,1.30),(s*.20,0,1.50),(0,0,1.58)],.055,bz))
g.append(rod((0,0,.2),(0,0,-.84),.035,m['iron'])); g.append(ball(.13,m['iron'],(0,0,-.88))); ps=grp(g,(0,0,0)); piv=bpy.data.objects.new('p',None); bpy.context.scene.collection.objects.link(piv); piv.location=(0,0,1.62); ps.parent=piv; ps.location=(0,0,-1.62)
chain(m,(0,0,1.62),(0,0,3.4),s=.62)
key((-3,-3,3),300,(.62,.74,1)); lamp('AREA',(-2.2,-2.2,-.4),150,(1,.62,.28),.7,(0,0,0)); rim((2.6,1.6,1.4),200,(.45,.55,1)); lamp('AREA',(3,-2.5,.2),40,(.5,.6,1),1,(0,0,0))
sc=bpy.context.scene
for o in sc.objects:
    if o.type=='LIGHT': o.visible_camera=False
sc.render.film_transparent=True; W,H,K=164,180,4; CAM=((0,-7,.42),(0,0,.42),103)
shoot('bl0.png',W*K,H*K,*CAM,30,exposure=.25); R=sc.render
for i,a in enumerate((5.5,-3.6,2.2,-1.1),1): piv.rotation_euler=(0,-math.radians(a),0); R.filepath='bl%d.png'%i; bpy.ops.render.render(write_still=True)

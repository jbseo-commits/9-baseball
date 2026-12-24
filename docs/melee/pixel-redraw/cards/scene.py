# 카드와 장면의 3D 밑그림. 빛과 부품 경계만 쓰고 색은 dot.py가 팔레트에서 고른다.
import sys,json
sys.path.insert(0,'../boat-under')
from common import *
def world(c,s=1.):
    w=bpy.data.worlds.new('w'); bpy.context.scene.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(*c,1); w.node_tree.nodes['Background'].inputs[1].default_value=s
def lathe(prof,m,loc=(0,0,0),n=40):  # (반지름, 높이) 단면을 돌린다
    v=[];f=[]
    for r,z in prof:
        for i in range(n): a=i/n*math.tau; v.append((r*math.cos(a),r*math.sin(a),z))
    for j in range(len(prof)-1):
        for i in range(n): k=(i+1)%n; f.append((j*n+i,j*n+k,(j+1)*n+k,(j+1)*n+i))
    f.append(tuple(range(n))[::-1]); f.append(tuple((len(prof)-1)*n+i for i in range(n)))
    o=mesh('l',v,f,m,True); o.location=loc; return o
def finish(out,W,H,cam,t,lens,S,k=4,exposure=0,shift=(0,0),dof=None):
    sc=bpy.context.scene
    for o in sc.objects:
        if o.type=='LIGHT': o.visible_camera=False
    shoot(out+'.png',W*k,H*k,cam,t,lens,S,shift=shift,exposure=exposure,dof=dof)
    sc.camera.data.dof.use_dof=False
    ids={}
    for n_,o in enumerate([o for o in sc.objects if o.type in('MESH','CURVE')],1):
        ids[n_]=o.data.materials[0].name.split('.')[0]; m=bpy.data.materials.new('id'); m.use_nodes=True; nn=m.node_tree.nodes; nn.clear()
        e=nn.new('ShaderNodeEmission'); e.inputs[0].default_value=((n_*37%251)/255,(n_//251)/255,(n_%251)/255,1); u=nn.new('ShaderNodeOutputMaterial'); m.node_tree.links.new(e.outputs[0],u.inputs[0])
        o.data.materials.clear(); o.data.materials.append(m)
        if o.type=='MESH':
            for p in o.data.polygons: p.material_index=0
    sc.world.node_tree.nodes['Background'].inputs[1].default_value=0
    json.dump(ids,open(out+'.json','w')); v=sc.view_settings; v.view_transform='Raw'; v.look='None'; v.exposure=0; c=sc.cycles; c.samples=1; c.use_denoising=False; c.pixel_filter_type='BOX'; c.filter_width=.01; sc.render.dither_intensity=0
    sc.render.filepath=out+'-id.png'; bpy.ops.render.render(write_still=True)
STONE=lambda n='stone',s=3:mat(n,(.05,.055,.075),(.13,.13,.16),rough=.75,bump=.9,scale=s,dist=.05)
def wall(m,y,x0,x1,z0,z1,bw=.62,bh=.27,hole=None):  # 어긋나게 쌓은 돌
    z=z0;r=0
    while z<z1:
        x=x0-(bw/2 if r%2 else 0)
        while x<x1:
            w=bw*random.uniform(.8,1.15)
            if not(hole and hole(x+w/2,z+bh/2)): box((x+w/2,y+random.uniform(-.03,.03),z+bh/2),(w-.025,.3,bh-.025),m,b=.03)
            x+=w
        z+=bh;r+=1
def candle(out):
    sc=start(4); world((.02,.03,.06),.6); st=STONE(); inside=lambda x,z:abs(x)<.62*(1 if z<1.0 else max(0,1-((z-1.0)/.72)**2)**.5) and z>-.02
    wall(st,.55,-2,2,-.6,2.4,.5,.24,inside); wall(STONE('deep'),1.05,-1.2,1.2,-.4,2.2,.4,.2); box((0,.55,-.12),(1.5,.9,.16),st,b=.03)
    N=11
    for i in range(N):  # 홍예돌
        a=math.pi*(i+.5)/N; x=.74*math.cos(a); z=1.0+.84*math.sin(a); o=box((x,.36,z),(.17,.2,.24),STONE('arch'),(0,-a+math.pi/2+math.pi/2,0),b=.02)
    wax=mat('wax',(.62,.46,.30),(.80,.66,.46),rough=.45,bump=.2,scale=5); iron=mat('iron',(.05,.045,.05),(.16,.10,.07),metal=.8,rough=.45,bump=.4,scale=18)
    lathe([(.0,.0),(.36,.0),(.42,.05),(.44,.09),(.40,.075),(.2,.05),(.17,.06)],iron,(0,.3,-.03)); 
    lathe([(.20,.0),(.165,.05),(.155,.3),(.15,.46),(.16,.52),(.13,.53),(.08,.49),(.0,.485)],wax,(0,.3,.02))
    for a,z0,z1,r in ((-2.2,.52,.16,.035),(-1.2,.52,.28,.03),(-.5,.5,.08,.038),(-1.75,.5,.36,.028),(-2.8,.5,.22,.03)):
        P=[(.158*math.cos(a),.3+.158*math.sin(a),.02+z0+(z1-z0)*t/6) for t in range(7)]; tube(P,r,wax,taper=[.7,.8,.85,.9,1,1.15,1.35])
    for x,y,r in ((-.28,.12,.07),(.24,.1,.06),(-.12,.02,.05)): lathe([(.0,.0),(r,.0),(r*.8,.025),(r*.4,.04)],wax,(x,y,.015),14)
    tube([(0,.3,.50),(.005,.3,.575),(.025,.3,.61)],.013,iron)
    lamp('POINT',(.08,.12,.78),16,(1,.55,.2),.05); lamp('AREA',(-2.5,-1.6,2.4),34,(.35,.55,1),1.2,(0,.4,.5)); lamp('POINT',(.1,.75,.9),5,(1,.5,.2),.1)
    finish(out,128,96,(-.10,-2.5,.92),(.02,.3,.56),62,64,exposure=.3)
def blade_mesh(outer,inner,m,th=.05):  # 바깥날과 안날 사이에 마루를 세운다
    n=len(outer); v=[];f=[]
    for s in (-1,1):
        for a,b in zip(outer,inner): v+=[(a[0],0,a[1]),((a[0]*.45+b[0]*.55),s*th,(a[1]*.45+b[1]*.55)),(b[0],s*th*.55,b[1])]
    for s in (0,1):
        o=s*n*3
        for i in range(n-1):
            for k in (0,1): q=o+i*3+k; F=(q,q+1,q+4,q+3); f.append(F if s else F[::-1])
    o0=n*3
    for i in range(n-1): q=i*3+2; f.append((q,q+3,o0+q+3,o0+q))
    return mesh('blade',v,f,m)
def cr(P,n=10):
    o=[]
    for i in range(len(P)-1):
        g=lambda k:P[min(max(k,0),len(P)-1)]; a,b,c,d=g(i-1),g(i),g(i+1),g(i+2)
        for j in range(n): t=j/n; o.append(tuple(.5*((2*b[q])+(c[q]-a[q])*t+(2*a[q]-5*b[q]+4*c[q]-d[q])*t*t+(3*b[q]-a[q]-3*c[q]+d[q])*t**3) for q in range(len(a))))
    return o+[tuple(P[-1])]
def hook(root=True):  # 리브의 갈고리 낫. 자루는 x축, 날은 끝에서 위로 솟아 앞으로 굽는다
    steel=mat('steel',(.34,.37,.42),(.52,.55,.6),metal=.85,rough=.32,bump=.12,scale=9); wood=mat('wood',(.05,.022,.016),(.13,.06,.035),rough=.5,bump=.4,scale=7,stretch=(1,9,9)); gold=mat('gold',(.55,.30,.09),(.75,.46,.15),metal=.9,rough=.32,bump=.3,scale=14)
    ps=[tube([(-4,0,0),(0,0,0)],.09,wood)]
    for x,w,r in ((-.10,.16,.115),(-.34,.06,.105),(-1.0,.14,.105),(-1.17,.05,.098)): o=lathe([(r*.86,-w/2),(r,-w/2+.02),(r*1.06,0),(r,w/2-.02),(r*.86,w/2)],gold,(x,0,0),24); o.rotation_euler=(0,math.pi/2,0); ps.append(o)
    outer=cr([(-.16,.05),(-.10,.42),(.22,.78),(.72,.90),(1.20,.70),(1.50,.28),(1.58,-.12)]); inner=cr([(.12,-.02),(.16,.22),(.36,.44),(.72,.52),(1.08,.40),(1.38,.12),(1.58,-.12)])
    ps.append(blade_mesh(outer,inner,steel,.06)); ps.append(blade_mesh(cr([(-.12,-.05),(-.10,-.22),(-.24,-.42)],6),cr([(.10,-.02),(.04,-.24),(-.24,-.42)],6),steel,.05)); return ps
def sprout(out):  # 가시 심기: 돌을 밀어 올리며 솟는 가시덩굴
    sc=start(12); world((.03,.06,.05),.6); st=STONE('stone',2.6); vine=mat('vine',(.05,.10,.035),(.13,.20,.06),rough=.5,bump=.5,scale=12); th=mat('thorn',(.30,.22,.10),(.52,.42,.2),rough=.4)
    for r in range(-3,9):
        for c in range(-6,7):
            x=c*.62+(.31 if r%2 else 0); y=r*.5; d=math.hypot(x,y-.1); up=max(0,.62-d*.55)*.42; box((x*(1+up*.35),y,-.09+up),(.57,.45,.18),st,(up*1.9*(1 if y>.1 else -1),-up*2.0*(1 if x>0 else -1),random.uniform(-.05,.05)),b=.035)
    V=[[(0,.1,-.2),(.05,.08,.35),(-.16,.05,.80),(.04,.02,1.22),(.36,.0,1.40),(.56,-.02,1.18),(.44,-.04,.98)],[(-.12,.05,-.2),(-.36,.0,.28),(-.80,-.02,.52),(-1.10,-.04,.96),(-.92,-.05,1.26),(-.70,-.05,1.10)],[(.14,.0,-.2),(.44,-.05,.22),(.86,-.08,.34),(1.16,-.10,.70),(1.02,-.10,.98)],[(-.06,-.05,-.2),(-.26,-.30,.14),(-.66,-.46,.10),(-.92,-.5,.32)],[(.10,-.1,-.2),(.30,-.36,.10),(.62,-.46,.05),(.80,-.5,.22)]]
    for k,P in enumerate(V):
        Q=cr(P,12); M=len(Q); tube(Q,.105 if k<3 else .075,vine,taper=[1.1-.92*(i/M)**1.2 for i in range(M)])
        for j,i in enumerate(range(13,M-4,8)):
            p=Vector(Q[i]); d=(Vector(Q[i+1])-Vector(Q[i-1])).normalized(); n=Vector((-d.z,0,d.x))*(1 if j%2 else -1); w=1.1-.92*(i/M)**1.2; L=.32*(.55+.45*w); r=.075*w; tube([p,p+n*L*.5+d*.05,p+n*L+d*.15],r,th,taper=[1,.55,.05])
    lamp('AREA',(-2.2,-2.6,3.0),170,(.78,.95,1),1.0,(0,0,.7)); lamp('AREA',(1.4,2.8,1.4),210,(.45,1,.40),1.0,(0,0,.7)); lamp('POINT',(0,.15,.12),14,(.55,1,.35),.12); lamp('AREA',(2.4,-2,.6),30,(1,.62,.3),.8,(.2,0,.4))
    finish(out,128,96,(0,-4.6,1.25),(0,0,.60),58,64,exposure=.15)
def arrows(out,W=640,H=440):
    sc=start(9); world((.035,.05,.10),.5); st=mat('road',(.035,.042,.06),(.085,.095,.125),rough=.30,bump=.8,scale=2.4,dist=.05); water=mat('wet',(.012,.016,.03),rough=.04); chalk=mat('chalk',(.55,.52,.47),(.75,.72,.66),rough=.9,bump=.8,scale=12)
    mesh('p',[(-30,-5,-.075),(30,-5,-.075),(30,60,-.075),(-30,60,-.075)],[(0,1,2,3)],water)
    y=-1.2;r=0
    while y<26:
        d=.62*random.uniform(.85,1.15); x=-16-(.45 if r%2 else 0)-y*.7
        while x<16+y*.7:
            w=random.uniform(.75,1.15); z=random.uniform(-.075,-.045)
            if random.random()<.06: z=-.17
            box((x+w/2,y+d/2,z),(w-.05,d-.05,.16),st,(random.uniform(-.03,.03),random.uniform(-.03,.03),random.uniform(-.02,.02)),b=.045); x+=w
        y+=d;r+=1
    for i in range(90):  # 스무 걸음 선. 닳아서 군데군데 끊긴다
        x=-12+i*.27+random.uniform(-.04,.04)
        if random.random()<.16: continue
        box((x,5.6+random.uniform(-.03,.03),.052),(random.uniform(.16,.28),random.uniform(.13,.19),.012),chalk,(0,0,random.uniform(-.1,.1)),b=0)
    steel=mat('steel',(.24,.27,.32),(.32,.35,.40),metal=.35,rough=.45,bump=.10,scale=5,dist=.01); wood=mat('shaft',(.10,.05,.025),(.26,.14,.07),rough=.5,bump=.4,scale=9,stretch=(1,8,8)); cord=mat('cord',(.34,.19,.08),(.55,.33,.15),rough=.8,bump=.4,scale=40); red=mat('fletch',(.20,.012,.015),(.50,.035,.03),rough=.75,bump=.5,scale=14,stretch=(8,1,1))
    def arrow(L=3.0,head=1.,tip=True):
        g=bpy.data.objects.new('a',None); sc.collection.objects.link(g); P=[tube([(0,0,0),(-L,0,0)],.034,wood)]
        if tip:
            h=head; o=[(.86*h,0),(.60*h,.13*h),(.30*h,.225*h),(-.16*h,.30*h),(-.02*h,.085*h),(-.03*h,.06*h)]; v=[(a,b,0) for a,b in o]+[(a,-b,0) for a,b in o[1:]][::-1]; n=len(v); v+=[(.66*h,0,.035),(-.03*h,0,.05),(.66*h,0,-.035),(-.03*h,0,-.05)]
            f=[]
            for i in range(n):
                j=(i+1)%n; mid=(v[i][0]+v[j][0])/2; q=0 if mid>.45*h else 1; f+=[(i,j,n+q),(j,i,n+2+q)]
            half=[k for k in range(n)]; f+=[(2,n,n+1),(n-2,n+1,n)]; P.append(mesh('h',v,f,steel)); P.append(tube([(.05,0,0),(-.16,0,0)],.055,steel))
        P+= [tube([(-.17-k*.032,.041*math.cos(a/16*math.tau),.041*math.sin(a/16*math.tau)) for a in range(17)],.013,cord) for k in range(6)]
        for a in (.5,.5+math.tau/3,.5+math.tau*2/3):
            c,s_=math.cos(a),math.sin(a); K=[(-L+.62,.03),(-L+.50,.13),(-L+.22,.20),(-L+.02,.21),(-L+.09,.13),(-L+.06,.03)]; P.append(mesh('f',[(x,r_*c,r_*s_) for x,r_ in K]+[(-L+.3,.03*c,.03*s_)],[(0,1,6),(1,2,6),(2,3,6),(3,4,6),(4,5,6)],red))
        P+= [tube([(-L+.66,.038*math.cos(a/16*math.tau),.038*math.sin(a/16*math.tau)) for a in range(17)],.016,cord),tube([(-L+.03,.038*math.cos(a/16*math.tau),.038*math.sin(a/16*math.tau)) for a in range(17)],.016,cord)]
        for o in P: o.parent=g
        return g
    a=arrow(1.95,1.75); a.location=(.02,1.62,.40); a.rotation_euler=(1.02,.13,-.24)
    for x,y_,L,rx,rz in ((-1.55,5.5,2.0,1.25,.5),(1.35,5.75,1.9,1.02,2.7),(2.35,7.2,2.0,1.3,.3),(-2.9,7.6,2.0,1.1,1.1),(-.35,8.9,2.0,1.38,2.2),(.75,11.,2.,1.2,.6),(-1.9,12.,2.,1.3,2.),(3.4,10.4,2.,1.15,2.4)):
        g=arrow(L,.8,False); g.location=(x,y_,-.05); g.rotation_euler=(0,rx,rz)
    wl=STONE('wall',1.4); wood2=mat('door',(.04,.022,.016),(.10,.055,.035),rough=.6,bump=.6,scale=4,stretch=(6,6,.7)); iron=mat('iron',(.03,.032,.04),metal=.8,rough=.5)
    ins=lambda x,z:abs(x)<1.75*(1 if z<2.6 else max(0,1-((z-2.6)/1.75)**2)**.5)
    box((-13.2,20.7,4.4),(22,.2,9.4),STONE('back')); box((13.2,20.7,4.4),(22,.2,9.4),STONE('back')); wall(wl,20,-38,38,-.1,9.2,1.35,.72,ins); [box((x*2.3,19.9,9.9),(1.35,.6,1.3),wl,b=.05) for x in range(-17,18)]; box((0,20.6,2.2),(3.8,.2,4.6),wood2,b=0)
    for i in range(-3,4): box((i*.5,20.42,2.2),(.46,.1,4.6),wood2,b=.04)
    for z in (1.1,3.0): box((0,20.33,z),(3.5,.06,.2),iron)
    N=13
    for i in range(N): t=math.pi*(i+.5)/N; box((2.02*math.cos(t),19.7,2.6+2.02*math.sin(t)),(.5,.4,.56),wl,(0,-t,0),b=.04)
    for s_ in (-1,1):
        for z in range(5): box((s_*2.02,19.7,.3+z*.55),(.5,.4,.52),wl,b=.04)
        box((s_*3.3,19.6,2.75),(.12,.2,.5),iron); lathe([(.05,0),(.28,.18),(.32,.4)],iron,(s_*3.3,19.35,2.95),14); lamp('POINT',(s_*3.3,18.9,3.75),420,(1,.45,.14),.25)
    lamp('AREA',(-5,10,10),900,(.50,.66,1),4,(0,6,0)); lamp('AREA',(3.2,4.5,2.4),46,(1,.52,.22),.5,(0,2,.1)); lamp('AREA',(-1.0,-1.6,2.0),15,(.62,.76,1),.6,(.4,1.6,.4)); lamp('AREA',(1.7,.2,1.9),30,(.70,.80,1),.5,(.9,1.5,.3)); lamp('AREA',(1.6,3.2,1.6),26,(1,.62,.3),.4,(.9,1.6,.3)); lamp('AREA',(-1.2,3.6,2.4),30,(.62,.78,1),.5,(.5,1.6,.4))
    from bpy_extras.object_utils import world_to_camera_view as wv
    cd=bpy.data.cameras.new('k'); co=bpy.data.objects.new('k',cd); co.location=(.12,-.95,1.55); aim(co,(.04,2.9,.80)); cd.lens=10.5; cd.sensor_fit='HORIZONTAL'; sc.collection.objects.link(co); sc.render.resolution_x=W; sc.render.resolution_y=H; bpy.context.view_layer.update()
    pt=lambda *p:(lambda q:(q[0]*W,(1-q[1])*H))(wv(sc,co,a.matrix_world@Vector(p))); json.dump({'flames':[[wv(sc,co,Vector((s_*3.3,19.35,3.35)))[0]*W,(1-wv(sc,co,Vector((s_*3.3,19.35,3.35)))[1])*H] for s_ in (-1,1)],'o':pt(.06,.21,.03),'x':pt(1.06,.21,.03),'y':pt(.06,-.21,.03)},open('head.json','w'))
    finish(out,W,H,(.12,-.95,1.55),(.04,2.9,.80),10.5,40,k=2,exposure=.35)
def marks(out,W=640,H=440):
    sc=start(21); world((.10,.07,.12),.5); st=mat('wall',(.055,.052,.072),(.135,.12,.14),rough=.7,bump=.95,scale=2.6,dist=.05); box((0,.45,2),(20,.2,9),STONE('back'))
    z=-1.6;r=0
    while z<5.6:
        h=.66*random.uniform(.9,1.1); x=-8-(.55 if r%2 else 0)
        while x<8: w=random.uniform(.95,1.45); box((x+w/2,random.uniform(-.035,.035),z+h/2),(w-.035,.5,h-.035),st,(random.uniform(-.015,.015),0,random.uniform(-.02,.02)),b=.05); x+=w
        z+=h;r+=1
    ch=mat('chalk',(.62,.58,.50),(.80,.76,.68),rough=.9,bump=.8,scale=14)
    for i in range(120):
        x=-7.2+i*.12+random.uniform(-.02,.02)
        if random.random()<.07: continue
        box((x,-.285,1.93+.012*math.sin(i*.4)+random.uniform(-.008,.008)),(random.uniform(.10,.16),.03,random.uniform(.045,.075)),ch,b=0)
    wood=mat('shaft',(.10,.05,.025),(.26,.14,.07),rough=.5,bump=.4,scale=9,stretch=(1,8,8)); cord=mat('cord',(.34,.19,.08),(.55,.33,.15),rough=.8); red=mat('fletch',(.20,.012,.015),(.50,.035,.03),rough=.75,bump=.5,scale=14,stretch=(8,1,1)); steel=mat('steel',(.30,.33,.38),metal=.7,rough=.4); dark=mat('hole',(.008,.006,.01),rough=1)
    def stuck(x,z,L,dx,dz,whole=True):
        a=Vector((x,-.2,z)); d=Vector((dx,-1,dz)).normalized(); tube([a,a+d*L],.032,wood); lathe([(0,0),(.10,.0),(.075,.02),(0,.03)],dark,(x,-.27,z),12).rotation_euler=(math.pi/2,0,0); tube([a+d*.03,a+d*.16],.05,steel)
        if whole:
            q=d.to_track_quat('X','Z')
            for k in range(3):
                o=mesh('f',[(L-.60,0,.03),(L-.48,0,.13),(L-.2,0,.19),(L-.0,0,.20),(L-.07,0,.12),(L-.05,0,.03)],[(0,1,2,3,4,5)],red); o.location=a; o.rotation_mode='QUATERNION'; from mathutils import Quaternion; o.rotation_quaternion=q@Quaternion((1,0,0),k*math.tau/3+.4)
            for e in (.64,.02): tube([a+d*(L-e-.03),a+d*(L-e)],.042,cord)
        else:
            e=a+d*L
            for k in range(4): t=k*1.6; tube([e,e+d*.10+Vector((.03*math.cos(t),0,.03*math.sin(t)))],.012,wood,taper=[1,.2])
    for q in ((-1.15,2.55,1.9,-.62,.38),(.35,2.42,1.7,-.45,.50),(1.55,2.95,1.8,-.75,.30),(-3.4,2.7,1.8,-.4,.4),(3.9,2.5,1.7,-.7,.42),(-5.2,2.9,1.7,-.3,.3)): stuck(*q)
    for q in ((-.42,2.95,.55,-.5,.3),(-1.95,2.30,.42,-.4,.4),(.98,2.28,.50,-.6,.5),(2.7,2.4,.5,-.5,.2),(-2.8,3.3,.5,-.4,.3),(5.0,3.1,.5,-.4,.3)): stuck(*q,False)
    random.seed(5); nick=mat('nick',(.012,.01,.018),rough=1)
    for cx,cz,n in ((.95,1.35,13),(1.25,.95,10),(-1.75,1.25,9),(3.3,1.3,10),(-4.1,1.1,9)):  # 수십 겹의 칼자국
        for i in range(n): x=cx+(i-n/2)*.085+random.uniform(-.02,.02); L=random.uniform(.24,.42); o=box((x,-.272,cz+random.uniform(-.04,.04)),(.020,.03,L),nick,(0,random.uniform(.12,.34),0),b=0)
    lamp('AREA',(3.6,-1.5,3.6),240,(1,.50,.20),.5,(0,0,1.7)); lamp('AREA',(-4.6,-4.2,4.6),190,(.62,.52,.95),2.5,(0,0,1.6)); lamp('AREA',(-6.4,-1.6,2.6),90,(1,.55,.26),.5,(-4,0,1.8)); lamp('AREA',(7.5,-1.6,3.2),120,(1,.5,.2),.5,(5,0,1.8))
    from bpy_extras.object_utils import world_to_camera_view as wv
    finish(out,W,H,(.15,-5.2,1.35),(0,0,1.78),23,40,k=2,exposure=.45)
if __name__=='__main__': globals()[sys.argv[1]](sys.argv[2])

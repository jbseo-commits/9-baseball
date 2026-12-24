from hero import *
def wheat(m,x,y,z,h,lean,k='cord'):
    p=V3((x,y,z)); q=p+V3((lean*.4,0,h*.6)); r=p+V3((lean,0,h)); tube([p,q,r],.018,m['vine']); d=(r-q).normalized()
    for i in range(7): c=r-d*(i*.055); s=-1 if i%2 else 1; tube([c,c+V3((s*.075,-.02,.09))],.030,m[k],taper=[1,.2])
def bindLatch():
    m=begin(61,(.03,.05,.05)); planks(m,y=.2,n=5); I=m['iron']; 
    for x in (-1.0,1.05): box((x,.08,-.05),(1.0,.10,.62),I,b=.03); [ball(.06,m['gold'],(x+a*.36,.0,-.05+b*.20)) for a in (-1,1) for b in (-1,1)]
    tube(curve([(-.62,.0,.10),(-.40,-.25,.16),(.05,-.36,.20),(.52,-.32,.14),(.74,-.26,-.12),(.60,-.26,-.36),(.36,-.28,-.30)],10),.085,m['steel'],taper=[1.2-.7*i/60 for i in range(61)]); ring(.27,.07,I,(.66,-.16,-.02),(0,W2-.5,0),30); lamp('POINT',(.6,-.9,.1),14,(.6,1,.4),.1)
    key((-2.5,-3,3),280,(.82,.95,.92)); warm((2.8,-2,-.4),110); end('bindLatch',(0,-5,.05),(0,0,-.02),46)
def bindShaft():
    m=begin(62,(.03,.06,.05)); floor(m,-1.15); g=grp(hook2(m),(-.10,0,.40),(0,-W2,0),.72); random.seed(3)
    for r,n in ((.55,9),(.98,14)):
        for i in range(n): a=i/n*math.tau+r; box((r*math.cos(a),r*.62*math.sin(a),-1.0),(.20,.16,random.uniform(.18,.34)),m['stone'],(random.uniform(-.25,.25),random.uniform(-.25,.25),a),b=.04)
    ring(.76,.022,m['green'],(0,0,-.98),sq=.62); lamp('POINT',(0,-.7,-.7),30,(.45,1,.35),.1); key((-2.5,-3,3.2),280,(.85,.95,1)); rim((2,3,2),240,(.4,1,.45)); end('bindShaft',(0,-5.4,.55),(.12,0,.06),48)
def hookBind():
    m=begin(63,(.03,.05,.05)); grp(hook2(m),(-.95,0,-.35),(0,-.28,0),1.0); chain(m,(.02,-.10,.62),(2.8,-.5,1.15),s=1.0); chain(m,(-.30,.15,.42),(-2.6,.6,1.35),s=1.0); lamp('POINT',(-.2,-.8,.45),18,(.7,1,.4),.1); key((-2.4,-3,3),300,(.85,.95,1)); rim((2,2.6,1),260,(.35,1,.4)); warm((2.4,-2.4,-.8),70); end('hookBind',(0,-5,.2),(0,0,.12),50)
def hookBindGuard():
    m=begin(64,(.04,.05,.04)); rod((-3,.0,-.95),(3,.0,.95),.20,m['wood']); d=V3((3,0,.95)).normalized(); u=V3((-d.z,0,d.x)); Q=[]
    for i in range(22*4+1): a=i/22*math.tau; c=d*(-.46+i*.0105); Q.append(c+u*.29*math.cos(a)+V3((0,.29*math.sin(a),0)))
    rope(m,Q,.10); rope(m,curve([(-.62,-.30,.15),(-.30,-.52,.42),(.18,-.56,.30),(.40,-.52,-.10),(.10,-.58,-.36),(-.28,-.56,-.16),(-.05,-.62,.22),(.45,-.56,.46),(1.05,-.4,.52),(1.45,-.3,.28)],14),.10); rope(m,curve([(-.55,-.35,-.42),(-.8,-.4,-.75),(-.62,-.4,-1.15),(-.75,-.4,-1.5)],14),.10)
    for x in (-1.55,1.55): o=lathe([(.24,-.10),(.27,0),(.24,.10)],m['gold'],d*x,28); o.rotation_mode='QUATERNION'; o.rotation_quaternion=d.to_track_quat('Z','Y')
    key((-2.4,-3,3),300,(.95,.95,.9)); rim((2,2.6,1.2),260,(.4,1,.45)); warm((2.6,-2.4,-.6),70); end('hookBind-guard',(0,-5,.1),(0,0,.0),50)
def hookBindRetreat():
    m=begin(65,(.03,.05,.05)); I='iron'
    for s in (-1,1):
        P=[(s*(.18+.95*math.sin(t)**.8 if 0<t<math.pi else .18),0,.52*math.cos(t)) for t in [.0+i/20*math.pi for i in range(21)]]; o=tube(P,.165,m[I]); o.location=(s*.18,0,.05); o.rotation_euler=(0,s*.22,0)
        for q in (0,20): e=lathe([(0,0),(.15,0),(.16,.05),(0,.09)],m['hot'],V3(P[q])+V3((s*.18-s*.04,0,.05)),14); e.rotation_euler=(0,-s*W2,0)
        k=link(m,I,.80,.46,.15); k.location=(s*1.75,0,.05-s*.12); k.rotation_euler=(1.2,s*.22,0)
    random.seed(4); [shard(m,I,(random.uniform(-.45,.45),random.uniform(-.7,-.1),random.uniform(-.5,.7)),(random.uniform(-1,1),-.5,random.uniform(-1,1)),random.uniform(.10,.28),.05) for _ in range(14)]
    for z in (.52,-.46): lamp('POINT',(0,-.6,z),18,(1,.6,.25),.08)
    key((-2.4,-3,3),290,(.85,.95,1)); rim((2,2.8,1.4),240,(.35,1,.45)); end('hookBind-retreat',(0,-5,.3),(0,0,.04),50)
def hookReapCrush():
    m=begin(66,(.03,.06,.04)); floor(m,-1.0,k='earth',bw=1.4,bd=.9); random.seed(5)
    for i in range(17):
        x=random.uniform(-2.4,2.4); y=random.uniform(.5,2.6); h=random.uniform(.9,1.9); s=random.choice((-1,1)); P=curve([(x,y,-1.1),(x+s*.15,y,-1.0+h*.4),(x+s*.42,y,-1.0+h*.8),(x+s*.22,y,-1.0+h)],8); M_=len(P); tube(P,.07,m['vine'],taper=[1.1-.85*k/M_ for k in range(M_)])
        for j in range(4,M_-2,5): p=V3(P[j]); d=V3((random.choice((-1,1)),-.3,.25)).normalized(); tube([p,p+d*.20],.045,m['thorn'],taper=[1,.05])
    for i in range(15): x=-1.9+i*.27; y=-.35+.25*math.sin(i); o=rod((x,y,-1.05),(x+.03,y,-.80),.065,m['vine']); ball(.055,m['green'],(x+.03,y,-.79),.35)
    P=curve([(-2.2,-.7,-.78),(-1.1,-1.1,-.60),(.2,-1.2,-.48),(1.3,-.9,-.28),(2.0,-.4,.10)],12); n=len(P); v=[];f=[]
    for i,p in enumerate(P): w=.17*math.sin(math.pi*(i+1)/(n+1))**.7*(.5+i/n); v+=[(p[0],p[1],p[2]-w),(p[0],p[1],p[2]+w)]
    mesh('arc',v,[(2*i,2*i+1,2*i+3,2*i+2) for i in range(n-1)],m['green']); [shard(m,'vine',(random.uniform(-1.4,1.4),-.9,random.uniform(-.3,.6)),(random.uniform(-1,1),0,random.uniform(-.4,1)),random.uniform(.16,.34),.04) for _ in range(12)]
    lamp('POINT',(.2,-1.6,-.2),40,(.5,1,.35),.15); key((-2.6,-3,3),240,(.85,.95,1)); rim((1.5,4,2),260,(.4,1,.5)); end('hookReap-crush',(0,-5,.35),(0,0,-.05),50)
def hookReapRip():
    m=begin(67,(.03,.06,.04))
    for i in range(5):
        a=i/5*math.tau+.2; o=cr([(.30,.0),(.50,.42),(.95,.62),(1.32,.42),(1.50,.0)],8); q=cr([(.36,-.12),(.62,.18),(.95,.34),(1.24,.24),(1.50,.0)],8); k=dict(m); g=blade_mesh(o,q,m['steel'] if i<4 else m['steel'],.06); g.location=(0,.04*i,.04); g.rotation_euler=(0,a,0)
        P=[(1.52*math.cos(b),.1,.04-1.52*math.sin(b)) for b in [a-.05-.05*k_ for k_ in range(18)]]; tube(P,.05,m['green'],taper=[1.1-1.05*k_/18 for k_ in range(18)])
    ball(.22,m['gold'],(0,-.08,.04),.8); ring(.33,.05,m['wood'],(0,-.02,.04),(W2,0,0),28); lamp('POINT',(0,-.9,.04),22,(.5,1,.4),.1); key((-2.4,-3.2,3),290,(.88,.96,1)); rim((2,2.4,1.4),240,(.4,1,.45)); end('hookReap-rip',(0,-5,.05),(0,0,.04),50)
def leverGuard():
    m=begin(68,(.04,.05,.05)); floor(m,-1.0); random.seed(6); o=lathe([(0,-.70),(.48,-.62),(.78,-.28),(.80,.10),(.58,.48),(.24,.66),(0,.68)],m['stone'],(-1.02,.05,.30),15); o.rotation_euler=(.25,.35,.6); o.scale=(1.05,.95,.92)
    f=plate([(-.42,-1.0),(.42,-1.0),(.12,-.42),(-.12,-.42)],m['stone'],.7); f.location=(.12,0,0); k=f.modifiers.new('b','BEVEL'); k.width=.05
    a=V3((-1.75,-.12,.02)); b=V3((2.1,-.12,-.86)); a,b=V3((-1.55,-.12,-.72)),V3((1.75,-.12,.62)); a=V3((-1.70,-.10,-.10)); b=V3((2.0,-.10,-.66)); rod(a,b,.095,m['wood']); d=(b-a).normalized()
    for t,k_,w,r in ((.92,'gold',.16,.13),(.80,'gold',.06,.125),(.50,'iron',.14,.13)): c=lathe([(r*.88,-w/2),(r,0),(r*.88,w/2)],m[k_],a+(b-a)*t,24); c.rotation_mode='QUATERNION'; c.rotation_quaternion=d.to_track_quat('Z','Y')
    tube(curve([(1.62,-.3,-1.0),(1.78,-.35,-.80),(1.90,-.3,-.98)],8),.02,m['green']); P=curve([(1.2,-.5,.30),(1.55,-.5,.10),(1.72,-.5,-.30)],10); tube(P,.05,m['green'],taper=[.2+1.0*i/len(P) for i in range(len(P))])
    [box((-1.0+random.uniform(-.6,.6),-.5+random.uniform(-.2,.2),-.90+random.uniform(0,.3)),(random.uniform(.06,.15),)*3,m['stone'],[random.uniform(-1,1) for _ in range(3)],b=.02) for _ in range(12)]
    lamp('POINT',(.1,-.9,-.3),14,(.6,1,.4),.1); key((-2.6,-3,3),320,(.85,.95,1)); rim((2.2,2.8,2),240,(.45,1,.55)); warm((2.6,-2,.4),60); end('leverGuard',(0,-5,.35),(.05,0,-.12),50)
def livFurl():
    m=begin(69,(.03,.05,.06)); floor(m,-1.2); backwall(m,.9,x=5); grp(hook2(m),(.10,.36,.62),(-.16,-W2-.16,0),.80); cloth_strip(m,curve([(-.14,.22,.16),(.10,.05,.05),(-.10,-.02,-.08),(.14,-.02,-.22),(-.06,-.02,-.36),(.30,-.1,-.50),(.52,-.15,-.82),(.48,-.15,-1.05)]),.26,k='leaf',wave=.02)
    lathe([(0,-1.1),(.30,-1.1),(.34,-.9),(.34,-.45),(.31,-.40),(.28,-.45),(.28,-.6),(0,-.62)],m['wood'],(1.15,.2,0),24); [ring(.345,.022,m['iron'],(1.15,.2,z),n=26) for z in (-.98,-.55)]; [wheat(m,1.0+i*.10,.2+.05*(i%2),-.65,.75+.12*(i%3),.10*(i-1.5),'thorn') for i in range(4)]
    lamp('AREA',(-2.4,-2.0,3.4),260,(.72,.88,1),.6,(0,0,-.2)); warm((2.6,-2.4,.6),170); end('livFurl',(0,-5,.35),(.12,0,-.02),50)
def livHarvest():
    m=begin(70,(.03,.05,.05)); floor(m,-1.3,k='earth',bw=1.5,bd=1); moon=lathe([(1.18*math.sin(math.pi*i/20),-1.18*math.cos(math.pi*i/20)) for i in range(21)],m['moon'],(.15,4.5,.55),50); random.seed(8)
    for i in range(30): x=-2.6+i*.18+random.uniform(-.05,.05); wheat(m,x,random.uniform(.6,1.6),-1.3,random.uniform(.65,1.15),random.uniform(-.12,.2))
    for i in range(9): x=random.uniform(-1.4,1.5); wheat(m,x,-.4,random.uniform(-.7,.5),.55,random.uniform(-.7,.7))
    grp(hook2(m),(-.62,0,.18),(0,-.46,0),1.10); key((-2.4,-3,3),250,(.95,.95,.85)); rim((.5,3.4,1.6),320,(1,.90,.55)); warm((2.6,-2,-.8),60); end('livHarvest',(0,-5,-.1),(0,0,.0),50)
def livReap():
    m=begin(71,(.03,.05,.04)); box((0,.2,-1.08),(5,2.4,.24),m['wood'],b=.03); random.seed(9)
    for i in range(13):
        a=(i-6)*.105; x=a*.35; P=curve([(-1.55,.1+random.uniform(-.2,.2),-.62+a*1.3),(-.6,.05,-.52+a*.75),(0,random.uniform(-.2,.2),-.45+a*.42),(.75,.0,-.30+a*.85),(1.5+random.uniform(-.2,.2),0,-.02+a*1.9)],7); M_=len(P); tube(P,.055,m['vine'],taper=[1.1-.6*k/M_ for k in range(M_)])
        for j in range(3,M_-1,5): p=V3(P[j]); d=V3((.25,random.uniform(-1,-.1),random.choice((-1,1)))).normalized(); tube([p,p+d*.19],.040,m['thorn'],taper=[1,.05])
    Q=[(-.12+i*.0060,.34*math.sin(i/16*math.tau),-.45+.34*math.cos(i/16*math.tau)) for i in range(16*4)]; rope(m,[(x,y*1.1,z) for x,y,z in Q],.075,k='cloth'); cloth_strip(m,curve([(.10,-.40,-.42),(.32,-.52,-.62),(.26,-.55,-.92),(.48,-.60,-1.0)]),.16,wave=.02,ax=(1,0,0))
    lamp('POINT',(1.2,-.8,.4),22,(.5,1,.35),.1); key((-2.4,-3,3.2),300,(.9,.97,1)); rim((2,2.6,1.6),240,(.4,1,.45)); warm((2.6,-2.4,.0),60); end('livReap',(0,-5,.55),(0,0,-.30),50)
def livSweep():
    m=begin(72,(.03,.05,.05)); floor(m,-.92,k='earth',bw=1.5,bd=1); random.seed(10)
    for i in range(95):
        x=random.uniform(-2.7,2.7); y=random.uniform(-.9,2.6); cut=y<.35 and x<.45; h=random.uniform(.12,.2) if cut else random.uniform(.6,1.1); tube([(x,y,-.95),(x+.05,y,-.95+h*.6),(x+random.uniform(-.1,.3)*h,y,-.95+h)],.035,m['leaf'],taper=[1,.9,.9] if cut else [1,.7,.1])
    g=grp(hook2(m),(-.70,-.55,-.56),(W2-.30,0,.16),1.05); [tube([(p:=V3((random.uniform(-1.2,1.3),-.5,random.uniform(-.4,.75)))),p+V3((random.uniform(-.25,.25),0,random.uniform(-.2,.25)))],.03,m['leaf'],taper=[1,.2]) for _ in range(20)]
    key((-2.6,-3,2.8),260,(.88,.96,1)); rim((2,3.4,1.6),300,(.75,1,.5)); warm((2.8,-1.6,.3),70); end('livSweep',(0,-5,.55),(0,0,-.30),50)
def livWhirl():
    m=begin(73,(.03,.06,.05)); random.seed(11); grp(hook2(m),(.28,0,.16),(0,-.80,0),.80)
    for R,a0,n,w in ((1.30,.2,40,.060),(1.12,2.4,34,.045),(1.42,3.9,36,.050)): tube([(R*1.1*math.cos(a0+i*.05),-.35*math.sin(a0+i*.05+.4),.05+R*.86*math.sin(a0+i*.05)) for i in range(n)],w,m['green'],taper=[max(.05,math.sin(i/(n-1)*math.pi)) for i in range(n)])
    for i in range(18): a=random.uniform(0,math.tau); r=random.uniform(.9,1.6); p=V3((r*1.1*math.cos(a),random.uniform(-.5,.2),.05+r*.8*math.sin(a))); t=V3((-math.sin(a),0,math.cos(a))); u=V3((math.cos(a),.4,math.sin(a))); s=random.uniform(.08,.15); mesh('lf',[p-t*s,p+u*s*.5,p+t*s*1.3,p-u*s*.5],[(0,1,2),(0,2,3),(2,1,0),(3,2,0)],m['leaf'])
    lamp('POINT',(0,-.9,.1),20,(.5,1,.4),.1); key((-2.4,-3,3),290,(.88,.96,1)); rim((2,2.6,1.4),250,(.4,1,.45)); end('livWhirl',(0,-5,.1),(0,0,.05),50)
def reapBack():
    m=begin(74,(.03,.05,.05)); random.seed(12); C=V3((-.05,-.1,-.62)); 
    for i in range(13):
        a0=i/13*math.tau; a1=(i+.94)/13*math.tau; 
        for r0,r1,l in ((.16,.80,.16),(.86,1.75,.05),(1.82,3.2,0)): P=[(r0*math.cos(a0),r0*math.sin(a0)),(r1*math.cos(a0),r1*math.sin(a0)),(r1*math.cos(a1),r1*math.sin(a1)),(r0*math.cos(a1),r0*math.sin(a1))]; q=l*random.uniform(.5,1.5); v=[(C.x+x,C.y+y,-.72+(q if math.hypot(x,y)>.5*(r0+r1) else 0)) for x,y in P]; v+=[(x,y,-1.1) for x,y,z in v]; mesh('sl',v,[(0,1,2,3),(0,4,5,1),(1,5,6,2),(2,6,7,3),(3,7,4,0)],m['stone'])
    lathe([(0,-.98),(1.95,-.98),(1.95,-1.0)],m['green'],(C.x,C.y,0),40); mesh('p',[(-19,-9,-1.05),(19,-9,-1.05),(19,30,-1.05),(-19,30,-1.05)],[(0,1,2,3)],m['void']); rod(C+V3((0,0,-.05)),C+V3((.75,.35,3.0)),.115,m['wood']); d=V3((.75,.35,3.0)).normalized()
    for t,w,r in ((.10,.20,.16),(.62,.07,.145),(1.25,.07,.145)): o=lathe([(r*.86,-w/2),(r,0),(r*.86,w/2)],m['gold'],C+d*t,26); o.rotation_mode='QUATERNION'; o.rotation_quaternion=d.to_track_quat('Z','Y')
    [box(C+V3((random.uniform(-.9,.9),random.uniform(-.5,.4),random.uniform(.05,.8))),(random.uniform(.07,.17),)*3,m['stone'],[random.uniform(-1,1) for _ in range(3)],b=.02) for _ in range(16)]
    lamp('POINT',C+V3((0,-.7,.35)),30,(.55,1,.4),.1); key((-2.6,-3,3.2),300,(.88,.96,1)); rim((2,3,2),240,(.45,1,.5)); end('reapBack',(0,-4.8,1.5),(0,0,-.18),50)
def reapRoot():
    m=begin(75,(.03,.06,.05)); random.seed(13); floor(m,-1.2)
    for i in range(9):
        x=-2.2+i*.55; s=random.choice((-1,1)); P=curve([(x,random.uniform(-.1,.3),-1.3),(x+s*.22,random.uniform(-.2,.2),-.55),(x-s*.28,random.uniform(-.25,.2),.15),(x+s*.20,random.uniform(-.2,.2),.80),(x-s*.35,.1,1.6)],8); M_=len(P); r=random.uniform(.08,.13); tube(P,r,m['wood'] if i%3 else m['vine'],taper=[1.3-.6*k/M_ for k in range(M_)])
        for j in range(3,M_-2,5): p=V3(P[j]); d=V3((random.choice((-1,1)),-.7,random.uniform(-.2,.5))).normalized(); tube([p,p+d*.27],.055,m['thorn'],taper=[1,.05])
    for z,s in ((-.40,1),(.45,-1)): P=curve([(-2.6,-.25,z),(-1.2,-.4,z+.22*s),(0,-.35,z-.15*s),(1.2,-.4,z+.2*s),(2.6,-.25,z-.1)],9); tube(P,.11,m['wood'])
    box((0,2.6,.3),(9,.02,6.0),m['deepgreen'],b=0); lamp('AREA',(0,1.8,.4),200,(.6,1,.45),1.6,(0,-1,.1)); grp(arrow2(m,1.6,.6),(-.42,-.62,.12),(0,.12,.75),1.0); key((-2.6,-3,3),280,(.88,.96,1)); warm((2.8,-2.4,-.4),80); end('reapRoot',(0,-5,.2),(0,0,.0),50)
def lantern(m,l,s=1.):
    ps=[box((0,0,0),(.26,.26,.36),m['hot'],b=.02),box((0,0,-.22),(.40,.40,.06),m['iron']),box((0,0,.22),(.40,.40,.06),m['iron']),lathe([(.24,.24),(.10,.36),(.03,.42)],m['iron'],n=4),ring(.10,.02,m['iron'],(0,0,.50),(W2,0,0),16)]+[rod((a*.16,b*.16,-.2),(a*.16,b*.16,.2),.022,m['iron']) for a in (-1,1) for b in (-1,1)]; return grp(ps,l,(0,0,.4),s)
def resetHook():
    m=begin(76,(.04,.04,.05)); backwall(m,.9,x=5); box((0,.62,.98),(3.6,.16,.24),m['wood'],b=.03)
    for x in (-1.25,-.35,.55): rod((x,.55,.98),(x,.12,1.06),.055,m['wood']); ball(.075,m['gold'],(x,.10,1.07))
    grp(hook2(m),(-.12,.18,.62),(.0,W2+.02,0),.80) ; g=lantern(m,(1.22,.1,.36),1.15); rod((1.22,.55,1.02),(1.22,.08,1.02),.04,m['iron']); lamp('POINT',(1.15,-.45,.34),60,(1,.55,.2),.1); key((-2.8,-3,2.8),210,(.7,.86,1)); rope(m,[(-1.25+.24*math.sin(a),.12-.04*math.cos(a*2),.80-.30*(1-math.cos(a))) for a in [i/60*math.tau*2 for i in range(61)]],.055); end('resetHook',(0,-5,.15),(0,0,.0),50)
def shaftGuard():
    m=begin(77,(.03,.05,.05)); 
    for s in (-1,1):
        for z in range(-3,4): box((s*1.75,.3,z*.62),(1.05,.7,.59),m['stone'],(random.uniform(-.02,.02),0,random.uniform(-.03,.03)),b=.05)
    box((0,3,0),(6,.05,6),m['deepgreen'],b=0); rod((-2.6,-.25,.02),(2.6,-.25,.10),.115,m['wood']); 
    for x,w,r in ((-1.0,.22,.15),(-.70,.06,.14),(1.0,.22,.15),(.70,.06,.14)): o=lathe([(r*.88,-w/2),(r,0),(r*.88,w/2)],m['gold'],(x,-.25,.055+x*.015),26); o.rotation_euler=(0,W2,0); ps=o
    for x,z,a,b in ((-.42,.10,.55,.32),(.02,.12,.30,-.25),(.40,.11,.62,.12)): grp(arrow2(m,1.5,tip=False),(x,-.34,z),(0,a,W2-.55+b),.95)
    random.seed(3); [shard(m,'wood',(random.uniform(-.6,.6),-.45,random.uniform(0,.3)),(random.uniform(-1,1),-.7,random.uniform(-.2,1)),.2,.03) for _ in range(9)]; key((-2.4,-3.2,3),300,(.88,.96,1)); warm((2.6,-2.4,.4),110); lamp('AREA',(0,2.6,1.5),200,(.5,1,.5),1.5,(0,0,0)); end('shaftGuard',(0,-5,.25),(0,0,.08),50)
def hingeRing():
    m=begin(78,(.03,.05,.05)); planks(m,y=.3,n=5); I=m['iron']
    for x in (-.95,.95): box((x,.14,.05),(.52,.12,1.05),I,b=.03); [ball(.06,m['gold'],(x,.06,.05+z)) for z in (-.38,.38)]; ring(.30,.075,I,(x,-.12,.05),(0,W2,0),30)
    rod((-2.0,-.12,.03),(2.0,-.12,.09),.12,m['steel']); [ball(.17,m['gold'],(x,-.12,.06)) for x in (-1.95,1.95)]; ring(.34,.07,m['gold'],(0,-.10,-.42),(W2-.2,0,0),32); ball(.10,m['gold'],(0,.10,-.08)); grp(arrow2(m,1.7,.75),(.12,-.36,.18),(0,.50,W2-.30),1.0); lamp('POINT',(.1,-.9,.2),18,(1,.7,.35),.1); key((-2.5,-3,3),290,(.85,.95,1)); rim((2,-1,2.6),90,(.5,1,.5)); end('hingeRing',(0,-5,.1),(0,0,.0),50)
def latchCenter():
    m=begin(79,(.03,.05,.05)); g=[ring(1.12,.13,m['wood'],(0,0,0),(W2,0,0),56),ring(1.27,.035,m['iron'],(0,0,0),(W2,0,0),56)]
    for i in range(10): a=i/10*math.tau+.15; g.append(tube([(.24*math.cos(a),0,.24*math.sin(a)),(.65*math.cos(a),0,.65*math.sin(a)),(1.08*math.cos(a),0,1.08*math.sin(a))],.06,m['wood'],taper=[1.3,.85,1.1]))
    for r,y,k in ((.34,-.05,'iron'),(.27,-.20,'gold')): o=lathe([(0,-.14),(r*.9,-.12),(r,-.04),(r,.12),(0,.14)],m[k],(0,y,0),36); o.rotation_euler=(W2,0,0); g.append(o)
    o=lathe([(0,-.05),(.13,-.03),(.13,.05),(0,.06)],m['green'],(0,-.37,0),24); o.rotation_euler=(W2,0,0); g.append(o); grp(g,(0,0,.05),(0,0,-.42)); [rod((s*.0+.0,.2,0),(0,1.4,0),.12,m['iron']) for s in (1,)]; lamp('POINT',(-.1,-1.0,.05),26,(.55,1,.4),.1); key((-2.4,-3.2,3),300,(.9,.96,1)); rim((2.2,2.4,1.4),240,(.4,1,.45)); warm((2.6,-2.4,-.8),70); floor(m,-1.3); end('latchCenter',(0,-5,.3),(0,0,.03),50)
def lowReap():
    m=begin(80,(.04,.05,.04)); random.seed(14); floor(m,-1.35,k='earth',bw=1.4,bd=.9); o=lathe([(0,-.35),(.28,-.30),(.44,-.08),(.40,.10),(.18,.20),(0,.20)],m['earth'],(0,0,.02),16); o.scale=(1.1,.9,1)
    for i in range(15):
        a=random.uniform(0,math.tau); r=random.uniform(.4,.85); P=curve([(.12*math.cos(a),.1*math.sin(a),-.12),(.30*math.cos(a),.25*math.sin(a),-.42),(r*.8*math.cos(a+.4),r*.6*math.sin(a+.4),-.75),(r*math.cos(a+.2),r*.6*math.sin(a+.2),-1.0-random.uniform(0,.25))],7); M_=len(P); tube(P,.055,m['wood'],taper=[1.3-1.2*k/M_ for k in range(M_)])
    for i in range(5):
        s=(i-2)*.32; P=curve([(s*.2,0,.15),(s*.8,-.05,.62),(s*1.7,-.1,.95+.12*(2-abs(i-2))),(s*2.4,-.1,.86)],8); M_=len(P); tube(P,.065,m['vine'],taper=[1.2-.95*k/M_ for k in range(M_)])
        for j in range(5,M_-2,6): p=V3(P[j]); d=V3((random.choice((-1,1)),-.4,.4)).normalized(); tube([p,p+d*.20],.045,m['thorn'],taper=[1,.05])
    [box((random.uniform(-.9,.9),random.uniform(-.5,.3),random.uniform(-.9,-.1)),(random.uniform(.04,.12),)*3,m['earth'],[random.uniform(-1,1) for _ in range(3)],b=.01) for _ in range(20)]
    P=curve([(-1.9,-.5,-.55),(-.8,-.8,-.95),(.5,-.8,-1.0),(1.7,-.5,-.5)],12); tube(P,.06,m['green'],taper=[max(.05,math.sin(i/(len(P)-1)*math.pi)) for i in range(len(P))]); lamp('POINT',(0,-1.0,-.7),24,(.5,1,.35),.1); key((-2.5,-3,3),300,(.92,.96,1)); rim((2,2.6,1.6),260,(.45,1,.5)); warm((2.6,-2.4,.2),60); end('lowReap',(0,-5,.05),(0,0,-.05),50)
def rootCross():
    m=begin(81,(.03,.06,.05)); random.seed(15); floor(m,-.95); rod((0,0,-1.0),(0,0,2.2),.12,m['wood']); 
    for z in (.55,.80,1.2): o=lathe([(.13,-.05),(.15,0),(.13,.05)],m['gold'],(0,0,z),24)
    for i in range(12):
        a=i/12*math.tau+random.uniform(-.15,.15); r=random.uniform(1.0,1.9); P=curve([(.03*math.cos(a),.03*math.sin(a),.30-random.uniform(0,.35)),(.24*math.cos(a),.22*math.sin(a),-.30),(.62*math.cos(a+.15),.52*math.sin(a+.15),-.74),(r*.75*math.cos(a+.05),r*.6*math.sin(a+.05),-.68),(r*math.cos(a+.2),r*.75*math.sin(a+.2),-.98)],8); M_=len(P); tube(P,.10,m['wood'],taper=[1.0-.75*k/M_ for k in range(M_)])
    ring(1.35,.022,m['green'],(0,0,-.80),sq=.70,n=60); lamp('POINT',(.2,-1.1,-.45),30,(.5,1,.38),.12); key((-2.6,-3,3),300,(.9,.96,1)); rim((2,3,2),260,(.42,1,.5)); warm((2.6,-2.2,.6),60); end('rootCross',(0,-5,.75),(0,0,-.10),50)
if __name__=='__main__':
    for n in sys.argv[1:]: globals()[n]()

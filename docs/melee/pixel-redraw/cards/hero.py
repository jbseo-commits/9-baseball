from props import *
W2=math.pi/2
def planks(m,z0=-2,h=4,y=0,n=4,w=.52,k='wood',vert=True): return [box((i*w,y,0) if vert else (0,y,i*w),(w-.03,.16,h) if vert else (h,.16,w-.03),m[k],b=.025) for i in range(-n,n+1)]
def glint(l,c=(1,.3,.2),e=20): return lamp('POINT',l,e,c,.08)
def heroNotch():
    m=begin(31,(.05,.02,.03)); L=3.2; w=.52; N=[(-.62,.20),(.05,.26),(.72,.18)]; top=[(-L,w)]
    for x,d in N: top+=[(x-.13,w),(x-.02,w-d),(x+.10,w)]
    top.append((L,w)); n=len(top); v=[];f=[]
    for x,z in top: v+=[(x,0,z),(x,-.13,-.02),(x,0,-.46)]
    for i in range(n-1): q=i*3; f+=[(q,q+1,q+4,q+3),(q+1,q+2,q+5,q+4)]
    g=[mesh('b',v,f,m['steel'])]
    for x,d in N: g.append(plate([(x-.15,w+.02),(x-.02,w-d-.03),(x+.12,w+.02),(x-.02,w-d+.05)],m['red'],.03))
    grp(g,(0,0,-.05),(0,-.42,0),1.0)
    for x,d in N: glint((x*.9,-.35,.42+x*.42),e=9)
    key((-2.6,-3,3),240,(.85,.9,1)); rim((2.4,2,1.6),180); warm((2.6,-2.5,-1.6),50); end('heroNotch',(0,-5,0),(0,0,0),50)
def heroOath():
    m=begin(32,(.05,.03,.06)); floor(m,-1.05); random.seed(4)
    for i in range(16): a=random.uniform(0,math.tau); r=random.uniform(.1,.62); box((r*math.cos(a),r*.6*math.sin(a),-1.0+(.62-r)*.65),(random.uniform(.22,.42),.3,random.uniform(.16,.3)),m['stone'],[random.uniform(-.4,.4) for _ in range(3)],b=.05)
    grp(sword(m,2.35),(0,0,.72),(0,W2,0),1.0); cloth_strip(m,curve([(.02,-.10,.86),(.42,-.22,.96),(.80,-.2,.72),(1.22,-.25,.90),(1.62,-.2,.62)]),lambda t:.30*(1-t*.55),wave=.07); cloth_strip(m,curve([(.0,-.12,.84),(.18,-.24,.52),(.30,-.22,.18),(.52,-.26,-.10)]),lambda t:.22*(1-t*.5),wave=.05,ax=(1,0,0)); ring(.12,.06,m['cloth'],(0,0,.86),(0,0,0),18)
    lamp('SPOT',(-.6,-1.2,5.5),900,(1,.86,.66),.25,(0,0,-.4)); key((-3,-2.6,2),90,(.7,.8,1)); rim((1.4,3,2.2),260,(1,.25,.2)); backwall(m,3.6); end('heroOath',(0,-5.2,.35),(.08,0,.15),50)
def heroScar():
    m=begin(34,(.05,.02,.03)); P=[(-1.05,-1.3),(1.0,-1.3),(1.08,.4),(.8,1.0),(.2,1.22),(-.45,1.16),(-.95,.75)]; o=plate(P,m['stone'],.5); k=o.modifiers.new('b','BEVEL'); k.width=.08; k.segments=2
    g=[ring(.60,.045,m['blood'],(0,-.27,.05),(W2,0,0),36),plate([(-.05,.78),(.05,.78),(.045,-.55),(0,-.78),(-.045,-.55)],m['blood'],.05),plate([(-.30,.36),(.30,.36),(.30,.27),(-.30,.27)],m['blood'],.05)]
    for q in g[1:]: q.location=(0,-.265,.02)
    for x,z,l in ((-.38,-.43,.42),(.0,-.74,.45),(.44,-.38,.55),(.20,-.52,.30),(-.58,.0,.25)): tube([(x,-.275,z),(x+.01,-.28,z-l*.6),(x,-.285,z-l)],.030,m['blood'],taper=[.7,.8,1.5])
    floor(m,-1.35); backwall(m,2.6); lathe([(0,0),(.42,0),(.34,.012),(0,.02)],m['blood'],(.1,-.75,-1.24)); key((-2.4,-3,2.8),240,(.8,.85,1)); rim((2,2,2),200,(1,.2,.15)); warm((2.6,-2.6,.4),110); end('heroScar',(0,-5,.15),(0,0,-.05),50)
def scabbard(m,L=2.4):
    o=lathe([(.13,0),(.135,.1),(.125,L-.2),(.10,L),(0,L+.02)],m['leather'],n=26); o.rotation_euler=(0,W2,0); o.scale=(1.05,.55,1); ps=[o]
    for x,w in ((.05,.16),(.62,.10),(L-.12,.26)): q=lathe([(.145,-w/2),(.155,0),(.145,w/2)],m['gold'],(x,0,0),24); q.rotation_euler=(0,W2,0); q.scale=(1.08,.6,1); ps.append(q)
    return ps
def heroSheathe():
    m=begin(35,(.03,.03,.06)); a=.30; grp(scabbard(m,2.6),(-.18,0,.16),(0,a,0)); grp(sword(m,2.3),(-1.26,-.0,.49),(0,a,0)); tube(curve([(.42,-.12,-.02),(.34,-.22,-.30),(.52,-.2,-.62),(.44,-.2,-.92)]),.03,m['cloth']); tube(curve([(.42,-.12,-.02),(.52,-.22,-.26),(.70,-.2,-.48),(.72,-.2,-.80)]),.03,m['cloth']); ring(.17,.04,m['cloth'],(.42,0,-.02),(0,W2+a,0),18); lathe([(.05,0),(.09,-.1),(.10,-.32)],m['cloth'],(.44,-.2,-.90),12); lathe([(.05,0),(.09,-.1),(.10,-.30)],m['cloth'],(.72,-.2,-.78),12)
    key((-2.4,-3,3),260,(.8,.9,1)); rim((2,2.4,1.4),240,(1,.25,.2)); warm((2.4,-2.4,.8),70); end('heroSheathe',(0,-5,.1),(0,0,.0),50)
def heroWhirl():
    m=begin(36,(.05,.02,.04))
    for i in range(7):
        a=i/7*math.tau+.35; k=dict(m); 
        if i%7!=1: k['steel']=m['ghost'] if i%2 else m['steel']
        ps=sword(k,1.42); grp(ps[:1] if i%7 not in (1,) else ps,(0.12*math.cos(a),.12*(i%3),.05-.12*math.sin(a)),(0,a,0),1.0)
    for R,a0 in ((1.44,.5),(1.30,2.6),(1.50,4.5)): tube([(R*math.cos(a0+i*.05),-.05,.05+R*math.sin(a0+i*.05)) for i in range(26)],.045,m['red'],taper=[max(.05,math.sin(i/25*math.pi)*1.1) for i in range(26)])
    for q,r in (((-1.25,-.5,.95),-.6),((1.35,-.5,-.75),2.3),((1.1,-.6,1.05),3.9)): grp(arrow2(m,.9,.42),q,(0,r,.2),1.0)
    glint((0,-.6,.05),e=30); key((-2.4,-3.2,2.8),260,(.85,.9,1)); rim((2,2.4,1.4),180); end('heroWhirl',(0,-5,.05),(0,0,.05),50)
def ironPointRip():
    m=begin(38,(.012,.014,.03)); g=.10
    for i,x in enumerate((-.85,.05,.92)):
        o=lathe([(.34,-.05),(.40,0),(.92-.10*i,.0),(.97-.10*i,.05),(.92-.10*i,.09),(.38,.07)],m['iron'],(x,0,.0),40); o.rotation_euler=(0,W2-.55,0); r=ring(.36,.035,m['hot'],(x,0,0),(0,W2-.55,0),30)
    grp(sword(m,3.3),(-1.75,0,.0),(0,0,0),1.05); plate([(-2.4,.012),(1.6,.03),(2.6,.0),(1.6,-.03),(-2.4,-.012)],m['glow'],.01).location=(0,.12,.18); key((-2.6,-3,2.6),230,(.7,.85,1)); rim((2,2.6,1.2),260,(.35,.5,1)); glint((1.0,-.6,.1),(1,.6,.3),14); end('ironPoint-rip',(.5,-5,.8),(.08,0,.0),50)
def ironPointCrush():
    m=begin(39,(.03,.03,.06)); I=m['iron']
    for i in range(-4,5): rod((i*.46,.1,-2),(i*.46,.1,2),.065,I)
    for z in (-1.0,1.05): box((0,.1,z),(5,.12,.17),I,b=.02); [ball(.075,m['gold'],(i*.46,-.0,z)) for i in range(-4,5)]
    for x in (-.86,.86): tube([(x-.16,.0,.02),(x-.16,-.30,.02),(x+.16,-.30,.02),(x+.16,.0,.02)],.07,I)
    grp(sword(m,3.0),(-1.36,-.17,.02),(0,0,0),1.05); chain(m,(-.46,-.32,.95),(.46,-.34,-.98),s=.62); backwall(m,3.4); lamp('POINT',(0,2.6,.2),160,(.45,.65,1),.4); key((-2.4,-3,2.8),250,(.78,.88,1)); warm((2.6,-2.2,.8),110); end('ironPoint-crush',(0,-5,.05),(0,0,.02),50)
def knifeBridge():
    m=begin(40,(.03,.04,.07)); grp(sword(m,2.5),(-1.12,0,-1.02),(0,-.80,0)); grp(sword(m,2.5),(1.12,-.10,-1.02),(0,math.pi+.80,0)); grp(arrow2(m,1.6,.6),(.0,-.78,.22),(.0,.22,W2+.62),1.05); random.seed(3)
    glint((0,-.7,.18),(.6,.85,1),24); key((-2.4,-3,3),280,(.8,.9,1)); warm((2.6,-2.4,.4),100); rim((0,3,2),220,(.4,.6,1)); end('knifeBridge',(0,-5,.1),(0,0,.0),50)
def anvil(m):
    P=[(-1.35,.38),(-.62,.30),(-.62,.52),(.92,.52),(.92,.22),(.40,.10),(.30,-.24),(.62,-.52),(-.62,-.52),(-.30,-.24),(-.42,.08),(-.9,.20)]; o=plate(P,m['iron'],.62); k=o.modifiers.new('b','BEVEL'); k.width=.045; k.segments=2; return [o]
def midnightSteel():
    m=begin(41,(.02,.03,.07)); grp(anvil(m),(0,.1,-.42),(0,0,.12),1.12); lathe([(0,-1.8),(.66,-1.8),(.60,-1.0),(0,-1.0)],m['wood'],(0,.1,0)); k=dict(m); k['steel']=m['hot']; grp(sword(k,2.3)[:1],(-.98,-.10,.23),(W2*.9,.0,.06),1.15); H=[box((0,0,0),(.34,.34,.66),m['iron'],b=.05),rod((0,0,0),(1.7,0,.34),.055,m['shaft'])]; grp(H,(.34,-.12,.86),(0,-.16,0),1.05)
    lamp('POINT',(.1,-.6,.45),60,(1,.42,.12),.1); key((-2.6,-2.8,3),150,(.55,.72,1)); rim((2,2.6,2),200,(.4,.55,1)); backwall(m,2.6); end('midnightSteel',(.0,-5,.75),(0,0,.02),50)
def boot(m,k,x,y,z,r,s=1.,flip=1):
    A=[(-.13,.30),(0,.40),(.12,.32),(.15,.12),(.10,-.02),(-.09,-.02),(-.14,.12)]; B=[(-.09,-.10),(.09,-.10),(.10,-.26),(0,-.32),(-.10,-.26)]; o=[]
    for P in (A,B): Q=[(flip*a,b) for a,b in P]; o.append(mesh('bt',[(a,b,0) for a,b in Q],[tuple(range(len(Q))) if flip>0 else tuple(range(len(Q)))[::-1]],m[k]))
    return grp(o,(x,y,z),(0,0,r),s)
def pursuitBeat():
    m=begin(42,(.04,.03,.07)); floor(m,-.6,x=7,y0=-3.4,y1=13,bw=1.1,bd=.75)
    for i,(x,y) in enumerate(((-.40,-2.55),(.38,-1.55),(-.26,-.35),(.36,1.1),(-.10,2.9),(.36,5.0),(.05,7.6))): boot(m,'red' if i<6 else 'hot',x,y,-.475,-.05,1.55,1 if i%2 else -1); lamp('POINT',(x,y,-.2),14,(1,.14,.1),.1)
    for s in (-1,1): box((s*2.0,11,1.2),(1.1,1,4),m['stone'],b=.06)
    lamp('AREA',(.1,13,2.0),900,(1,.55,.30),1.6,(0,0,-.5)); key((-3,-3,4),200,(.55,.65,1),(0,1,-.6)); end('pursuitBeat',(0,-5.2,1.5),(.0,1,-.05),40)
def redLine():
    m=begin(43,(.03,.015,.03)); planks(m,y=.35,n=5); random.seed(2); C=V3((.42,-.42,-.02)); E=[(-1.9,1.15),(-1.55,.35),(-1.75,-.45),(-1.35,-1.05),(1.75,.95),(1.6,-1.0)]
    for x,z in E: rod((x,.3,z),(x,-.16,z),.045,m['iron']); ball(.085,m['iron'],(x,-.16,z)); tube([(x,-.12,z),(C.x,C.y+.1,C.z)],.024,m['red'])
    for q in range(6): t=q/6; ring(.055+.012*(q%2),.016,m['cloth'],(C.x-.2+q*.05,C.y+.05,C.z+.0),(0,W2,0),14)
    n=lathe([(.0,0),(.012,.02),(.055,1.5),(.075,1.9),(.0,2.0)],m['steel'],n=18); n.location=C+V3((-.42,-.10,-.62)); n.rotation_euler=(.12,.62,0); glint((.42,-.7,.0),e=16); key((-2.4,-3,3),200,(.8,.86,1)); warm((2.8,-1.6,1.2),80); end('redLine',(0,-5,0),(0,0,0),50)
def waterdisc(m,cs,name='w'):
    N=110; v=[];f=[]
    def H(x,y): 
        z=0
        for cx,cy,a,p in cs: d=math.hypot(x-cx,y-cy); z+=a*math.sin(d*8.5-p)*math.exp(-d*.62)*min(1,d*3)
        return z
    for j in range(N+1):
        for i in range(N+1): x=-4.2+8.4*i/N; y=-3+9*j/N; v.append((x,y,-.5+H(x,y)))
    for j in range(N):
        for i in range(N): q=j*(N+1)+i; f.append((q,q+1,q+N+2,q+N+1))
    return mesh(name,v,f,m['blackwater'],True)
def scarfBreakBreach():
    m=begin(46,(.05,.02,.03)); random.seed(7)
    for i in range(-5,6):
        x=i*.46
        for s in (-1,1):
            g=max(0,.62-abs(x)*.55)+random.uniform(0,.12) if abs(x)<1.05 else 0; z0=.02+s*g; P=[(x-.215,s*2),(x+.215,s*2),(x+.215,z0+random.uniform(-.1,.1)),(x+.05,z0+s*random.uniform(-.22,-.05)),(x-.08,z0+s*random.uniform(-.05,.12)),(x-.215,z0+random.uniform(-.1,.1))]; plate(P if s<0 else P[::-1],m['wood'],.18)
    for i in range(3):
        a0=i*2.1; Q=[]; 
        for k in range(40): t=k/39; r=.60*(1-t)**.9+.02; a=a0+t*5.2; Q.append((r*math.cos(a),1.5-3.2*t,.02+r*math.sin(a)))
        cloth_strip(m,Q,lambda t:.52*(1-t)+.04,wave=.02,ax=(math.cos(a0),0,math.sin(a0)))
    ball(.10,m['red'],(0,-1.75,.02)); box((0,2.2,0),(4,.02,4),m['hot'],b=0); [shard(m,'wood',(random.uniform(-1.1,1.1),random.uniform(-1.5,-.4),random.uniform(-.9,.9)),(random.uniform(-1,1),-.7,random.uniform(-1,1)),random.uniform(.2,.5),.05) for _ in range(18)]
    glint((0,-.8,.0),e=36); key((-2.6,-3,2.8),240,(.85,.88,1)); warm((2.6,-2,1),60); end('scarfBreak-breach',(.35,-5.4,.25),(0,0,0),50)
def stepGuard():
    m=begin(47,(.05,.03,.05)); floor(m,-.98); P=[(.72*math.sin(t)*(1.0-.10*abs(math.cos(t))),0,-.72*math.cos(t)*1.12) for t in [(-math.pi+.52)+i/30*(math.tau-1.04) for i in range(31)]]; P=[(x,y,-z) for x,y,z in P]
    v=[];f=[]; 
    for i,(x,y,z) in enumerate(P):
        d=V3((x,0,z*.9)).normalized(); w=.15; p=V3((x,0,z)); v+=[p-d*w+V3((0,-.08,0)),p+d*w+V3((0,-.08,0)),p+d*w+V3((0,.08,0)),p-d*w+V3((0,.08,0))]
    for i in range(30): q=i*4; f+=[(q+a,q+(a+1)%4,q+4+(a+1)%4,q+4+a) for a in range(4)]
    f+=[(3,2,1,0),(120,121,122,123)]; g=[mesh('shoe',v,f,m['iron'])]; 
    for i in (3,7,11,19,23,27): x,y,z=P[i]; g.append(box((x,-.085,z),(.055,.03,.055),m['gold'],b=0))
    grp(g,(0,0,.02),(-.10,.10,.22),1.12); grp(arrow2(m,1.5,.6),(.62,-.55,.60),(0,2.42,.25),1.0); random.seed(4); glint((.52,-.6,.48),(1,.6,.25),16); key((-2.6,-3,3),280,(.8,.88,1)); rim((2,2.6,1.6),240,(1,.35,.2)); warm((2.8,-2.2,-.2),60); backwall(m,3); end('stepGuard',(0,-5,.45),(0,0,.0),50)
def ironMark():
    m=begin(48,(.03,.04,.07)); planks(m,n=5); 
    for r in (.42,.82,1.22): ring(r,.030,m['dark'],(0,-.075,0),(W2,0,0),48)
    for a in range(4): t=a*W2+.785; rod((.95*math.cos(t),-.08,.95*math.sin(t)),(1.55*math.cos(t),-.08,1.55*math.sin(t)),.026,m['dark'])
    ring(.42,.022,m['glow'],(0,-.09,0),(W2,0,0),40); n=[lathe([(0,0),(.075,.35),(.085,1.0),(.20,1.03),(.21,1.12),(.12,1.17),(0,1.18)],m['steel'],n=8)]; grp(n,(0,0,0),(W2+.42,0,-.52),1.0); glint((-.05,-.35,.05),(.5,.85,1),18); key((-2.6,-2.6,3),240,(.8,.9,1)); warm((2.8,-1.6,-.6),90); end('ironMark',(0,-5,0),(0,0,0),50)
def ironSting():
    m=begin(49,(.03,.04,.07)); planks(m,y=.3,n=5,vert=False,h=6); 
    for s in (-1,1):  # 앞서 박힌 화살을 세로로 쪼갠 칼끝
        o=tube(curve([(.55,.2,0),(.10,-.2,.02*s),(-.42,-.45,.14*s),(-1.0,-.62,.46*s),(-1.35,-.66,.80*s)],8),.05,m['shaft']); mesh('f',[(-1.05,-.62,.50*s),(-1.22,-.64,.66*s),(-1.5,-.7,1.22*s),(-1.20,-.66,1.02*s)],[(0,1,2,3),(3,2,1,0)],m['cloth'])
    lathe([(0,0),(.16,0),(.12,.03),(0,.04)],m['dark'],(.60,.20,0),16).rotation_euler=(W2,0,0); ring(.26,.025,m['glow'],(.58,.18,0),(W2,0,0),28); grp(sword(m,3.4)[:1],(-2.9,-1.25,.0),(0,0,.36),1.25); glint((.30,-.5,.1),(.5,.85,1),20); key((-2.4,-3,3),250,(.82,.9,1)); warm((2.8,-2,.8),100); end('ironSting',(0,-5,.25),(0,0,0),50)
def redFlank():
    m=begin(50,(.05,.025,.05)); grp(sword(m,3.4),(-1.45,.05,-1.05),(0,-.62,0),1.12); grp(arrow2(m,1.9,.75),(.92,-.42,.02),(0,-.10,.0),1.05) ; cloth_strip(m,curve([(-1.35,-.2,-.95),(-1.0,-.3,-.45),(-1.45,-.3,-.05),(-1.15,-.3,.45),(-1.6,-.3,.85)]),lambda t:.34*(1-t*.4),wave=.08,ax=(1,0,.2)); glint((-.02,-.5,.02),(1,.55,.25),22); key((-2.4,-3,3),260,(.85,.9,1)); rim((2,2.6,1.2),260); warm((2.6,-2.2,-1),50); end('redFlank',(0,-5,.05),(0,0,.0),50)
def redPursuit():
    m=begin(51,(.05,.025,.05)); floor(m,-.95,y0=-3,y1=12,bw=1.0,bd=.7); grp(arrow2(m,2.1,.6,tip=False),(.28,-.4,-.95),(0,W2+.30,0),1.1); cloth_strip(m,curve([(-.20,-.45,.42),(.20,-.6,.56),(.55,-.55,.30),(.95,-.6,.52),(1.42,-.55,.26)]),lambda t:.42*(1-t*.55),wave=.09); ring(.10,.05,m['cloth'],(-.16,-.4,.44),(0,-.30,0),16); random.seed(5)
    for i in range(16): y=-2.4+i*.72; x=.12*math.sin(i*1.3)-.35+i*.04; r=random.uniform(.10,.26)*(1-i*.02); o=lathe([(0,.0),(r,0),(r*.8,.012),(0,.02)],m['blood'],(x+random.uniform(-.15,.15),y,-.835),16); o.scale=(1,random.uniform(.8,1.5),1)
    for s in (-1,1): box((s*2.2,9,1.0),(1.2,1,4),m['stone'],b=.06)
    lamp('AREA',(.0,12,2.2),900,(1,.42,.24),1.8,(0,0,-.5)); key((-2.6,-3,3),230,(.8,.85,1)); rim((2,2.4,1.5),200); end('redPursuit',(0,-5,.75),(.05,0,-.10),48)
def heroRelease():
    m=begin(33,(.05,.02,.03)); floor(m,-1.35); s=m['stone']; g=[]
    lo=plate([(-.70,-1.4),(.70,-1.4),(.70,.10),(-.70,-.50)],s,1.1); lo.location=(0,.2,0); hi=plate([(-.70,-.50),(.70,.10),(.70,1.9),(-.70,1.9)],s,1.1); hi.location=(.36,.2,.30); hi.rotation_euler=(0,.10,0)
    for o in (lo,hi): k=o.modifiers.new('b','BEVEL'); k.width=.04
    box((0,.2,-1.18),(1.75,1.45,.26),s,b=.05); a=.405
    mesh('cutface',[(-.69,-.34,-.47),(.69,-.34,.12),(.69,.74,.12),(-.69,.74,-.47)],[(0,1,2,3)],m['red']); o=plate([(-2.4,0),(-.6,.05),(1.2,.05),(2.4,0),(1.2,-.05),(-.6,-.05)],m['red'],.02); o.location=(.05,-.62,.02); o.rotation_euler=(0,-a,0)
    random.seed(2); [shard(m,'stone',(random.uniform(-.9,1.1),-.6,random.uniform(-.4,.6)),(random.uniform(-1,1),-.4,random.uniform(0,1)),random.uniform(.12,.3),.06) for _ in range(14)]
    lamp('POINT',(.1,-.7,.12),16,(1,.16,.12),.1); key((-2.6,-3,3),300,(.80,.85,1)); rim((2.6,1.6,2),120); end('heroRelease',(0,-5,.25),(0.1,0,.12),50)
def scarfBreak():
    m=begin(44,(.04,.015,.03)); Q=[]; N=96
    for i in range(N): t=i/(N-1); a=.4+t*math.tau*2.15; r=.16+1.15*t**.85; Q.append((r*1.12*math.cos(a),.35*t*math.sin(a*1.0)-.2*t,.04+r*.84*math.sin(a)))
    P=[V3(p) for p in Q]; W=7; v=[];f=[]
    for i,p in enumerate(P):
        d=(P[min(i+1,N-1)]-P[max(i-1,0)]).normalized(); u=V3((-d.z,.0,d.x)); w=(.10+.34*math.sin(min(1,i/N*1.15)*math.pi*.62))*(1 if i<N-12 else (N-i)/12)
        for j in range(W): s=j/(W-1)-.5; v.append(p+u*(s*w)+V3((0,.10*math.sin(i*.42+j*.8)-.55*s*w,0)))
    for i in range(N-1):
        for j in range(W-1): q=i*W+j; f.append((q,q+1,q+W+1,q+W))
    mesh('sc',v,f,m['cloth'],True); ball(.10,m['red'],(.02,-.15,.05)); random.seed(3)
    for i in range(16): a=random.uniform(0,math.tau); r=random.uniform(.5,1.7); ball(random.uniform(.015,.035),m['red'],(r*1.1*math.cos(a),-.5,.04+r*.8*math.sin(a)))
    glint((0,-.7,.05),(1,.45,.3),24); key((-2.4,-3.2,3),330,(1,.88,.85)); rim((2,2.6,1.4),320,(1,.25,.2)); end('scarfBreak',(0,-5,.05),(0,0,.03),50)
def scarfBreakTempo():
    m=begin(45,(.03,.03,.07)); N=70; v=[];f=[]
    for j in range(N+1):
        for i in range(N+1): x=-5+10*i/N; y=-3+10*j/N; v.append((x,y,-.62+.03*math.sin(x*3+y*2)+.02*math.sin(x*7-y*5)))
    for j in range(N):
        for i in range(N): q=j*(N+1)+i; f.append((q,q+1,q+N+2,q+N+1))
    mesh('w',v,f,m['water'],True)
    for x,y,s in ((-.72,-.62,1.0),(.70,.95,1.0)):
        o=lathe([(0,-.8),(.62,-.8),(.70,-.50),(.62,-.36),(0,-.33)],m['stone'],(x,y,0),18); o.scale=(1.05,.85,1)
        for r in (.92,1.20): ring(r,.020,m['glow'],(x,y,-.585),sq=.84,n=50)
    cloth_strip(m,curve([(-1.7,-.9,.55),(-.95,-.62,.18),(-.60,-.55,-.10),(-.10,-.1,.35),(.35,.5,.62),(.72,.90,.10),(1.05,1.0,.42),(1.7,1.0,.72)],12),lambda t:.34*math.sin(math.pi*(t*.9+.08))+.04,wave=.06)
    glint((-.7,-1.0,.0),(1,.4,.3),12); glint((.7,.5,.1),(1,.4,.3),12); key((-2.6,-3,3),280,(.85,.9,1)); rim((1.5,4.5,2.2),420,(.8,.5,.9),(0,0,-.4),1.6); end('scarfBreak-tempo',(0,-4.9,1.75),(0,0,-.12),50)
if __name__=='__main__':
    for n in sys.argv[1:]: globals()[n]()

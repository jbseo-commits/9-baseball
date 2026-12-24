from props import *
def shield(m,R=.72):
    ps=[lathe([(0,-.16),(.3,-.14),(.55,-.07),(R,.03)],m['wood'],n=44)]; ps[0].rotation_euler=(math.pi/2,0,0); ps[0].scale=(1,1,-1)
    r=ring(R,.05,m['iron'],(0,-.03,0),(math.pi/2,0,0)); b=lathe([(0,-.20),(.10,-.18),(.17,-.10),(.20,0)],m['gold'],(0,-.12,0),24); b.rotation_euler=(math.pi/2,0,0); b.scale=(1,1,-1); ps+=[r,b]
    for k in range(4): t=k*math.pi/2+.4; ps.append(rod((.18*math.cos(t),-.17,.18*math.sin(t)),(.70*math.cos(t),-.03,.70*math.sin(t)),.035,m['iron']))
    return ps
def overlapBrace():
    m=begin(21,(.04,.03,.06)); floor(m,-1.0); grp(shield(m,.78),(.80,.25,.22),(.08,.18,-.35),1.02); grp(shield(m,.78),(-.80,.25,.22),(.08,-.18,.35),1.02); grp(shield(m,.80),(0,-.35,-.05),(.06,.35,0),1.08)
    for q,r in (((-.95,-.45,.45),(0,.55,.5)),((1.02,-.42,.05),(0,.35,-.5)),((.22,-.72,.30),(0,.75,1.2))): grp(arrow2(m,1.5,tip=False),q,(0,r[1]-math.pi*.0,math.pi/2+r[2]-math.pi))
    key((-2.4,-3,3.2),270,(.75,.85,1)); warm((2.6,-1.8,1.2),90); rim((0,3,2.5),260,(1,.55,.3)); end('overlapBrace',(0,-5,.7),(0,0,.12),50)
def pivotStep():
    m=begin(22,(.02,.05,.06)); 
    for x,k,rx in ((-.72,'iron',.55),(.72,'iron',-1.0)): o=link(m,k,.98,.52,.17); o.location=(x,0,.05); o.rotation_euler=(rx,0,.0)
    for x,rx in ((-2.25,-1.0),(2.25,.55)): o=link(m,'iron',.98,.52,.17); o.location=(x,0,.05); o.rotation_euler=(rx,0,0)
    ring(.24,.045,m['glow'],(0,-.05,.05),(0,math.pi/2,0)); lamp('POINT',(0,-.5,.1),36,(.4,.95,1),.1); key((-2.4,-3,3),260,(.8,.9,1)); rim((1.5,3,2),230,(.25,.9,.9)); warm((3,-2,.5),40); end('pivotStep',(.6,-5,1.1),(0,0,.05),50)
def dagger(m):
    v=[(0,.10),(.9,.075),(1.28,0),(.9,-.075),(0,-.10)]; n=5; P=[(x,0,z) for x,z in v]+[(0,-.035,0),(.95,-.03,0),(0,.035,0),(.95,.03,0)]; f=[(0,5,6,1),(1,6,2),(2,6,3),(3,6,5,4),(1,8,7,0),(2,8,1),(3,8,2),(4,7,8,3)]
    ps=[mesh('d',P,f,m['steel'])]; ps.append(tube([(-.02,0,-.26),(-.05,0,-.1),(-.05,0,.1),(-.02,0,.26)],.045,m['gold'])); ps.append(rod((-.05,0,0),(-.55,0,0),.055,m['leather'])); ps+= [ring(.06,.011,m['cord'],(-.13-i*.08,0,0),(0,math.pi/2,0),14) for i in range(5)]; ps.append(ball(.08,m['gold'],(-.60,0,0))); return ps
def quickCut():
    m=begin(23,(.04,.03,.05)); box((0,0,-.92),(5,3,.35),m['wood'],b=.04); [box((0,-1.5+i*.62,-.735),(5,.59,.04),m['wood'],b=.02) for i in range(6)]; grp(dagger(m),(.12,-.05,.62),(.10,math.pi/2+.32,-.2),1.12)
    for s,x in ((-1,-.72),(1,.95)):  # 단칼에 잘린 초
        o=lathe([(.30,-.72),(.29,-.1),(.285,.12 if s<0 else -.32),(0,.12 if s<0 else -.32)],m['bone'],(x,.42,0),24)
    o=lathe([(.285,-.22),(.29,.0),(.24,.18),(0,.2)],m['bone'],(1.35,-.55,-.52),24); o.rotation_euler=(0,math.pi/2-.05,.5); rod((-.72,.42,.10),(-.70,.42,.30),.02,m['dark']); plate([(-1.05,-.02),(-.72,.04),(-.35,.03),(-.72,-.02)],m['hot'],.02).location=(0,.1,.16)
    lamp('POINT',(-.7,.1,.45),26,(1,.58,.22),.06); key((-1.8,-3,3.2),200,(.7,.82,1)); rim((2,2.4,1.5),180,(1,.45,.2)); end('quickCut',(0,-4.6,.9),(.05,0,-.05),50)
def readyBreath():
    m=begin(24,(.03,.05,.07)); floor(m,-1.0); random.seed(3)
    for i in range(9): a=i/9*math.tau; box((.72*math.cos(a),.55*math.sin(a),-.86),(.34,.26,.26),m['stone'],(random.uniform(-.2,.2),random.uniform(-.2,.2),a),b=.06)
    for a in (.2,1.3,2.5): o=rod((-.55*math.cos(a),-.4*math.sin(a),-.88),(.55*math.cos(a),.4*math.sin(a),-.66),.075,m['wood'])
    for i in range(8): ball(.09,m['hot'],(random.uniform(-.3,.3),random.uniform(-.25,.2),-.82))
    k=lathe([(.0,-.36),(.34,-.34),(.47,-.18),(.50,.02),(.42,.22),(.26,.32),(.24,.36),(.30,.38),(.0,.46)],m['iron'],(0,0,-.05),40); ball(.055,m['gold'],(0,0,.45)); tube(curve([(.40,0,-.08),(.66,0,.02),(.74,0,.24),(.88,0,.30)],8),.07,m['iron'],taper=[1.2-.55*i/24 for i in range(25)]); tube([(.44*math.cos(t),0,.18+.60*math.sin(t)) for t in [i/16*math.pi for i in range(17)]],.028,m['iron'])
    for s in (-1,1): rod((s*1.15,.1,-1.0),(s*.15,.1,1.75),.045,m['wood'])
    chain(m,(0,.05,1.45),(0,.0,.80),s=.42); lamp('POINT',(0,-.25,-.62),46,(1,.5,.16),.12); key((-2.6,-2.5,3),190,(.6,.8,1)); rim((2,3,2),180,(.4,.75,1)); end('readyBreath',(0,-5,.65),(.05,0,.02),50)
def scarReading():
    m=begin(25,(.03,.03,.05)); backwall(m,.5,seed=6,bw=1.5,bh=.78,z0=-2,z1=2.4,x=4); random.seed(7)
    for g,(cx,cz) in enumerate(((-.95,.62),(.15,.62),(1.25,.62),(-.95,-.42),(.15,-.42))):
        for i in range(4): o=box((cx+(i-1.5)*.225+random.uniform(-.02,.02),.33,cz+random.uniform(-.03,.03)),(.034,.10,.68+random.uniform(-.08,.08)),m['dark'],(0,random.uniform(-.06,.10),0),b=0)
        box((cx,.32,cz),(.034,.10,1.05),m['dark'],(0,1.0,0),b=0)
    for i in range(2): box((.98+i*.26,.33,-.42),(.034,.10,.66),m['dark'] if i==0 else m['hot'],(0,.04*i,0),b=0)
    lamp('AREA',(3.3,-.75,1.6),190,(1,.58,.26),.4,(0,.4,0)); key((-3,-2.4,2.6),70,(.5,.65,1)); lamp('POINT',(1.2,-.1,-.42),5,(1,.4,.1),.05); end('scarReading',(0,-5,.15),(.05,0,.08),50,e=.3)
def slashRelay():
    m=begin(26,(.03,.04,.08)); floor(m,-.6,x=7,y0=-3.2,y1=14,bw=1.0,bd=.7); P=curve([(-.42,-3.0,-.48),(-.30,-1.6,-.48),(-.12,.4,-.48),(.10,3.2,-.48),(.30,8,-.48)],12); n=len(P); v=[];f=[]
    for i,p in enumerate(P): w=.16*(1-i/n*.55); v+=[(p[0]-w,p[1],p[2]),(p[0]+w,p[1],p[2])]
    f=[(2*i,2*i+1,2*i+3,2*i+2) for i in range(n-1)]; mesh('s',v,f,m['hot']); random.seed(9)
    for i in range(26): t=random.randrange(0,n-14); p=V3(P[t]); s=random.choice((-1,1)); box(p+V3((s*random.uniform(.22,.52),0,random.uniform(.03,.30))),(random.uniform(.08,.26),random.uniform(.08,.22),random.uniform(.05,.14)),m['stone'],[random.uniform(-1,1) for _ in range(3)],b=.02)
    for i in range(5): lamp('POINT',(P[i*10][0],P[i*10][1],-.15),22,(1,.45,.14),.1)
    for s in (-1,1):
        for y in (3,6,9): box((s*2.3,y,1.4),(.6,.6,4.4),m['stone'],b=.06)
    lamp('AREA',(.3,12,2.4),900,(1,.70,.40),2,(0,0,-.5)); key((-3,-3,4),190,(.6,.75,1),(0,1,-.6)); end('slashRelay',(0,-5.2,1.15),(.02,1,.02),38)
def sleeveSeal():
    m=begin(27,(.05,.03,.04)); 
    for s,x in ((-1,-1.30),(1,1.30)):
        for i in range(4): box((x+(i-1.5)*.58,0,0),(.55,.30,4),m['wood'],b=.03)
        for z in (-.92,.95): box((x,-.18,z),(2.35,.09,.24),m['iron'],b=.02); [ball(.05,m['gold'],(x+(i-1.5)*.58,-.25,z)) for i in range(4)]
    box((0,.5,0),(.30,.02,4),m['glow'],b=0); g=grp(arrow2(m,2.6,.95),(-.02,-.55,.05),(0,.10,1.02),1.0); random.seed(5)
    for i in range(10): shard(m,'wood',(random.uniform(-.22,.22),-.22,random.uniform(-.3,.4)),(random.uniform(-1,1),-1.4,random.uniform(-1,1)),.30,.035)
    lamp('POINT',(0,.1,.0),50,(.55,.85,1),.1); key((-2.4,-3.2,2.8),230,(.85,.9,1)); warm((2.6,-2.2,.6),90); end('sleeveSeal',(0,-5,.3),(0,0,0),50)
def storeStrength():
    m=begin(28,(.03,.04,.07)); box((0,.2,-1.05),(5,2.4,.22),m['wood']); lathe([(0,-.92),(.50,-.92),(.58,-.84),(.60,-.2),(.56,.18),(.40,.42),(.32,.50),(.32,.62)],m['glass'],(0,0,0),44); lathe([(.36,.58),(.38,.66),(.36,.74),(.27,.78),(0,.78)],m['gold']); ring(.36,.03,m['cord'],(0,0,.54)); random.seed(2)
    for k in range(3):
        a=k*2.1; P=[(.0,-.64,-.70)]; 
        for i in range(6): P.append((.30*math.sin(a+i*1.9)*(1-i*.08),-.64-.0*i,-.52+i*.16))
        tube(P,.026,m['glow'],taper=[1,1.4,1.1,1.3,1,.8,.4])
    ball(.17,m['glow'],(0,-.60,-.28)); cloth_strip(m,curve([(.30,-.32,.55),(.5,-.42,.36),(.52,-.44,.05),(.66,-.46,-.22)]),.17,k='cloth',wave=.02,ax=(1,0,0))
    for x,h,r in ((-1.35,.55,.26),(1.45,.38,.30)): lathe([(0,-.92),(r,-.92),(r*1.1,-.6),(r*.9,-.92+h),(r*.5,-.80+h),(r*.5,-.7+h)],m['iron'],(x,.55,0),28)
    lamp('POINT',(0,-.95,-.2),30,(.45,.85,1),.1); key((-2.4,-3,3),180,(.8,.9,1)); rim((2,2.6,1.6),190,(.4,.7,1)); warm((2.8,-2,1),60); backwall(m,2.4); end('storeStrength',(0,-5,.35),(0,0,-.12),50)
def tideTurn():
    m=begin(29,(.02,.05,.08)); G=m['gold']; ps=[]
    for z in (-.98,.98): ps.append(lathe([(0,-.08),(.62,-.08),(.66,0),(.62,.08),(0,.08)],G,(0,0,z),40))
    for k in range(3): t=k*math.tau/3+.55; ps.append(rod((.54*math.cos(t),.54*math.sin(t),-.95),(.54*math.cos(t),.54*math.sin(t),.95),.045,G))
    pr=[(.07,0),(.12,.10),(.34,.34),(.44,.62),(.40,.88)]; ps.append(lathe([(r,-z) for r,z in pr[::-1]]+pr[1:],m['glass'],n=40)); ps.append(lathe([(0,-.88),(.41,-.86),(.45,-.62),(.36,-.42),(.0,-.30)],m['glow'],n=32)); ps[-1].scale=(1.02,1.02,1); ps.append(rod((0,-.02,-.4),(0,-.02,.35),.03,m['glow'])); ps.append(lathe([(0,.14),(.18,.20),(.35,.36),(.0,.44)],m['glow'],n=28)); ps[-1].scale=(1.03,1.03,1)
    grp(ps,(0,0,.08),(0,.62,.0),1.0); random.seed(4)
    for k,(R,s,z) in enumerate(((1.42,.075,.0),(1.62,.05,-.05))): tube([(R*math.cos(t),-.35*math.sin(t)-.1,.08+z+R*.72*math.sin(t)) for t in [(.35+i*.052)+k*2.6 for i in range(46)]],s,m['water'],taper=[max(.06,math.sin(i/45*math.pi)**.6*1.3) for i in range(46)])
    lamp('POINT',(0,-.9,.1),26,(.45,.9,1),.1); key((-2.4,-3,3),220,(.85,.92,1)); rim((2,2.6,1.4),220,(.25,.75,1)); warm((2.6,-2.4,-.4),50); end('tideTurn',(0,-5,.2),(0,0,.08),50)
def woundCut():
    m=begin(30,(.06,.02,.03)); random.seed(6); N=26;v=[];f=[]
    m['cloth']=mat('cloth',(.20,.010,.018),(.24,.014,.022),rough=.8); H=lambda x,z:-.20*abs(math.sin((x*.62+z*.78)*1.5+.4))-.10*math.sin((x*.62+z*.78)*3.1+x)-.05*math.sin(x*3-z*2)
    gap=lambda t:.27*max(0,1-(t/1.25)**2)**.8
    for s in (-1,1):  # 비스듬히 갈라진 붉은 천
        o=len(v)
        for j in range(N+1):
            t=-2.6+5.2*j/N
            for i in range(N+1): u=gap(t)+(i/N)**1.3*3.0; lift=.42*math.exp(-u*3)*max(0,1-(t/1.4)**2); x,z=(t*.62+s*u*.78,t*.78-s*u*.62); v.append((x,H(x,z)-lift,z))
        for j in range(N):
            for i in range(N): q=o+j*(N+1)+i; f.append((q,q+1,q+N+2,q+N+1))
    mesh('c',v,f,m['cloth'],True); box((0,.55,0),(6,.05,6),m['dark'],b=0); plate([(-.85,-1.06),(0.03,-.05),(.85,1.06),(-.03,.05)],m['hot'],.02).location=(0,.25,0)
    for t in (-.95,-.35,.3,.9):  # 터진 실밥
        c=V3((t*.62,-.28,t*.78)); d=V3((.78,0,-.62)); g=gap(t)+.16; tube([c-d*(g+.12),c-d*g+V3((0,-.08,.02)),c-d*(g-.16)+V3((0,-.12,-.08))],.022,m['cord']); tube([c+d*(g+.12),c+d*g+V3((0,-.08,.02)),c+d*(g-.18)+V3((0,-.1,-.12))],.022,m['cord'])
    lamp('POINT',(0,-.1,0),20,(1,.4,.12),.1); key((-2.8,-2.6,2.8),240,(.95,.85,.9)); warm((2.6,-2,-1),70); end('woundCut',(0,-5,0),(0,0,0),50)
if __name__=='__main__':
    for n in sys.argv[1:]: globals()[n]()

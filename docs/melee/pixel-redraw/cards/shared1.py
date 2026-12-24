from props import *
from shared2 import dagger
def half_lathe(prof,m,a0,a1,loc=(0,0,0),n=22):
    v=[];f=[];
    for r,z in prof:
        for i in range(n+1): a=a0+(a1-a0)*i/n; v.append((r*math.cos(a),r*math.sin(a),z))
    for j in range(len(prof)-1):
        for i in range(n): q=j*(n+1)+i; f.append((q,q+1,q+n+2,q+n+1))
    o=mesh('hl',v,f,m,True); o.location=loc; k=o.modifiers.new('s','SOLIDIFY'); k.thickness=.05; return o
def advanceWedge():
    m=begin(3); floor(m,-.95); random.seed(2)
    for s in (-1,1):
        P=[(s*.06,-1.1),(s*.14,-.35),(s*.42,.32),(s*.95,.55),(s*1.55,.40),(s*1.85,-.2),(s*1.8,-1.1)]; o=plate(P if s>0 else P[::-1],m['stone'],1.2); k=o.modifiers.new('b','BEVEL'); k.width=.09; k.segments=2; o.rotation_euler=(0,s*.06,0)
    plate([(-.42,.34),(.42,.34),(.05,-1.1),(-.05,-1.1)],m['hot'],.04).location=(0,.4,0); w=plate([(-.34,1.18),(.34,1.18),(.30,.86),(.035,-.62),(-.035,-.62),(-.30,.86)],m['steel'],.72); k=w.modifiers.new('b','BEVEL'); k.width=.05
    w.rotation_euler=(0,.06,.35); h=box((0,0,1.20),(.80,.86,.16),m['steel'],(0,.06,.35),b=.06)
    lamp('POINT',(0,-.75,-.35),30,(1,.45,.12),.1); key((-2.2,-3.2,2.6),300,(.8,.9,1)); rim((2,3,2.4),200,(1,.55,.3)); warm((2.6,-2,.6),60)
    for i in range(12): a=random.uniform(.2,2.9); shard(m,'stone',(random.uniform(-.6,.6),-.85,random.uniform(-.5,.2)),(math.cos(a),-.3,math.sin(a)),random.uniform(.12,.28),.06)
    end('advanceWedge',(.5,-5,.9),(0,0,.10),50)
def bloodPrice():
    m=begin(4,(.05,.02,.03)); G=m['gold']; lathe([(.0,0),(.55,0),(.52,.06),(.2,.13),(.08,.25),(.06,.5)],G,(0,0,-.95)); rod((0,0,-.5),(0,0,1.02),.045,G); ball(.10,G,(0,0,1.10)); a,b=V3((-1.12,0,.62)),V3((1.12,0,1.08)); rod(a,b,.04,G); ball(.07,G,(0,0,.86))
    for p,z in ((a,.95),(b,.95)):
        c=p+V3((0,0,-z)); 
        for k in range(3): t=k*math.tau/3+.5; rod(p,c+V3((.44*math.cos(t),.30*math.sin(t),.05)),.012,G)
        o=lathe([(0,-.12),(.25,-.10),(.42,-.02),(.47,.05),(.44,.05),(.38,-.0),(.2,-.06),(0,-.07)],G,c)
    drop(m,a+V3((0,0,-.62)),.27); 
    for x,y in ((-.12,-.05),(.12,.0),(0,.1)): o=lathe([(0,0),(.15,0),(.15,.05),(0,.05)],m['gold'],b+V3((x,y,-.98)),18); o.rotation_euler=(.2,.15*(1 if x>0 else -1),0)
    box((0,0,-1.05),(5,2,.2),m['wood']); key((-2.5,-3,3),190,(1,.85,.7)); rim((-2,2,1),160,(1,.12,.12)); warm((2.5,-2,1),40); end('bloodPrice',(0,-5.2,.5),(0,0,.12),50)
def cleave():
    m=begin(5,(.03,.03,.06)); 
    for s in (-1,1):
        h=[]
        for i in range(3): x0=.02+i*.36; x1=min(.98,x0+.34); P=[(s*x0,-math.sqrt(1-x0*x0)),(s*x1,-math.sqrt(max(0,1-x1*x1))),(s*x1,math.sqrt(max(0,1-x1*x1))),(s*x0,math.sqrt(1-x0*x0))]; h.append(plate(P if s>0 else P[::-1],m['wood'],.13))
        A=[s*(math.pi/2-math.pi*i/24) if s>0 else math.pi/2+math.pi*i/24 for i in range(25)]; h.append(tube([(1.0*math.cos(a),-.03,1.0*math.sin(a)) for a in A],.075,m['iron'])); h.append(tube([(.34*math.cos(a),-.12,.34*math.sin(a)) for a in A],.05,m['gold']))
        for a in (A[4],A[12],A[20]): h.append(ball(.05,m['gold'],(1.0*math.cos(a),-.11,1.0*math.sin(a))))
        o=half_lathe([(.001,-.34),(.15,-.30),(.25,-.18),(.30,-.02)],m['gold'],0,math.pi); o.rotation_euler=(math.pi/2,s*math.pi/2,0) ; o.scale=(1,1,-1); h.append(o)
        grp(h,(s*.27,0,.05+(.10 if s>0 else -.08)),(0,s*.16,s*-.30))
    random.seed(3)
    for i in range(18): z=random.uniform(-.9,.95); shard(m,'wood',(random.uniform(-.2,.2),-.25,z),(random.uniform(-1,1),-.9,random.uniform(-.3,1)),random.uniform(.12,.34),.035)
    plate([(-.035,-1.9),(.035,-1.9),(.05,0),(.02,1.9),(-.02,1.9),(-.05,0)],m['hot'],.02).location=(0,.1,0); lamp('POINT',(0,-.6,0),40,(1,.5,.18),.1); key((-2.4,-3.2,2.8),260,(.8,.9,1)); rim((2.2,2.5,1.5),220,(1,.4,.2)); end('cleave',(0,-5,.1),(0,0,.02),50)
def crossCurrent():
    m=begin(6,(.03,.06,.09)); s=m['stone']; floor(m,-1.25); g=[box((0,0,.05),(.46,.40,2.9),s,b=.06),box((0,0,.42),(1.9,.39,.46),s,b=.06),ring(.66,.085,s,(0,0,.42),(math.pi/2,0,0),44),box((0,-.21,.42),(.22,.05,.22),m['glow'],(0,math.pi/4,0),b=0)]
    for x in (-.72,.72): g.append(box((x,-.20,.42),(.12,.03,.12),m['gold'],(0,math.pi/4,0),b=0))
    grp(g,(0,.1,0),(0,.03,-.10))
    for s_,a in ((-1,.62),(1,-.5)):  # 십자에 맞고 되돌아가는 두 발
        P=curve([(s_*.62,-.5,.20*s_+.35),(s_*1.0,-.6,.62*s_+.15),(s_*1.55,-.6,.80*s_+.05),(s_*2.3,-.6,.78*s_)],10); tube(P,.055,m['glow'],taper=[1.2*(1-t/len(P))+.05 for t in range(len(P))]); d=V3(P[-1])-V3(P[-12]); grp(arrow2(m,1.0,.5),(s_*1.52,-.75,.80*s_+.05),(0,(0 if s_>0 else math.pi)+(-.10),0),.95)
    lamp('POINT',(0,-.8,.42),20,(.5,.95,1),.1); key((-2.5,-3,3),290,(.75,.95,1)); rim((1.8,3,2.2),260,(.35,.95,1)); warm((2.8,-2,.4),50); backwall(m,3.4); end('crossCurrent',(0,-5,.3),(0,0,.08),50)
def crossCut():
    m=begin(7,(.06,.03,.03)); random.seed(4)
    for i in range(-4,5): box((i*.52,0,0),(.49,.16,4),m['wood'],b=.025)
    for z in (-1.02,1.05): box((0,-.12,z),(5,.07,.22),m['iron'],b=.02); [ball(.05,m['iron'],(x*.52,-.17,z)) for x in range(-4,5)]
    for s in (-1,1):
        P=[(-1.35,-.02),(-.6,.055),(0,.075),(.7,.05),(1.35,.0),(.7,-.05),(0,-.07),(-.6,-.05)]; o=plate([(x,z) for x,z in P],m['hot'],.03); o.location=(0,-.10,.02); o.rotation_euler=(0,s*.72,0)
        for i in range(16): t=random.uniform(-1.1,1.1); q=V3((t*math.cos(.72),-.14,.02-s*t*math.sin(.72))); shard(m,'wood',q+V3((random.uniform(-.1,.1),-.03,random.uniform(-.1,.1))),(random.uniform(-1,1),-1.2,random.uniform(-1,1)),.24,.03)
    key(e=210,c=(.8,.8,1)); warm((0,-1.2,.1),34); warm((2.6,-1.6,2),50); end('crossCut',(0,-5,.1),(0,0,0),50)
def edgeBurst():
    m=begin(8,(.02,.03,.09)); random.seed(8); ball(.16,m['glow'],(0,-.1,.1))
    for i in range(44):
        a=i/44*math.tau*5+random.uniform(-.2,.2); e=random.uniform(-.75,.75); d=(math.cos(a)*math.cos(e),-abs(math.sin(e))*.9,math.sin(a)*math.cos(e)); r=random.uniform(.30,.55) if i<26 else random.uniform(1.0,1.6); L=random.uniform(.6,1.15) if i<26 else random.uniform(.15,.38); shard(m,'ice',V3((0,0,.1))+V3(d)*(r+L*.2),d,L,random.uniform(.09,.16) if i<26 else .05)
    lamp('POINT',(0,-.3,.1),40,(.55,.85,1),.1); key((-2.5,-3,3),190,(.8,.9,1)); rim((2.5,2,1),220,(.45,.35,1)); end('edgeBurst',(0,-5,.3),(0,0,.1),52)
def foldedRow():
    m=begin(9,(.04,.04,.06)); d=lathe([(.34,-1.2),(.34,1.2)],m['wood'],(0,0,.25)); d.rotation_euler=(0,math.pi/2,0)
    for x in (-1.15,1.15): o=lathe([(.62,-.05),(.64,0),(.62,.05),(.34,.06),(.34,-.06)],m['iron'],(x,0,.25)); o.rotation_euler=(0,math.pi/2,0)
    Q=[(-1.02+i*.0068,.42*math.cos(i/22*math.tau),.25+.42*math.sin(i/22*math.tau)) for i in range(22*13)]; Q+= [(.93,-.42-.05*i,.2-.16*i) for i in range(1,12)]; rope(m,Q,.085)
    for x in (-1.5,1.5): box((x,.1,-.35),(.26,.5,2.3),m['wood'],b=.04)
    box((0,.35,-1.1),(3.6,.4,.24),m['wood']); rod((1.5,0,.25),(1.9,0,.25),.06,m['iron']); rod((1.9,0,.25),(1.9,-.5,.75),.05,m['iron']); backwall(m,2.2); key(e=250); warm((2.2,-2,1.6),110); end('foldedRow',(-.5,-5,1.2),(0,0,.05),50)
def gatherEdge():
    m=begin(10,(.03,.03,.06)); W=[lathe([(.14,-.17),(.90,-.17),(.94,-.13),(.94,.13),(.90,.17),(.14,.17)],m['stone'],n=60)]; W+=[ring(r,.018,m['iron'],(0,0,.175),n=48) for r in (.34,.62)]; W+=[lathe([(0,-.24),(.17,-.24),(.17,.24),(0,.24)],m['iron'],n=20),ring(.90,.03,m['iron'],(0,0,.165),n=48)]; grp(W,(-.62,0,.20),(math.pi/2,0,.18))
    for y in (-.36,.40):
        for r in (.48,-.48): o=box((-.62+(.36 if r>0 else -.36),y,-.55),(.15,.12,1.7),m['wood'],(0,-r,0),b=.02)
    grp(dagger(m),(1.62,-.12,.86),(.5,math.pi-.42,0),1.15); floor(m,-1.25); backwall(m,3.2); key((-2.6,-3.2,3),260,(.68,.82,1)); lamp('POINT',(.42,-.6,.42),16,(1,.6,.25),.06); lamp('AREA',(3,-2,2.5),90,(.9,.9,1),1,(1.2,0,.6)); end('gatherEdge',(0,-5,.6),(.18,0,.08),50)
def ironNerve():
    m=begin(11,(.04,.03,.05)); R=12;N=44; v=[];f=[]
    hx=lambda t:.062*16*math.sin(t)**3; hz=lambda t:.062*(13*math.cos(t)-5*math.cos(2*t)-2*math.cos(3*t)-math.cos(4*t))+.12
    for sgn in (-1,1):
        o0=len(v)
        for r in range(R+1):
            s=r/R; y=sgn*.42*math.sqrt(max(0,1-s**2.4))
            for i in range(N): t=i/N*math.tau; v.append((hx(t)*s,y,(hz(t)-.1)*s+.1))
        for r in range(R):
            for i in range(N): a=o0+r*N+i; b=o0+r*N+(i+1)%N; q=(a,b,b+N,a+N); f.append(q if sgn<0 else q[::-1])
    h=mesh('heart',v,f,m['iron'],True); 
    for t in range(0,N,4): x,z=hx(t/N*math.tau)*.84,(hz(t/N*math.tau)-.1)*.84+.1; ball(.045,m['gold'],(x,-.24,z))
    P=[(-.10,.62),(.06,.42),(-.12,.22),(.10,.02),(-.05,-.20),(.04,-.5)]; tube([(x,-.445+abs(z-.1)*.10,z) for x,z in P],.028,m['hot'],taper=[.5,1,1.2,1.1,.9,.3])
    chain(m,(-2.4,-.38,1.05),(2.4,-.50,-.62),s=.8); chain(m,(-2.4,.1,-.85),(2.4,.2,1.25),s=.8); key((-2.4,-3,3),280,(.75,.88,1)); rim((2,2.5,1.5),240,(1,.35,.2)); warm((1.8,-2.5,-.5),50); end('ironNerve',(0,-5,.3),(0,0,.12),50)
def laneProbe():
    m=begin(12,(.05,.05,.09)); floor(m,-.95,k='earth',bw=1.6,bd=1.1)
    for i,(x,y,l) in enumerate(((-1.35,.9,.08),(0,0,0),(1.35,.9,-.08))):
        o=lathe([(.17,-1.2),(.18,.2),(.165,.95),(.01,1.55)],m['wood'],(x,y,0),14); o.rotation_euler=(0,l,0); rope(m,[(x+.19*math.cos(a/10*math.tau)+l*.3,y+.19*math.sin(a/10*math.tau),.30+a*.008) for a in range(31)],.035)
    for i,(x,y) in enumerate(((-2.6,2.4),(-.7,2.6),(.75,2.5),(2.6,2.3))): lathe([(.17,-1.2),(.18,.2),(.165,.85),(.01,1.4)],m['wood'],(x,y,-.1),14)
    cloth_strip(m,curve([(.16,-.16,.42),(.55,-.3,.52),(.85,-.3,.36),(1.25,-.35,.44)]),lambda t:.26*(1-t*.4),wave=.05); key((-2,-3,3),200,(.8,.85,1)); lamp('SPOT',(0,-2.2,4),500,(1,.75,.45),.3,(0,0,.3)); rim((0,4,1.5),260,(.55,.6,1)); end('laneProbe',(0,-5,.8),(0,0,.20),50)
def lastWord():
    m=begin(13,(.04,.03,.05)); I=m['iron']; floor(m,-.62)
    def jaw(s):
        P=[]; 
        for i in range(25): t=i/24*math.pi; P.append((1.18*math.cos(t),s*(.18+.72*math.sin(t)),-.42+.80*math.sin(t)))
        tube(P,.062,I)
        for i in range(2,24,2):
            p=V3(P[i]); d=V3((-.25*p.x,-s*.75,.55)).normalized(); tube([p,p+d*.34],.065,m['steel'],taper=[1,.05])
    jaw(-1); jaw(1); lathe([(0,0),(.40,0),(.42,.04),(.36,.09),(0,.09)],m['gold'],(0,0,-.46)); box((0,0,-.50),(2.9,.26,.08),I)
    for x in (-1.3,1.3): tube([(x-.12,0,-.5),(x-.12,0,-.2),(x,0,-.05),(x+.12,0,-.2),(x+.12,0,-.5)],.05,I)
    chain(m,(1.45,-.1,-.45),(3.4,-1.2,-.5)); key((-2.2,-2.6,3.2),260,(.7,.85,1)); rim((2,3,1.4),240,(1,.4,.2)); warm((0,-2.5,.2),26); end('lastWord',(0,-4.6,1.75),(0,0,-.05),50)
if __name__=='__main__':
    for n in sys.argv[1:]: globals()[n]()

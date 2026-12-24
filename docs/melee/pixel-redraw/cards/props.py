# 카드 소품. 검과 낫은 원화의 모양을 따라 한 번만 만들고 모든 카드가 함께 쓴다.
from scene import *
from mathutils import Matrix,Quaternion
V3=Vector
def M():  # 재질. 이름이 dot2의 팔레트 이름이다
    m={}
    m['steel']=mat('steel',(.36,.39,.44),(.55,.58,.63),metal=.75,rough=.32,bump=.12,scale=9)
    m['iron']=mat('iron',(.055,.055,.065),(.13,.12,.13),metal=.7,rough=.45,bump=.45,scale=14)
    m['gold']=mat('gold',(.55,.30,.09),(.75,.46,.15),metal=.9,rough=.32,bump=.3,scale=14)
    m['wood']=mat('wood',(.07,.032,.02),(.19,.09,.045),rough=.55,bump=.5,scale=5,stretch=(1,8,8))
    m['shaft']=mat('shaft',(.10,.05,.025),(.26,.14,.07),rough=.5,bump=.4,scale=9,stretch=(1,8,8))
    m['stone']=mat('stone',(.05,.055,.075),(.13,.13,.16),rough=.75,bump=.9,scale=3,dist=.05)
    m['cloth']=mat('cloth',(.16,.008,.016),(.42,.025,.035),rough=.85,bump=.35,scale=5)
    m['cord']=mat('cord',(.30,.18,.08),(.52,.33,.16),rough=.85,bump=.6,scale=40)
    m['leather']=mat('leather',(.045,.02,.018),(.12,.055,.04),rough=.6,bump=.5,scale=16)
    m['vine']=mat('vine',(.05,.10,.035),(.13,.20,.06),rough=.5,bump=.5,scale=12)
    m['thorn']=mat('thorn',(.30,.22,.10),(.52,.42,.2),rough=.4)
    m['bone']=mat('bone',(.55,.48,.36),(.78,.70,.55),rough=.6,bump=.3,scale=9)
    m['blood']=mat('blood',(.30,.004,.01),(.50,.01,.02),rough=.12)
    m['hot']=mat('hot',(1,.3,.05),emit=(1,.32,.06),strength=5)
    m['glow']=mat('glow',(.5,.9,1),emit=(.35,.8,1),strength=6)
    m['green']=mat('green',(.4,1,.3),emit=(.35,1,.25),strength=5)
    m['red']=mat('red',(1,.05,.05),emit=(1,.04,.05),strength=5)
    m['glass']=mat('glass',(.10,.16,.20),(.16,.24,.28),rough=.08)
    m['water']=mat('water',(.02,.035,.07),rough=.05)
    m['parch']=mat('parch',(.42,.31,.17),(.62,.48,.29),rough=.9,bump=.4,scale=7)
    m['earth']=mat('earth',(.05,.03,.02),(.13,.085,.05),rough=.95,bump=1,scale=5,dist=.06)
    m['ice']=mat('ice',(.16,.34,.62),(.40,.62,.90),rough=.16,bump=.1,scale=6)
    m['ghost']=mat('ghost',(.30,.10,.14),(.45,.16,.20),metal=.5,rough=.4)
    m['blackwater']=mat('blackwater',(.012,.010,.02),rough=.06)
    m['leaf']=mat('leaf',(.07,.17,.05),(.15,.30,.08),rough=.5,bump=.3,scale=8)
    m['moon']=mat('moon',(1,.85,.55),(.9,.62,.3),bump=.3,scale=3,emit=(1,.78,.42),strength=.9)
    m['deepgreen']=mat('deepgreen',(.02,.06,.05),(.05,.12,.09),scale=2,emit=(.1,.3,.2),strength=.25)
    m['void']=mat('void',(.006,.005,.01),rough=1)
    m['dark']=mat('dark',(.006,.005,.01),rough=1)
    return m
def grp(ps,loc=(0,0,0),rot=(0,0,0),s=1):
    g=bpy.data.objects.new('g',None); bpy.context.scene.collection.objects.link(g)
    for o in ps:
        if o.parent is None: o.parent=g
    g.location=loc; g.rotation_euler=rot; g.scale=(s,)*3; return g
def ring(R,r,m,loc=(0,0,0),rot=(0,0,0),n=40,sq=1): o=tube([(R*math.cos(i/n*math.tau),R*sq*math.sin(i/n*math.tau),0) for i in range(n)],r,m,cyc=True); o.location=loc; o.rotation_euler=rot; return o
def rod(a,b,r,m,taper=None): return tube([a,b],r,m,taper=taper)
def ball(r,m,loc,sq=1): n=12; o=lathe([(max(.001,r*math.sin(math.pi*i/n)),-r*sq*math.cos(math.pi*i/n)) for i in range(n+1)],m,loc,24); return o
def plate(pts,m,th=.04,ridge=None):  # xz 평면 윤곽을 두께 있는 판으로
    n=len(pts); v=[(x,-th/2,z) for x,z in pts]+[(x,th/2,z) for x,z in pts]; f=[tuple(range(n)),tuple(range(n,2*n))[::-1]]+[(i,i+n,(i+1)%n+n,(i+1)%n) for i in range(n)]; o=mesh('pl',v,f,m); return o
def sword(m,L=2.6,cut=None):  # +x가 칼끝. 곧은 외날에 가까운 장검, 금테 코등이, 감은 손잡이
    w=.115; ps=[]; X=[0,L*.86,L*.95,L]; out=[(0,w),(L*.84,w*.86),(L*.95,w*.42),(L,-w*.30)]; low=[(0,-w),(L*.84,-w*.92),(L*.95,-w*.78),(L,-w*.30)]
    if cut: out=[(0,w),(cut,w*.95)]; low=[(0,-w),(cut-.12,-w*.95)]
    n=len(out); v=[];f=[]
    for (a,b),(c,d) in zip(out,low): mid=(b*.35+d*.65); v+=[(a,0,b),((a+c)/2,-.030,mid),((a+c)/2,.030,mid),(c,0,d)]
    for i in range(n-1):
        q=i*4; p=q+4; f+=[(q,q+1,p+1,p),(q+1,q+3,p+3,p+1),(q,p,p+2,q+2),(q+2,p+2,p+3,q+3)]
    ps.append(mesh('bl',v,f,m['steel'])); g=lathe([(.10,-.035),(.24,-.03),(.27,0),(.24,.03),(.10,.035)],m['gold'],(-.03,0,0),28); g.rotation_euler=(0,math.pi/2,0); g.scale=(1,.62,1); ps.append(g)
    c=lathe([(.10,-.05),(.115,0),(.10,.05)],m['gold'],(.05,0,0),20); c.rotation_euler=(0,math.pi/2,0); ps.append(c)
    ps.append(rod((-.05,0,0),(-.86,0,0),.062,m['leather'])); ps+=[ring(.068,.012,m['cord'],(-.12-i*.085,0,0),(0,math.pi/2+.35*(-1)**i,0),16) for i in range(9)]; ps.append(ball(.092,m['gold'],(-.92,0,0),1.0)); return ps
def hook2(m):  # 리브의 갈고리 낫. +x 끝에 날
    ps=[rod((-4.2,0,0),(0,0,0),.062,m['wood'])]
    for x,w,r in ((-.10,.16,.105),(-.34,.06,.095),(-1.0,.14,.095),(-1.17,.05,.088)): o=lathe([(r*.86,-w/2),(r,-w/2+.02),(r*1.06,0),(r,w/2-.02),(r*.86,w/2)],m['gold'],(x,0,0),24); o.rotation_euler=(0,math.pi/2,0); ps.append(o)
    outer=cr([(-.16,.05),(-.10,.42),(.22,.78),(.72,.90),(1.20,.70),(1.50,.28),(1.58,-.12)]); inner=cr([(.12,-.02),(.16,.22),(.36,.44),(.72,.52),(1.08,.40),(1.38,.12),(1.58,-.12)])
    ps.append(blade_mesh(outer,inner,m['steel'],.06)); ps.append(blade_mesh(cr([(-.12,-.05),(-.10,-.22),(-.24,-.42)],6),cr([(.10,-.02),(.04,-.24),(-.24,-.42)],6),m['steel'],.05)); return ps
def arrow2(m,L=2.2,h=.55,tip=True,fl=True):  # 원점이 촉 뿌리, +x가 촉
    ps=[rod((0,0,0),(-L,0,0),.032,m['shaft'])]
    if tip:
        o=[(.86*h,0),(.60*h,.13*h),(.30*h,.225*h),(-.16*h,.30*h),(-.02*h,.085*h),(-.03*h,.06*h)]; v=[(a,0,b) for a,b in o]+[(a,0,-b) for a,b in o[1:]][::-1]; n=len(v); v+=[(.66*h,-.045,0),(-.03*h,-.06,0),(.66*h,.045,0),(-.03*h,.06,0)]; f=[]
        for i in range(n): j=(i+1)%n; q=0 if (v[i][0]+v[j][0])/2>.45*h else 1; f+=[(j,i,n+q),(i,j,n+2+q)]
        f+=[(2,n+1,n),(n-2,n,n+1),(2,n+2,n+3),(n-2,n+3,n+2)]; ps.append(mesh('h',v,f,m['steel'])); ps.append(rod((.04,0,0),(-.13,0,0),.048,m['steel']))
    if fl:
        for a in (math.pi/2,-.4,math.pi+.4): c,s_=math.cos(a),math.sin(a); ps.append(mesh('f',[(x,r*c,r*s_) for x,r in ((-L+.55,.03),(-L+.44,.12),(-L+.2,.18),(-L+.02,.19),(-L+.08,.12),(-L+.05,.03))],[(0,1,2,3,4,5)],m['cloth']))
        ps+=[rod((-L+.62,0,0),(-L+.56,0,0),.04,m['cord']),rod((-L+.03,0,0),(-L-.03,0,0),.04,m['cord'])]
    return ps
def link(m,k='iron',a=.34,b=.20,r=.062): P=[(a*math.copysign(abs(math.cos(t))**.75,math.cos(t)),b*math.sin(t),0) for t in [i/28*math.tau for i in range(28)]]; return tube(P,r,m[k],cyc=True)
def chain(m,a,b,k='iron',s=1.):
    a,b=V3(a),V3(b); d=b-a; st=.50*s; n=max(1,int(d.length/st)); q=d.to_track_quat('X','Z'); out=[]
    for i in range(n+1): o=link(m,k); o.scale=(s,)*3; o.rotation_mode='QUATERNION'; o.rotation_quaternion=q@Quaternion((1,0,0),(i%2)*math.pi/2+.35); o.location=a+d*(i/max(1,n)); out.append(o)
    return out
def floor(m,z=0,x=5,y0=-2,y1=7,bw=.8,bd=.55,k='stone',seed=1):
    random.seed(seed); y=y0;r=0; mesh('p',[(-30,-30,z-.2),(30,-30,z-.2),(30,60,z-.2),(-30,60,z-.2)],[(0,1,2,3)],m['void'])
    while y<y1:
        X=-x-(bw/2 if r%2 else 0)
        while X<x: w=bw*random.uniform(.8,1.2); box((X+w/2,y+bd/2,z-.1+random.uniform(-.015,.015)),(w-.03,bd-.03,.2),m[k],(random.uniform(-.02,.02),random.uniform(-.02,.02),0),b=.035); X+=w
        y+=bd;r+=1
def backwall(m,y=3,seed=2,bw=.9,bh=.42,z0=-1,z1=4,x=5,k='stone'): random.seed(seed); wall(m[k],y,-x,x,z0,z1,bw,bh)
def rope(m,P,r=.05,k='cord',tw=2.6):  # 두 가닥 꼰 밧줄
    P=[V3(p) for p in P]; o=[]
    for s in (0,math.pi):
        Q=[];d=0
        for i,p in enumerate(P):
            t=(P[min(i+1,len(P)-1)]-P[max(i-1,0)]).normalized(); u=t.cross(V3((0,.3,1))).normalized(); v=t.cross(u); d+=(p-P[max(i-1,0)]).length; a=d/r/tw+s; Q.append(p+u*r*.55*math.cos(a)+v*r*.55*math.sin(a))
        o.append(tube(Q,r*.66,m[k]))
    return o
def curve(pts,n=14): return cr([tuple(p) for p in pts],n)
def cloth_strip(m,P,w,k='cloth',wave=.1,ax=(0,0,1)):  # 물결치는 천 띠
    P=[V3(p) for p in P]; n=len(P); W=7; v=[];f=[]
    for i,p in enumerate(P):
        for j in range(W): u=(j/(W-1)-.5); v.append(p+V3(ax)*(u*w(i/(n-1)) if callable(w) else u*w)+V3((0,wave*math.sin(i*.55+j*.9),0)))
    for i in range(n-1):
        for j in range(W-1): q=i*W+j; f.append((q,q+1,q+W+1,q+W))
    return mesh('cl',v,f,m[k],True)
def key(l=(-2.5,-3,3.5),e=220,c=(.75,.88,1),t=(0,0,0),s=1.): return lamp('AREA',l,e,c,s,t)
def warm(l=(2.5,-1.5,1.5),e=90,t=(0,0,0),s=.8): return lamp('AREA',l,e,(1,.55,.24),s,t)
def rim(l=(1.5,3,2),e=200,c=(1,.3,.25),t=(0,0,0),s=1.): return lamp('AREA',l,e,c,s,t)
def drop(m,l,s=.12): return lathe([(.0,-s),(s*.62,-s*.78),(s*.88,-s*.3),(s*.72,s*.2),(s*.34,s*.85),(.0,s*1.7)],m['blood'],l,20)
def shard(m,k,l,d,L,w): d=V3(d).normalized(); u=d.cross(V3((.2,.5,1))).normalized(); v=d.cross(u); l=V3(l); P=[l-d*L*.35]+[l+u*w*math.cos(a)+v*w*math.sin(a) for a in (0,1.3,2.7,4.2,5.3)]+[l+d*L*.65]; return mesh('sh',P,[(0,1+(i+1)%5,1+i) for i in range(5)]+[(6,1+i,1+(i+1)%5) for i in range(5)],m[k])
def end(name,cam=(0,-5,1),t=(0,0,.4),lens=50,e=.15,W=128,H=96,k=4,S=28): finish(name,W,H,cam,t,lens,S,k=k,exposure=e)
def begin(seed=1,bg=(.03,.04,.07),s=.6): start(seed); world(bg,s); return M()

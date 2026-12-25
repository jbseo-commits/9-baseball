import sys; sys.path[:0]=['../cards','../boat-under']
# 피난 수레: 나무 짐칸, 천 지붕, 이불 보따리. 할머니가 사이에 앉도록 뒤쪽과 앞쪽을 따로 찍는다
from props import *
part=sys.argv[1]; K=4; U=40; LENS=266; D=24
random.seed(4); m=begin(4,(.10,.09,.14),.7)
wood=mat('wood',(.10,.045,.022),(.30,.15,.07),rough=.6,bump=.55,scale=5,stretch=(1,8,8)); post=mat('post',(.09,.04,.02),(.24,.12,.055),rough=.6,bump=.4,scale=5,stretch=(8,8,1)); iron=m['iron']
red=mat('cloth',(.22,.02,.025),(.40,.05,.05),rough=.9,bump=.35,scale=6); cream=mat('cream',(.42,.30,.18),(.60,.46,.30),rough=.9,bump=.35,scale=6); blue=mat('blue',(.04,.07,.12),(.09,.14,.22),rough=.9,bump=.4,scale=6); sack=mat('sack',(.22,.15,.08),(.38,.28,.16),rough=.95,bump=.6,scale=14); cord=m['cord']; basket=mat('basket',(.18,.09,.035),(.40,.22,.09),rough=.8,bump=.5,scale=20)
X0,X1=-1.08,1.20
def hoop(prof,m,n=72):  # 가운데가 뚫린 테
    v=[(r*math.cos(i/n*math.tau),z,r*math.sin(i/n*math.tau)) for r,z in prof for i in range(n)]; N=len(prof); return mesh('h',v,[(j*n+i,j*n+(i+1)%n,((j+1)%N)*n+(i+1)%n,((j+1)%N)*n+i) for j in range(N) for i in range(n)],m,False)
def roof(y0,y1,front):
    N=48; z=lambda x:2.60+.26*(1-(x/1.22)**2)
    for i in range(N):  # 세로 줄무늬 천. 살마다 살짝 처진다
        a=-1.22+2.44*i/N; b=-1.22+2.44*(i+1)/N; s=i%8; c=cream if s in(5,7) else blue if s==6 else red
        sag=lambda x:-.030*abs(math.sin((x+1.22)/2.44*math.pi*4)); v=[];f=[]
        M=8
        for j in range(M+1): y=y0+(y1-y0)*j/M; q=.10*(1-((j/M-.5)*2)**2); v+=[(a,y,z(a)+sag(a)+q),(b,y,z(b)+sag(b)+q)]
        for j in range(M): f.append((2*j,2*j+1,2*j+3,2*j+2))
        mesh('r',v,f,c)
        if front:
            h=lambda x:.21+.085*abs(math.sin((x+1.22)/2.44*math.pi*8)); w=lambda x:.03*math.sin(x*17); mesh('v',[(a,y0-.01+w(a),z(a)+sag(a)),(b,y0-.01+w(b),z(b)+sag(b)),(b,y0-.04+w(b)*1.6,z(b)-h(b)),(a,y0-.04+w(a)*1.6,z(a)-h(a))],[(0,3,2,1),(0,1,2,3)],c)
            if i%2==0: ball(.022,cream,(a,y0-.05,z(a)-h(a)-.015))
    if front: tube([(x/20*1.22,y0-.02,z(x/20*1.22)+.012) for x in range(-20,21)],.022,cream)
if part=='back':
    box((.06,.42,1.09),(2.28,.07,.62),wood,b=.01); box((.06,0,.80),(2.28,.9,.07),wood,b=.01)
    for x in (-.98,1.10): rod((x,.40,.8),(x,.40,2.75),.032,post)
    roof(-.02,.50,False); rod((-1.0,.40,2.58),(1.12,.40,2.58),.024,post)
    # 등 뒤의 짐: 이불 두루마리, 자루, 바구니, 매달린 냄비
    for (x,z,r,c) in ((.74,1.58,.20,blue),(.74,1.93,.165,red)):
        o=lathe([(.0,-.36),(r*.8,-.36),(r,-.32),(r*1.02,0),(r,.32),(r*.8,.36),(.0,.36)],c,(x,.12,z),28); o.rotation_euler=(math.pi/2,0,0); [ring(r*f,.012,cream,(x,-.25,z),(math.pi/2,0,0),24) for f in (.72,.42)]
    lathe([(.0,-.02),(.21,.0),(.27,.14),(.25,.34),(.13,.46),(.07,.50),(.12,.57),(.10,.60),(0,.58)],sack,(.34,.24,1.34),28); ring(.085,.018,cord,(.34,.24,1.84))
    lathe([(.0,.0),(.17,.0),(.22,.10),(.24,.27),(.22,.28),(.20,.12),(0,.06)],basket,(-.80,.22,1.38),26); [ring(.19+.02*i,.014,cord,(-.80,.22,1.44+.07*i)) for i in range(3)]; [ball(.075,red,(-.80+dx,.18,1.68+dz)) for dx,dz in ((-.09,0),(.07,.01),(-.01,.07))]
elif part=='front':
    for i,z in enumerate((.90,1.10,1.30)): box((.06+random.uniform(-.01,.01),-.45,z),(2.30,.075,.185),wood,(0,random.uniform(-.006,.006),0),b=.016)
    box((.06,-.45,1.43),(2.40,.13,.06),wood,b=.015); box((.06,-.40,.77),(2.36,.16,.09),wood,b=.015)
    for x in (-.88,-.62,.74,1.0):
        box((x,-.50,1.09),(.075,.03,.68),iron,b=.008); [ball(.022,m['gold'],(x,-.525,z)) for z in (.84,1.09,1.35)]
    for y in (-.46,.42): box((X1+.03,y,1.22),(.10,.10,.98),post,b=.02)
    for z in (.92,1.12,1.32,1.52): box((X1+.05,-.02,z),(.06,.92,.17),wood,b=.012)
    box((X1+.05,-.02,1.70),(.11,1.02,.10),post,b=.025); [ring(.075,.016,cord,(X1+.045,-.50+.03*i,1.70),(math.pi/2,0,0),16) for i in range(3)]
    for x in (-1.0,1.10): rod((x,-.45,1.40),(x,-.45,2.55),.036,post); box((x,-.45,1.47),(.10,.10,.05),iron,b=.01)
    rod((-1.02,-.45,1.0),(-1.42,-.50,1.02),.045,post,taper=[1,.85]); [ring(.052,.014,cord,(-1.27-.035*i,-.482,1.015),(0,math.pi/2,0),14) for i in range(4)]
    # 짐칸 난간에 걸친 조각 이불
    N=26; 
    for i in range(N):
        a=-.52+1.02*i/N; b=-.52+1.02*(i+1)/N; g=lambda x:.022*math.sin(x*19+.6); L=lambda x:.33+.03*math.sin(x*9); q=[(0,.05),(-.095,.035),(-.115,-.05)]
        for j in range(6): pass
        rows=[(-.38,1.475),(-.50,1.485),(-.545,1.44)]+[(-.55-.012*t,1.44-L(a)*t/6) for t in range(1,7)]
        for j in range(len(rows)-1):
            (y0,z0),(y1,z1)=rows[j],rows[j+1]; k=1 if j>1 else .3; c=[red,blue,cream][((i//5)+(j//2))%3]; mesh('q',[(a,y0+g(a)*k,z0),(b,y0+g(b)*k,z0),(b,y1+g(b)*k,z1),(a,y1+g(a)*k,z1)],[(0,3,2,1),(0,1,2,3)],c)
    roof(-.56,.0,True)
    # 뒤 기둥에 매단 냄비
    rod((1.10,-.52,2.30),(1.10,-.58,2.02),.010,cord); lathe([(0,0),(.10,.015),(.135,.08),(.13,.17),(.145,.18),(.11,.185),(0,.18)],iron,(1.10,-.60,1.80),24); tube([(1.10+.13*math.cos(a),-.60,1.96+.10*math.sin(a)) for a in [i/10*math.pi for i in range(11)]],.012,iron)
else:  # 바퀴 여섯 장. 살이 여덟이라 45도를 여섯으로 나눈다
    ps=[hoop([(.150,-.07),(.185,-.06),(.185,-.02),(.150,-.02)],iron,40)]
    ps.append(hoop([(.565,-.055),(.585,-.07),(.665,-.07),(.682,-.055),(.682,.06),(.565,.06)],wood))
    ps.append(hoop([(.672,-.075),(.712,-.068),(.712,.068),(.672,.075)],iron))
    for i in range(8): a=i/8*math.tau; ps.append(rod((.10*math.cos(a),0,.10*math.sin(a)),(.60*math.cos(a),0,.60*math.sin(a)),.040,post,taper=[1.15,.8]))
    for i in range(8): a=(i+.5)/8*math.tau; ps.append(box((.61*math.cos(a),-.07,.61*math.sin(a)),(.05,.02,.12),iron,(0,-a+math.pi/2,0),b=.004))
    for prof,c in (([(0,-.17),(.075,-.17),(.10,-.15),(.13,-.09),(.165,-.05),(.165,.05),(0,.05)],post),([(0,-.20),(.05,-.195),(.072,-.17),(.072,-.15),(0,-.15)],m['gold'])): o=lathe([(r,z) for r,z in prof],c,(0,0,0),30); o.rotation_euler=(math.pi/2,0,0); o.scale=(1,1,-1); ps.append(o)
    g=grp(ps)
cz=0 if part=='wheel' else (121-62.5)/U; cx=0 if part=='wheel' else (65-58)/U
lamp('AREA',(cx-2.6,-3.0,cz+2.2),230,(1,.66,.34),1.0,(cx,0,cz)); lamp('AREA',(cx+3.4,1.2,cz+1.2),190,(1,.52,.22),1.4,(cx,0,cz)); lamp('AREA',(cx-3,2.0,cz+2.8),120,(.42,.56,1),1.2,(cx,0,cz)); lamp('AREA',(cx+1.5,-4,cz+.2),46,(.55,.62,1),2,(cx,0,cz))
bpy.context.scene.render.film_transparent=True
w,h=(60,60) if part=='wheel' else (130,125); lens=36*D*U/w
if part=='wheel':
    import bpy as B; n=int(sys.argv[2]); g.rotation_euler=(0,math.radians(7.5*n),0); finish('w%d'%n,w,h,(0,-D,.0),(0,0,0),lens,24,k=K,exposure=.2)
else: finish(part,w,h,(cx,-D,cz+1.6),(cx,0,cz),lens,30,k=K,exposure=.2)

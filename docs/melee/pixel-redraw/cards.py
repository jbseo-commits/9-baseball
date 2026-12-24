from kit import *
STL='0c111c 1f2c3a 3a5262 5f7f8c 93afb0 cbdccb ffffe8'; SH='160a14 30121f 541f2c 84363a b75f4c'; GO='2d1610 6b3a16 ab6c22 e2a63f ffe08a fffad8'
TR='0b1812 16301c 2b5526 508a30 8fc743 d2f26c fbffd0'; LF='0d1a12 1d3a1e 38682a 6ba03a b3dc5c'; RT='150b10 2f1a19 553021 83502d b57e45 e6b973'
def new(seed): a=Art(128,96,seed); a.TB=np.tile(BAY,(25,33))[:96,:128]; return a
def edge(a,m,c='07090d'): a.put(nd.binary_dilation(m)&~m,0,c)
def arc(a,cx,cy,rx,ry,r0,r1,t0,t1,seed,pw=1.3,hot=1.,rot=0):
    x=(a.X-cx)*np.cos(rot)+(a.Y-cy)*np.sin(rot); y=-(a.X-cx)*np.sin(rot)+(a.Y-cy)*np.cos(rot); r=np.hypot(x/rx,y/ry); th=np.arctan2(y/ry,x/rx); t=(th-t0)/(t1-t0); k=(r-r0)/(r1-r0); m=(t>0)&(t<1)&(k>0)&(k<1); T=np.clip(t,0,1)
    nar=.5+.5*T**.7; m&=(k>1-nar); e=T**pw*5.2*hot+(a.noise(r*26*max(rx,ry)/60,T*3.2,seed)-.5)*2.6-(1-k)*2.6+(k>.86)*1.7; q=m&(e>.55); a.put(q,e,TR,.5); return q
def weapon(a,hx_,hy_,ang,k,L=110,warm=None):
    c,s=np.cos(ang),np.sin(ang); w=lambda p:[(hx_+(x*c-y*s)*k,hy_+(x*s+y*c)*k) for x,y in p]
    m,T,q=a.stroke(w([(-L,0),(2,0)]),3.5*k); edge(a,m); a.put(m,2.5-q*1.35*np.sign(c or 1)+(a.noise(T*L*k/5,q*2+4,3)-.5)*1.,SH); a.put(m&(abs(q*np.sign(c or 1)+.55)<.17),4,SH)
    for u in range(12,L,23):  # 가시 감은 금고리
        m,_,q=a.stroke(w([(-u-5,-3.6),(-u,3.6)]),1.8*k); m2,_,q2=a.stroke(w([(-u+4,-3.6),(-u-2,3.6)]),1.5*k); mm=m|m2; edge(a,mm); a.put(mm,2.4-q*1.2,GO); m,T,_=a.stroke(w([(-u,-3),(-u+4,-9.5)]),1.5*k,1,.1); edge(a,m); a.put(m,2.5+T*2,GO)
    out=spl(w([(-3,-4),(5,-22),(22,-37),(46,-42),(69,-32),(85,-8)]),14); inn=spl(w([(85,-8),(69,-19),(49,-24),(31,-19),(18,-6),(11,6),(0,6)]),14); b=a.poly(np.r_[out,inn]); edge(a,b)
    _,_,q=a.stroke(inn,18*k); D=np.abs(q)*18; _,_,qo=a.stroke(out,18*k); DO=np.abs(qo)*18; ux=((a.X-hx_)*c+(a.Y-hy_)*s)/k; i=2.45+(a.noise(ux/2.5,D/9,7)-.5)*1.5+np.exp(-((ux-40-D*.3)/7)**2)*1.7+np.exp(-((ux-66)/4)**2)*1.2; a.put(b,i,STL); a.put(b&(D<5.4),4.4+(np.sin(ux*1.3)>.4)*.8,STL); a.put(b&(abs(D-6)<.7),1.4,STL); a.put(b&(D<1.7),6,STL); a.put(b&(DO<1.8),1.6,STL); a.put(b&(abs(DO-2.6)<.8),4.,STL)
    for x0,wd in ((-9,5.2),(-4.5,6.4),(0.5,7.4),(5.5,6.2)):  # 날을 문 금 이음쇠: 네 겹으로 감긴 가시 줄기
        m,T,q=a.stroke(w([(x0-1.5,-wd),(x0+1.5,wd)]),2.5*k); edge(a,m); a.put(m,2.5-q*1.0-(T-.45)*2.4,GO)
    for p,q_ in (((-6,-6),(-13,-15)),((1,8),(-5,17)),((5,-8),(1,-17))): m,T,_=a.stroke(w([p,q_]),2.1*k,1,.05); edge(a,m); a.put(m,2.4+T*2.4,GO)
    return w([(85,-8)])[0]
def leaf(a,x,y,an,l,b=2): m,T,q=a.stroke([(x,y),(x+np.cos(an)*l,y+np.sin(an)*l)],l*.30,.55,.35); edge(a,m); a.put(m,b-q*1.1+T*.8,LF); a.put(m&(abs(q)<.2),b+1.8,LF)
def vine(a,pts,w,ramp=LF,th=7,b=2.2,sd=1):
    c=spl(pts,10); m,T,q=a.stroke(c,w,1,.45); edge(a,m); a.put(m,b-q*1.2+(a.noise(a.X/2,a.Y/2,sd)-.5)*1.2,ramp)
    for k in range(5,len(c)-3,th): t=c[k+1]-c[k-1]; t/=np.hypot(*t)+1e-6; n=np.array([-t[1],t[0]])*(1 if (k//th)%2 else -1)+t*.6; m,T,_=a.stroke([c[k],c[k]+n*5.4],1.3,1,.05); edge(a,m); a.put(m,b+T*2.2,ramp)
def spark(a,x,y,n,seed,ramp='6f3a1c d9822f ffd06a fffbe0',R_=20):
    r=np.random.default_rng(seed)
    for _ in range(n): an=r.uniform(0,6.28); d0=r.uniform(3,R_*.6); d1=d0+r.uniform(2,8); m,T,_=a.stroke([(x+np.cos(an)*d0,y+np.sin(an)*d0),(x+np.cos(an)*d1,y+np.sin(an)*d1)],.7); a.put(m,3.4-T*2.6,ramp)
    for l in ((9,0),(0,9),(4,4),(4,-4)):
        m,T,_=a.stroke([(x-l[0],y-l[1]),(x,y),(x+l[0],y+l[1])],1.2,.2,.2); a.put(m,3,ramp)
    a.put(np.hypot(a.X-x,a.Y-y)<2.6,3,ramp)
def back(a,ramp,cx,cy,sd,hor=None):
    g=np.exp(-(((a.X-cx)/62)**2+((a.Y-cy)/40)**2)); a.put(np.ones_like(g,bool),.3+g*2.7+(a.fbm(a.X/26,a.Y/9,sd)-.5)*3.2,ramp,.8)
def ground(a,y0,sd,ramp='090a10 151722 242a34 3a4448 58645c 86907a'):
    p=np.maximum(a.Y-y0,0)+1; row=np.log(p+3)*4.2; ri=np.floor(row); fx=((a.X-64)*22/(p+9)/15+ri*.5+100)%1; fy=row%1; e=np.minimum(np.minimum(fx,1-fx)*2.2,np.minimum(fy,1-fy)*1.7); a.put(a.Y>=y0,.4+np.clip(e*5,0,2.1)+(a.noise(a.X/3,a.Y/1.6,sd)-.5)*1.6+(fy<.25)*.8*(e>.18)+np.exp(-((a.X-84)/34)**2)*1.1,ramp)
# 1 가시 휩쓸기
a=new(3); back(a,'0a1113 11211f 1b3630 2c5540 4d7f4c',84,52,11)
for x,h in ((8,60),(23,44),(112,56),(121,40)): vine(a,[(x,98),(x+4,98-h*.5),(x-3,98-h)],1.6,'0a1210 121f19 1c3022 2a4a2b 3c6634',8,.9)
arc(a,46,66,72,58,.60,1.0,-3.3,-.30,21,1.0,1.05); arc(a,46,66,72,58,.44,.56,-2.9,-.5,22,1.5,.75)
weapon(a,50,42,.36,.92); vine(a,[(-4,58),(14,28),(40,10),(70,8),(94,18),(108,34)],2.1,LF,6,2.5,5); vine(a,[(20,90),(44,80),(72,84),(98,74),(116,80)],1.9,LF,7,2,6)
for x,y,an,l in ((27,17,-1.1,9),(58,5,.5,8),(100,24,.9,9),(110,52,1.3,8),(88,82,.3,8),(38,72,2.6,8),(14,42,3.6,7)): leaf(a,x,y,an,l,2.4)
spark(a,118,74,9,4,'2b5526 8fc743 e2ff86 ffffe6',16); a.clean(); a.save('card-hookReap.png')
# 2 뿌리째 쓸기
a=new(4); back(a,'0d0c13 1c181e 332a27 54422c 806432',78,40,12); y0=58+3*np.sin(a.X/9)+2*np.sin(a.X/3.7)-9*np.exp(-((a.X-80)/13)**2)
so=a.Y>y0; dp=a.Y-y0; a.put(so,2.7-dp*.055+(a.fbm(a.X/7,a.Y/5,31)-.5)*3.6,RT); a.put(so&(dp<2.4),2.4+(a.noise(a.X/1.5,a.Y,32)-.4)*2.4,LF)
r=np.random.default_rng(6)
for _ in range(17):
    x,y=r.uniform(2,126),r.uniform(68,94); m=np.hypot((a.X-x)/r.uniform(2,5),(a.Y-y)/r.uniform(1.5,3))<1; edge(a,m,'150b10'); nx,ny,_,_=a.normal(m,3); a.put(m,2.6-(nx+ny)*1.4,'1b1a20 34343a 565652 85826f b7ae8c')
arc(a,60,34,74,46,.70,1.0,2.95,.42,23,.9,1.25)
for pts,w in (([(84,62),(78,40),(88,22),(80,4)],4.2),([(80,60),(62,44),(48,40),(30,22)],3.0),([(88,60),(104,42),(110,24),(122,12)],3.2),([(82,42),(96,34),(100,16)],2.2),([(66,46),(60,28),(64,12)],1.9),([(104,42),(118,40),(127,32)],1.7),([(48,40),(40,48),(26,46)],1.6)):
    c=spl(pts,10); m,T,q=a.stroke(c,w,1,.10); edge(a,m); a.put(m,2.7-q*1.5+(a.noise(a.X/2,a.Y/4,33)-.5)*1.7+np.exp(-((T)/.25)**2)*.8,RT)
weapon(a,40,84,-.27,.84); 
for _ in range(24):
    an=r.uniform(-2.9,-.2); d=r.uniform(14,56); x,y=82+np.cos(an)*d*1.1,58+np.sin(an)*d*.85; z=r.uniform(1,3.1); m=a.poly([(x+np.cos(q)*z*r.uniform(.7,1.25),y+np.sin(q)*z*r.uniform(.7,1.2)) for q in np.arange(0,6.2,1.05)]); edge(a,m,'0c070b'); a.put(m,2.2+(a.Y<y)*1.6,RT)
for x,y,an,l in ((58,16,-.6,8),(112,54,.4,8),(24,34,2.5,8),(96,6,-.4,7)): leaf(a,x,y,an,l,2.5)
spark(a,88,62,12,7,'2b5526 8fc743 e2ff86 ffffe6',24); a.clean(); a.save('card-lowReap.png')
# 3 낮게 쓸기
a=new(5); back(a,'0d111b 182132 283a4c 41586a 71857f',92,34,13)
for x,w_,h in ((6,9,40),(27,6,28),(104,8,34),(122,9,46)): m=(abs(a.X-x)<w_)&(a.Y<52)&(a.Y>52-h+(a.noise(a.X/3,a.X*0,int(x))-.5)*9); a.put(m,.6+(a.X>x+w_*.4)*.9+(a.noise(a.X/3,a.Y/2,int(x)+1)>.7),'0b0e17 151d2a 232f3e 384a57')
ground(a,50,41); arc(a,58,60,68,21,.62,1.0,3.5,.18,24,.9,1.15); arc(a,58,60,68,21,.40,.54,3.2,.6,25,1.4,.7)
rr=np.random.default_rng(9)
for _ in range(46):
    x=rr.uniform(0,127); y=rr.uniform(62,95); hh=rr.uniform(4,10); q=[(x,y),(x+rr.uniform(1,4),y-hh*.6),(x+rr.uniform(4,9),y-hh)]; m,T,_=a.stroke(spl(q,6),1.0,1,.2); a.put(m,1+T*2.6*rr.uniform(.6,1),LF)
weapon(a,48,58,.12,.90)
for _ in range(20):
    x=rr.uniform(66,126); y=rr.uniform(30,66); an=rr.uniform(-1.4,.1); l=rr.uniform(3,6); m,T,_=a.stroke([(x,y),(x+np.cos(an)*l,y+np.sin(an)*l)],.9); a.put(m,2+2.5*rr.random(),LF)
spark(a,121,67,14,8,R_=22); 
for x,y,z in ((112,84,9),(98,88,7),(122,78,8)): m=(np.hypot((a.X-x)/1.6,a.Y-y)<z)&(a.TB<.36); a.put(m,1.5+(a.Y<y),'3a3230 6b5a48 a08a66')
a.clean(); a.save('card-livSweep.png')

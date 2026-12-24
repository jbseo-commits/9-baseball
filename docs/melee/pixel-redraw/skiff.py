from kit import *
W,H=320,404; a=Art(W,H,5); X,Y=a.X,a.Y; hy=196; sx,sy=208,176; R=a.r
SKY='120f1f 1b1530 2a1c3f 3f2549 5a2f50 7b3b52 9d4a50 c0604c dc8049 f0a553 fbcb6d ffe9a0'
# 하늘: 띠 + 아래에서 받는 구름빛
v=Y/hy; base=.4+7.6*v**1.55; gl=np.exp(-((X-sx)**2/5200+(Y-sy)**2/2300)); base+=gl*2.4
wx=X+18*a.fbm(X/40,Y/16,31); per=.35+.65*(1-v)
C=a.fbm(wx/(58*per+16),Y/(8*per+3.2),7,5); U=np.roll(a.fbm(wx/(58*per+16),Y/(8*per+3.2),7,5),-3,0)
cl=np.clip((C-.50)*9,0,1.6); under=np.clip((C-U)*16,0,1)*(C>.50)
i=base-cl*(1.5+.5*(1-v))+under*(1.3+2.2*gl+1.1*v)
sk=Y<hy; a.put(sk,i,SKY,.55)
d=np.hypot(X-sx,Y-sy); a.put(sk&(d<33),9.2+(d<29.5),SKY,.9); a.put(sk&(d<26),0,'fff3c4'); a.put(sk&(d<23),0,'fffbe2')
for yy,x0,x1 in ((171,176,214),(172,182,222),(182,196,240),(183,190,236),(189,178,212)): a.put(sk&(Y==yy)&(X>x0)&(X<x1),7+(yy%2),SKY)
for bx,by,s in ((150,96,5),(163,90,4),(139,104,3),(252,120,4),(264,114,3)):
    for sg in (-1,1): m,_,_=a.stroke(spl([(bx,by),(bx+sg*s*.6,by-s*.55),(bx+sg*s*1.3,by-s*.2)],6),.55); a.put(m,1,SKY)
# 건너편 탑과 끊어진 다리
FAR='2a1a35 3a2140 552d49 7d3f4c'; NEA='150f1c 211626 38202e 6b3436'
def tower(x,y,w,h,r,rp,win=True):
    b=(abs(X-x)<=w)&(Y>=y-h)&(Y<=y); a.put(b,1+(X>x+w*.35)+(a.noise(X/2,Y/2,int(x))>.72)*1.-1*(X<x-w*.4),rp)
    a.put((abs(X-x)<=w+1)&(Y>=y-h-2)&(Y<y-h+1),2,rp); a.put((abs(X-x)<=(Y-(y-h-2-r))/r*(w+1.4))&(Y<y-h-1)&(Y>=y-h-2-r),1+(X>x)*1.,rp); a.put((abs(X-x)<.5)&(Y<y-h-r)&(Y>y-h-r-5),1,rp)
    if win:
        for k in range(int(h//13)): 
            if R.random()<.65: q=y-h+6+k*12; wxx=int(x+R.integers(-1,2)); a.put((X==wxx)&(abs(Y-q)<1.6),0,'ffb648')
for t in ((112,hy,3,26,12),(126,hy,5,38,17),(138,hy,3,22,11),(149,hy,4,30,13),(160,hy,6,15,9),(170,hy,2.4,20,9),(181,hy,3,10,6)): tower(*t,FAR)
a.put((Y<=hy)&(Y>=hy-9+((X//3)%2)*2)&(X>104)&(X<186),1+(Y<hy-6),FAR)
deck=hy-31+np.maximum(0,(X-320))*.0
for k in range(4):
    x0=236+k*30; cx=x0+15; m=(X>=x0-3)&(X<=x0+30)&(Y>=deck)&(Y<=hy)&~((((X-cx)/11.2)**2+((Y-(hy-6))/18.)**2<1)|((abs(X-cx)<11.2)&(Y>hy-6)))
    a.put(m,1+(a.noise(X/3,Y/1.6,3)>.62)+((((X-cx)/12.6)**2+((Y-(hy-6))/19.6)**2<1)*1.),NEA)
a.put((X>=230)&(Y>=deck-3)&(Y<deck),2+(Y<deck-2)*1.,NEA); a.put((X>=230)&(Y<deck-3)&(Y>=deck-6)&((X//4)%2==0),1,NEA)
for x,y in ((229,hy-30),(226,hy-27),(231,hy-26),(223,hy-23)): a.put((abs(X-x)<1.6)&(abs(Y-y)<1.2),1,NEA)
# 바다: 원근 좌표에서 물결 기울기를 잰다
SEA='070b17 0c1424 122035 1b2f47 28425a 3b5766 5b6a6e'; GLI='4a2738 7c3c41 b55b43 e08a48 f7b95d ffe294 fff8d6'
p=np.maximum(Y-hy,0)+1.2; wz=30*np.log(p+14); wX=(X-150)/(7+p*.115)
n1=a.fbm(wX+3+wz*.05,wz*.52,51,3); n2=a.fbm(wX+3+wz*.05,wz*.52+.3,51,3); sl=(n1-n2)*4.6*np.clip(.45+p/60,0,1)
f1=a.fbm(X/(3+p*.05),Y/(.9+p*.006),63,2)-.5; sl=sl+f1*(.55+.5*np.exp(-p/40))
i=1.7+1.5*np.exp(-p/26)-p/210+sl*1.5; w=Y>=hy; a.put(w,i,SEA)
vio=(sl>.52)&w&(p>4); a.put(vio,1+(sl>.8)+1.3*np.exp(-p/50),'2b2140 4b2d4f 764053 a25a55')
gw=9+p*.235; g=np.exp(-((X-sx+2+4*np.sin(Y/9))/gw)**2)*(1.05-.0016*p); k=g*1.5+sl*.95; a.put(w&(k>.98)&(g>.10),(k-.98)*5.4+1.3*g*(sl>0),GLI)
a.put((Y==hy)&(abs(X-sx)<60),5,GLI); a.put((Y==hy)&(abs(X-sx)>=60),2,GLI)
# 빈 배
WOOD='140b12 24121a 3b1d1e 5a2e22 7e4527 a5652f cf9145 f3c873'; INN='10090f 1d1016 301a1b 4a2a20 6f4326 a06a34 dda04a'
x0,x1=140,318; t=(X-229)/89; at=np.abs(t); ins=(X>=x0)&(X<=x1); cy=268
near=cy+3-20*at**2.7+3*t; farg=cy-10-14*at**2.3+3*t; keel=near+31*np.maximum(0,1-at**2.5)**.62
# 물에 비친 그림자
rf=(2*(cy+31)-Y)+3*np.sin(Y/2.2); ref=ins&(Y>cy+20)&(Y<cy+66-28*at**2)&(X>x0+9); a.put(ref&(sl<.62),sl*.8+.6,'0a0912 110d18 1d1420 33201f')
inside=ins&(Y>=farg)&(Y<=near)
a.put(inside,1.4+2.6*np.clip((X-215)/90,0,1)+((Y-farg)<3)*.9+(a.noise(X/7,Y/1.1,71)-.5)*1.7-((Y-farg)>9)*.6,INN)
for q in np.linspace(-.8,.8,9): m=inside&(abs(t-q-(Y-farg)*.0012*np.sign(q))<.0068); a.put(m,2.4+1.8*(q>0),INN); a.put(np.roll(m,1,1)&inside,0,INN)
for q,ww in ((-.50,.075),(.02,.085),(.52,.075)):
    yb=(farg+near)/2-1; m=inside&(abs(t-q)<ww)&(Y>farg+2); a.put(m,3.0+1.7*(q>-.1)+(a.noise(X/9,Y,72)-.5)*1.6,INN); a.put(m&(abs(abs(t-q)-ww)<.012),1.3,INN); a.put(np.roll(m,2,1)&~m&inside,0,INN)
hull=ins&(Y>near)&(Y<=keel); vv=np.clip((Y-near)/np.maximum(keel-near,1),0,1); S_=vv*6; fr=S_%1
grain=a.noise(X/11,S_*3.3,81)-.5; warm=np.clip(1-np.abs(X-286)/60,0,1)
i=2.55-vv*1.7+grain*1.6+(fr<.26)*1.15-(fr>.80)*1.7+warm*.8*(1-vv)+(.9*np.exp(-((X-172)/26)**2)*(1-vv)); a.put(hull,i,WOOD)
for q in range(5):
    for z in np.arange(-.86,.9,.115): xx=229+z*89+q*3; yy=(near+(keel-near)*(q+.55)/6)[0,min(W-1,int(xx))]; a.put(hull&(abs(X-round(xx))<.6)&(abs(Y-round(yy))<.6),6 if z>.3 else 4,WOOD)
for e,b in ((farg,4),(near,5)):
    m=ins&(abs(Y-e)<1.9); a.put(m,b-1.6+(Y<e)*1.9+1.1*np.exp(-((X-sx)/46)**2)+warm*.8,WOOD); a.put(ins&(Y-e>=1.9)&(Y-e<3),0,WOOD)
wl=ins&(abs(Y-keel)<1.1)&(sl>-.1); a.put(wl&(a.noise(X/5,Y,90)>.45),3+warm*2,SEA)
for x,s in ((141,-1),(317,1)):
    yt=float((cy+3-20+3*s)); m,_,q=a.stroke([(x+s*0,yt+17),(x-s*1,yt),(x+s*2,yt-13)],3.0); a.put(m,3.2-q*s*-1.6+(s<0)*.8,WOOD); a.put(m&(Y<yt-11),6,WOOD)
# 노: 하나는 배 안에 눕고 하나는 물에 끌린다
def oar(p,bl):
    m,T,q=a.stroke(p,1.9); a.put(nd.shift(m,(2,1),order=0),0,WOOD); a.put(m,4.2-q*1.7+(a.noise(X/6,Y/2,95)>.7),WOOD)
    if bl: m,T,q=a.stroke(bl,4.6,.8,.9); a.put(m,3.8-q*1.6+(abs(q)<.16)*1.6,WOOD)
oar([(196,268),(276,258)],None); oar([(236,259),(172,300)],[(176,297),(150,315)]); m=(abs(Y-314)<2.2)&(X>138)&(X<172)&(sl>-.1); a.put(m,3,SEA)
# 등불
LX,LY=291,226; m,_,q=a.stroke([(306,252),(306,212),(302,208),(292,208)],1.5); a.put(m,2.4-q*1.2,'0d0a12 1d161c 3a2a28 7c5534'); a.put((X==291)&(Y>207)&(Y<216),2,'0d0a12 1d161c 3a2a28 7c5534')
D=np.hypot(X-LX,(Y-LY)*1.05); halo=(D<22)&(np.tile(BAY,(H//4+1,W//4+1))[:H,:W]<np.clip(1-D/22,0,1)**1.7*.7); a.c[halo]=a.c[halo]*.62+np.array([255,150,54])*.38
b=(abs(X-LX)<=5)&(abs(Y-LY)<=7); a.put(b,0,'1a1014'); a.put((abs(X-LX)<=3.6)&(abs(Y-LY)<=5.6),1+(D<4.6)+(D<2.6)*1.,'c25a22 f08a2e ffc75a fff3c0'); a.put((X==LX)&b,0,'3a1f18')
a.put((abs(X-LX)<=(Y-(LY-13))*1.05)&(Y>LY-13)&(Y<LY-7),1+(X<LX)*1.,'1a1014 32221f 6b4527'); a.put((abs(X-LX)<=6)&(abs(Y-LY-8)<1.2),1,'1a1014 4a2e22')
# ── 리브: 세는 걸 멈추고 뒤를 돌아본 순간. 역광
SK='2a1424 54293a 87484a b26a59 d5916f eeb98a ffdfae fff5d8'; HR='21111d 40202a 6a3b30 976034 c38c43 e4b966 f8de9a fff4c8'; GR='080d12 10191b 1a2a26 294134 446449 7d9562'; GO='2d1610 5f3314 9d5f1c d9993a ffdb82 fff7d2'
def vol(m,R_,ramp,b,k=(-.45,-.35),rim=2.4,tex=0,dr=(.92,-.38),amb=1.9,dith=0):
    nx,ny,nz,d=a.normal(m,R_); l=nx*k[0]+ny*k[1]+nz*.35; e=nx*dr[0]+ny*dr[1]; i=b+l*amb+tex; i=np.where((e>.42)&(d<rim+2.0),i+(e-.3)*4.6,i); a.put(m,i,ramp,dith); return nx,ny,nz,d
def edge(m,col,w_=1): a.put(nd.binary_dilation(m,iterations=w_)&~m,0,col)
back=a.shape([(80,236),(60,255),(30,271),(13,290),(6,330),(2,420),(178,420),(179,360),(175,312),(165,285),(143,268),(124,256),(114,240)])
edge(back,'160b14'); 
G=lambda x,y,sx_,sy_,r=0:np.exp(-((((X-x)*np.cos(r)+(Y-y)*np.sin(r))/sx_)**2+((-(X-x)*np.sin(r)+(Y-y)*np.cos(r))/sy_)**2))
hgt=G(133,306,15,25,.25)*9+G(68,306,15,25,-.25)*8-G(102,320,8,58)*4.2+G(152,284,16,12,.4)*5+G(119,345,16,30)*3+G(84,345,14,30)*3-G(148,335,8,34,.03)*2.6
gy,gx=np.gradient(hgt); form=(gx*.75+gy*.8)*3.1
vol(back,34,SK,2.45,rim=2.2,amb=1.8,tex=form+(X-100)*.0055-np.clip((Y-330)/70,0,1)*.7,dith=.35)
# 어깨뼈·척추·승모근 그림자
m,T,_=a.stroke(spl([(113,250),(128,263),(150,274)]),1.2,.5,.5); a.put(m&back,2,SK)
m,T,_=a.stroke(spl([(103,300),(104,325),(102,352)]),.8,.6,.6); a.put(m&back,1.6,SK)
# 팔과 등의 경계
m,T,_=a.stroke(spl([(151,318),(148,350),(150,410)]),1.3,.6,1); a.put(m,0.4,SK)
# 드레스
dr_=a.shape([(24,352),(58,361),(96,378),(128,362),(150,348),(152,380),(154,425),(14,425)],16); vol(dr_,30,GR,1.9,tex=(a.fbm(X/3.,Y/9.,12)-.5)*2.2,amb=1.4)
for q in range(-3,5): m,_,_=a.stroke(spl([(96+q*13,370),(98+q*15,390),(100+q*18,415)]),1,.5,1); a.put(m&dr_,.6,GR); a.put(np.roll(m,2,1)&dr_,3.2,GR)
def goldline(pts,wd,th=None,sd=1):
    c=spl(pts,10); m,T,q=a.stroke(c,wd); edge(m,'1a0d10'); a.put(m,2.3-q*1.3+(X>120)*.7+(a.noise(X/2,Y/2,sd)>.68)*1.2,GO)
    if th:
        for k_ in range(4,len(c)-4,th): p_=c[k_]; t_=c[k_+1]-c[k_-1]; t_/=np.hypot(*t_)+1e-6; s_=1 if (k_//th)%2 else -1; nrm=np.array([-t_[1],t_[0]])*s_+t_*.5; m,T,_=a.stroke([p_,p_+nrm*5.2],1.25,1,.05); edge(m,'1a0d10'); a.put(m,2+2*T,GO)
goldline([(22,352),(58,361),(96,378),(128,362),(151,347)],1.7,7,21)
for pts in ([(47,358),(62,320),(80,268),(88,250)],[(140,356),(134,318),(118,272),(111,250)]): m,T,q=a.stroke(spl(pts),4.2); edge(m,'0a0d10'); a.put(m,2.2-q*.9*-1+(a.noise(X/2,Y/5,33)-.5)*1.4,GR)
# 목
neck=a.shape([(80,204),(79,228),(74,248),(97,258),(122,251),(116,236),(116,216),(108,200)]); edge(neck,'1d0e17'); vol(neck,18,SK,2.5,rim=2)
m,_,_=a.stroke(spl([(110,214),(104,232),(99,249)]),1.2,.5,.7); a.put(m&neck,3.6,SK); a.put(neck&(Y<224-(X-90)*.12),1.2,SK)
# 얼굴: 뺨에서 턱으로 사라지는 옆선
face=a.shape([(92,176),(112,164),(124,166),(127.5,174),(127,180),(129.5,186),(128.5,193),(125,202),(118,211),(110,216),(101,213),(94,204)]); edge(face,'2a121c'); vol(face,22,SK,3.0,k=(-.2,-.5),rim=2.8,amb=1.3)
m=face&(Y>204+(118-X)*.42); a.put(m&(X<121),2.0,SK); m,_,_=a.stroke(spl([(124,180),(130,178.5),(135,174.5)]),1.1,1,.4); a.put(m,0,'1a0b12'); m,_,_=a.stroke(spl([(121,181.5),(126,181),(132,180)]),.8); a.put(m,0,'2c121a')
m,_,_=a.stroke(spl([(119,172),(125,169.5),(129,171)]),1.0,.8,.6); a.put(m&face,1.6,HR)
a.put(face&(np.hypot(X-118,(Y-193)*1.3)<4.2),4.1,SK,1.3)
# 귀와 고리
ear=a.shape([(97,184),(102,179),(107,182),(108,190),(104,199),(99,200),(96,193)]); edge(ear,'34161e'); vol(ear,6,SK,3.2,rim=1.4); m,_,_=a.stroke(spl([(101,184),(104,188),(101,195)]),.9); a.put(m,1.1,SK)
th=np.arctan2(Y-209,X-101); rr=np.hypot((X-101)*1.1,Y-209); m=abs(rr-8.4)<1.75; edge(m,'1f0f12'); a.put(m,2.4+np.cos(th+.6)*1.7+(rr<8.4)*-.6,GO)
# 머리채: 정수리에서 목덜미로 도는 가닥
hm=a.shape([(131,151),(121,137),(104,128),(84,127),(63,134),(48,149),(41,170),(42,193),(46,212),(56,228),(74,229),(88,217),(95,204),(97,194),(105,187),(114,184),(121,177),(127,167),(134,160)]); edge(hm,'150a13'); a.put(hm,1.2,HR); gx_,gy_=64,222
rs=np.random.default_rng(8); arc=spl([(131,160),(127,146),(112,133),(90,127),(66,133),(48,150)],20); sts=[]
for k_ in range(150):
    q=rs.random(); p0=arc[int(q*(len(arc)-1))]+rs.normal(0,1.5,2); bend=rs.uniform(-7,7); mid=np.array([96-54*q+bend*.7+6,176-20*q+18*(1-q)+bend]); mid=mid*.9+np.array([70,176])*.1
    if q<.35: mid=np.array([101-30*q+bend*.4,160+bend*.5+40*q])
    sts.append((rs.random(),q,p0,mid,np.array([gx_+rs.normal(0,8),gy_+rs.normal(0,3)])))
for z,q,p0,mid,p2 in sorted(sts,key=lambda s:s[0]):
    c=spl([p0,(p0+mid)/2+np.array([-2,-5*(q<.7)]),mid,(mid+p2)/2+np.array([-6,2]),p2],9); m,T,s_=a.stroke(c,rs.uniform(1.0,2.3),.9,1); m&=hm
    hi=np.exp(-((T-.30-.06*z)/.10)**2)*1.9+np.exp(-((T-.68)/.09)**2)*.9; a.put(m,1.1+2.0*z+hi-(T>.9)*1.2-s_*.55+(q<.25)*.7,HR)

low=spl([(133,159),(126,168),(118,178),(107,186),(97,196),(92,208),(82,221),(68,226)],16)
for q in range(34):
    z=rs.random(); n0=rs.integers(0,26); n1=rs.integers(78,len(low)); up=rs.uniform(-1,13)*np.linspace(.35,1,n1-n0)[:,None]*np.array([[-.72,-.70]]); m,T,s_=a.stroke((low[n0:n1]+up)[::4],rs.uniform(1.0,2.0),.9,.8); m&=hm; a.put(m,2.0+1.9*z+np.exp(-((T-.3)/.13)**2)*1.7-s_*.6-(T>.85)*1.1,HR)
nx,ny,_,dd=a.normal(hm,14); e=nx*.8-ny*.62; a.put(hm&(dd<3.4)&(e>.45),5+(dd<1.8)*1.+(a.noise(X/2,Y/2,44)>.6),HR); 
# 앞으로 흘러내린 가닥: 노을을 먹는다
for pts,wd,b_ in (([(124,152),(137,163),(143,184),(137,207),(141,226),(150,240)],3.3,3.2),([(127,155),(141,172),(147,196),(142,218),(147,236)],1.7,5),([(118,160),(130,168),(137,186),(131,206),(133,219)],1.9,2.4),([(96,196),(92,214),(97,230),(92,243)],1.5,3.6),([(46,196),(37,210),(39,226),(33,238)],1.5,2.6),([(44,170),(37,184),(40,200)],1.2,2.8),([(108,130),(124,131),(137,140),(141,150)],1.0,5.2)):
    m,T,s_=a.stroke(spl(pts,12),wd,.85,.15); edge(m,'1a0c13') if wd>1.6 else None; a.put(m,b_-s_*1.9*1+np.exp(-((T-.35)/.14)**2)*1.4,HR)
# 땋은 머리
bc=spl([(62,222),(50,246),(47,278),(54,316),(58,356),(52,420)],26); L=np.r_[0,np.cumsum(np.hypot(*np.diff(bc,axis=0).T))]; at_=lambda s_:np.array([np.interp(s_,L,bc[:,0]),np.interp(s_,L,bc[:,1])]); sh=np.zeros((H,W),bool)
for k_ in range(15):
    s0=2+k_*13.6; w_=17.5-abs(k_-4)*.35; sd=1 if k_%2 else -1; A=at_(s0); B=at_(min(s0+27,L[-1])); tn=B-A; tn/=np.hypot(*tn); nn=np.array([-tn[1],tn[0]])*sd
    P=[A-nn*w_*.42-tn*2,A+nn*w_*.55-tn*1.5,A+nn*w_*1.02+tn*9,A+nn*w_*.72+tn*21,B-nn*w_*.10+tn*3,B-nn*w_*.42-tn*3,A-nn*w_*.10+tn*9]
    m=a.shape(P,10); s_=nd.shift(m,(4,5),order=0)&~m; a.c[s_&(X>30)]*=.80; edge(m,'160a12'); nx,ny,nz,dd=a.normal(m,9); u=((X-A[0])*tn[0]+(Y-A[1])*tn[1]); w__=((X-A[0])*nn[0]+(Y-A[1])*nn[1]); fl=np.sin((w__*1.05-u*.42)*1.55+k_*1.7+.9*np.sin(u*.3))
    i=2.45+(-nx*.5-ny*.7)*1.6+fl*.62+np.exp(-((u-9-w__*.2)/3.6)**2)*1.5; i=np.where((nx>.35)&(dd<3),i+1.9,i); a.put(m,i,HR)
# 가시 금장식
def thorny(cx,cy,n,r1,r2,ph):
    for k_ in range(n): an=ph+k_/n*2*np.pi; rr_=r1 if k_%2==0 else r2; m,T,q=a.stroke([(cx-np.cos(an)*3,cy-np.sin(an)*3),(cx+np.cos(an)*rr_,cy+np.sin(an)*rr_)],2.0,1,.08); edge(m,'1a0d10'); a.put(m,2.2-q*1.2+(np.cos(an)>.2)*1.+T*.8,GO)
    m=np.hypot(X-cx,Y-cy)<3; a.put(m,3+(X-Y>cx-cy)*1.+(np.hypot(X-cx-1,Y-cy+1)<1.2),GO)
thorny(66,205,8,18,11,.35)
for j,(o,s_) in enumerate(((0,0),(4.5,2),(8.5,4))): goldline([(76,238+o),(88,245+o+(j%2)*3),(101,247+o-(j%2)*3),(113,242+o+(j%2)*2),(119,236+o)],1.35,6+j,50+j)
# 말뚝
PO='0b080e 17101a 281a1f 402820 63402a 9a6b38'; RO='1b1014 382018 603a1f 8f5f2e c4934a f0ca7c'
b=(abs(X-287)<=23)&(Y>347); a.put(b,1.6-((X-287)/23)*1.0*-1*.9+(a.noise(X/2.2,Y/19,101)-.5)*3.0-(abs(X-287)>19),PO); top=((X-287)/25)**2+((Y-346)/7.)**2<1; edge(top,'08060b'); rg=np.hypot((X-287)/25,(Y-346)/7.); a.put(top,2.6+np.sin(rg*17+a.noise(X/5,Y/2,103)*2)*.9+(Y<343)*1.2,PO); a.put(top&(rg>.86)&(Y<346),5,PO)
for j in range(4):
    yy=364+j*9+((X-287)/24)**2*-3.5; m=(abs(X-287)<=25.5)&(abs(Y-yy)<=4.4); q=(Y-yy)/4.4; a.put(m,2.3-q*1.1+np.sin((X+q*4.5)*.95)*1.1+(X<270)*.9,RO); a.put(m&(abs(q)>.84),0,RO)
a.put((abs(X-287)<=23)&(Y>397),.8,PO)
m,T,q=a.stroke(spl([(270,372),(262,350),(284,318),(312,276),(317,262)]),1.7); edge(m,'0a070d'); a.put(m,2.3-q*1.1+np.sin((X-Y)*1.1)*.9,RO)
# 아래는 대화 상자로 이어지는 어둠
fd=np.clip((Y-372)/40,0,1); mm=np.tile(BAY,(H//4+1,W//4+1))[:H,:W]<fd*.8; a.c[mm]=a.c[mm]*.35
a.clean(Y<hy); a.save('skiff.png'); print(len(np.unique(a.c.astype(int).reshape(-1,3),axis=0)))

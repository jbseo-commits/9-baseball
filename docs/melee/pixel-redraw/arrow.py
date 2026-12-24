from kit import *
from PIL import ImageFont
W,H=320,493; a=Art(W,H,9); X,Y=a.X,a.Y; R=a.r; TB=np.tile(BAY,(H//4+1,W//4+1))[:H,:W]
# 안뜰 포석: 어긋난 돌 자리에서 가까운 두 돌의 거리차로 줄눈을 잡는다
P=[];rowh=43
for j in range(-1,14):
    x=-60+R.uniform(-10,10)
    while x<W+70: w_=R.uniform(48,82); P.append((x+w_/2,j*rowh+R.uniform(-4,4)-6,w_/2,R.uniform(19.5,21.5),R.random())); x+=w_
wx=X+(a.fbm(X/17,Y/17,2)-.5)*9; wy=Y+(a.fbm(X/17,Y/17,3)-.5)*9
S=np.array([np.minimum(p[2]-np.abs(wx-p[0]),p[3]-np.abs(wy-p[1])) - .0 for p in P]); cor=np.array([np.minimum(0,-(np.maximum(0,9-(p[2]-np.abs(wx-p[0])))**2+np.maximum(0,9-(p[3]-np.abs(wy-p[1])))**2)**.5+9)*1. for p in P]); Q=S.copy()
inn=np.array([9-np.hypot(np.maximum(0,9-(p[2]-np.abs(wx-p[0]))),np.maximum(0,9-(p[3]-np.abs(wy-p[1])))) for p in P]); id_=inn.argmax(0); d=inn.max(0)
val=np.array([p[4] for p in P])[id_]; hgt=np.clip((d-1.4)/6.5,0,1); hgt=5.2*np.sin(hgt*np.pi/2)+(a.fbm(X/9,Y/7,21,4)-.5)*5.2+(a.fbm(X/33,Y/26,22,2)-.5)*9; hgt=nd.gaussian_filter(hgt,.55); gy,gx=np.gradient(hgt)
ST='080b14 0e1521 162231 213344 2f4758 44606c 647d80 92a196 c3c3a2'
lx=(X-96)/190; ly=(Y-175)/200; fall=np.exp(-(lx*lx+ly*ly)); l=(gx*.75+gy*.72)
i=1.35+2.5*fall+l*1.35+(val-.5)*1.1+(a.noise(X/2.1,Y/1.7,24)-.5)*.75; a.put(np.ones((H,W),bool),i,ST)
g=d<1.7; a.put(g,.2+(d>.9)*.8*fall+(a.noise(X/2,Y/2,30)>.7)*.8,ST)
moss=(d<4.4)&(a.fbm(X/13,Y/13,41)>.56); a.put(moss,1.0+fall*2.3+(a.noise(X/1.6,Y/1.6,42)-.4)*2.2,'0a1216 12221f 1d3529 2f4e34 4c6d40 7d9152')
crack=np.zeros((H,W),bool)
for q in range(11):
    p=np.array([R.uniform(10,W-10),R.uniform(20,H-40)]); an=R.uniform(0,6.3); pt=[p]
    for z in range(R.integers(4,8)): an+=R.normal(0,.55); p=p+np.array([np.cos(an),np.sin(an)])*R.uniform(5,9); pt.append(p)
    m,_,_=a.stroke(pt,.75,.7,.5); crack|=m
a.put(crack&~g,.4,ST); a.put(np.roll(crack,(1,1),(0,1))&~crack&~g,3.2+2*fall,ST)
# 고인 물: 불씨 빛과 밤하늘을 받는다
pud=(a.fbm(X/46+3,Y/27,55,3)+(d<3)*.07)>.635; pud&=(Y>70)
wv=a.fbm(X/22,Y/2.6,57,3); a.put(pud,1.0+wv*2.8+fall*1.3,'070a14 0d1626 17283d 27435a 40667a 7399a0'); hot=pud&(np.exp(-((X-66)/44)**2)*np.exp(-((Y-300)/130)**2)+wv*.62>.93); a.put(hot,(wv-.42)*11,'5a2b2c 96452c d9772f ffb648 ffe59a'); ed=pud&~nd.binary_erosion(pud); a.put(ed,4+fall,ST)
warm=np.exp(-(((X+10)/150)**2+((Y-300)/150)**2)); mk=(TB<warm*.55)&~pud; a.c[mk]=a.c[mk]*np.array([1.18,.93,.78])+np.array([20,6,0])
def edge(m,c): a.put(nd.binary_dilation(m)&~m,0,c)
STL='0c111c 1b2636 30445a 4d6a80 7595a5 a6bfc2 d9e6d8 ffffee'; WD='170d10 2e1a18 55301f 84502a b67c3c e0b264 f8dc9c'; CO='1a0f12 45251a 7c4a26 b57e3e e6bb6e fbe6a8'; RE='1d0a14 40101e 72182a a92a34 d9493f f58a5c'
fnt=ImageFont.truetype('/usr/share/fonts/opentype/ipafont-gothic/ipag.ttf',240)
def arrow(tip,ang,k,big=False,cut=None,dim=0.):
    c,s=np.cos(ang),np.sin(ang); u=(-(X-tip[0])*c-(Y-tip[1])*s)/k; v=(-(X-tip[0])*s+(Y-tip[1])*c)/k  # u: 끝에서 뒤로, v: 아래쪽 +
    ue=u+(a.noise(X/3.,Y/3.,61)-.5)*1.6*(1 if big else 0); av=abs(v)
    w_=np.interp(ue,[0,16,48,92,131],[0,11,25.5,41,53]); notch=np.interp(av,[0,11,13,25,53],[158,158,126,117,133]); blade=(u>=0)&(av<=w_)&(u<=notch)
    for nu,nv in ((60,-30),(98,43),(37,20)): blade&=~(np.hypot(u-nu,v-nv-np.sign(nv)*1.5)<3.3) if big else True
    sock=(u>126)&(u<176)&(av<=np.interp(u,[126,176],[12,8.6])); L=cut or 430; shaft=(u>=172)&(u<L+(a.noise(X/1.4,Y/1.4,62)-.5)*(16 if cut else 0))&(av<=6.2)
    fu=np.clip((u-318)/84,0,1); fw=np.interp(u,[316,330,392,404],[6,25,31,24])+np.sin((u+av*1.15)*.95)*1.1; fl=(u>316+av*.62)&(u<394+av*.42)&(av<=fw)&(av>3)&~cut_fl(u,v) if not cut else np.zeros((H,W),bool)
    allm=blade|sock|shaft|fl; sh=nd.shift(allm,(int(9*k)+1,int(6*k)+1),order=0)&~allm; a.c[sh]*=.36; edge(allm,'05070d')
    a.put(shaft,3.3-v*.26+(a.noise(u/13,v/1.3+9,63)-.5)*2.2-dim,WD); a.put(shaft&(abs(v+3.2)<.8/k),5.3-dim,WD)
    if not cut:
        bar=np.sin((u+av*1.15)*1.25); a.put(fl,2.5-np.sign(v)*.75+bar*.95+(av>fw-5)*.5+(a.noise(u/6,av/3,64)-.5)*1.3-dim,RE); a.put(fl&(abs(av-6.6)<1.2),4.6-dim,WD); a.put((abs(u-311)<6)&(av<7.4),2.6-v*.25+np.sin(u*2.1)*1.2-dim,CO); a.put((abs(u-407)<4)&(av<7.2),2.6-v*.25+np.sin(u*2.1)*1.2-dim,CO)
    a.put(sock,3.1-v*.24+(abs(u-131)<2)*1.6-dim,STL); wr=(u>174)&(u<212)&(av<=8.6+.9*np.sin(u*1.42+v*.18)); edge(wr&allm|wr,'0a070c'); a.put(wr,2.5-v*.17+np.sin(u*1.42+v*.18)*1.5-dim,CO)
    # 날: 위아래로 꺾인 두 면, 갈린 날, 글자를 새긴 가운데 홈
    gr=a.noise(u/16,v/1.15+40,65)-.5; up=v<0; i=np.where(up,4.15,2.35)+gr*1.25+np.exp(-((u-52-v*.5)/9)**2)*1.5*up+np.exp(-((u-104-v*.4)/6)**2)*1.0+(a.fbm(X/8,Y/8,66)-.5)*1.4; a.put(blade,i-dim,STL)
    ew=np.minimum(w_-av,99); ed=blade&(ew<6.2)&(u<130); a.put(ed,np.where(up,5.6,3.5)+(np.sin(u*1.1+v*.7)>.55)*.9-dim,STL); a.put(blade&(ew<1.6/k)&(u<131),np.where(up,7,5)-dim,STL); a.put(blade&(abs(ew-6.8)<.75/k)&(u<128),1.8-dim,STL)
    a.put(blade&(notch-u<2.4)&(av>12),np.where(up,2.2,1)-dim,STL)
    if big:
        ful=blade&(av<18.5)&(u>25+av*.55)&(u<125); a.put(ful,3.55+gr*.7+v*.045+(a.fbm(X/7,Y/7,67)-.5)*.7,STL); a.put(ful&(v<-16.8),.7,STL); a.put(ful&(v>16.8),5.4,STL); a.put(ful&(u<27.5+av*.55),1.2,STL)
        G=np.zeros((H,W),bool)
        for ch,cu in zip('二十步',(109,80,50)):
            im=Image.new('L',(320,320)); ImageDraw.Draw(im).text((160,160),ch,font=fnt,fill=255,anchor='mm',stroke_width=3); t=np.array(im)>120; px=np.clip(((cu-u)/29.5*240+160).round().astype(int),0,319); py=np.clip((v/31*240+160).round().astype(int),0,319); G|=t[py,px]&ful&(abs(cu-u)<17)
        a.put(np.roll(G,(1,1),(0,1))&~G&ful,6.6,STL); a.put(G,0,'070910'); a.put(G&np.roll(~G,(1,0),(0,1)),0,'4a2a1c')
        rust=blade&(a.fbm(X/9,Y/9,68)>.675)&(av>21); a.put(rust,1+(a.noise(X/2,Y/2,69)>.5)*1.5+up,'2a1a1c 4b2a22 7a4630 a86a42')
        wm=(blade&(u<126))&(TB<np.clip((u-40)/260,0,.3))&~G&~up; a.c[wm]=a.c[wm]*np.array([1.2,.93,.72])
def cut_fl(u,v): return ((v>0)&(u>352)&(u<361-0*v)&(v>9))|((v<0)&(u>374)&(u<380)&(v<-13))
arrow((20,190),2.75,.40,cut=250,dim=.9); arrow((262,300),-2.2,.40,cut=300,dim=.9); arrow((203,468),.35,.42,dim=.9)
arrow((292,104),np.arctan2(-262,340),.98,big=True)
# 부서져 흩어진 깃 조각과 불티
for q in range(26):
    x,y=R.uniform(4,120),R.uniform(255,350); an=R.uniform(0,3.1); ln=R.uniform(2,6); m,T,_=a.stroke([(x,y),(x+np.cos(an)*ln,y+np.sin(an)*ln)],.8); a.c[np.roll(m,(2,1),(0,1))]*=.5; a.put(m,2+3*R.random(),RE)
for q in range(34):
    x,y=R.integers(0,W),R.integers(60,H-60); b=R.random(); m=(X==x)&(Y==y)|((b>.6)&(X==x+1)&(Y==y)); a.put(m,b*3,'8a3a22 e0762f ffc163')
# 위(제목)와 아래(단추)로 잠기는 밤
f=np.clip((92-Y)/70,0,.86)+np.clip((Y-360)/150,0,.78); a.c[TB<f]*=.42
a.clean(); a.save('arrow.png'); print(len(np.unique(a.c.astype(int).reshape(-1,3),axis=0)))

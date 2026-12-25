"""두 결말의 사람들. 몸은 전투 영상에서 온 온몸 그림을 한 칸도 줄이지 않고 쓴다. 눈과 비율은 원화 그대로다.

검은 검사: 무릎 꿇은 장(261)에 빈손을 뻗은 장(277)의 팔을 잇고 칼을 지운다.
리브: 손을 내미는 연속 동작(393, 394, 395)에서 뒤로 든 무기를 지운다.
나루: 연의 웅크린 원화에 두건과 긴 망토를 씌운다. 연은 yeon-exit.webp 그대로다."""
from yeon_fire import *
OUT={}
def flow(who,i):  # 300칸 판, 발 기준점은 (143,222)
    d=json.loads((R.parent/f'reel/{who}-flow.json').read_text())['art'][i]; c=Image.new('RGBA',(300,300))
    if len(d)==2: s=Image.open(R.parent/('reel/'+who+('','-guard','-wide')[d[0]]+'.webp')).convert('RGBA'); x,y=d[1]%8*180,d[1]//8*180; c.paste(s.crop((x,y,x+180,y+180)),(60,60))
    else: c.paste(Image.open(R.parent/f'reel/{who}-flow.webp').convert('RGBA').crop((d[0],d[1],d[0]+d[4],d[1]+d[5])),(60+d[2],60+d[3]))
    a=np.array(c); a[...,3]=np.where(a[...,3]>127,255,0); a[a[...,3]==0]=0; return a
YY,XX=np.mgrid[:300,:300]
def zone(*p):
    im=Image.new('L',(300,300)); ImageDraw.Draw(im).polygon(p,fill=255); return np.array(im)>0
INK=(14,11,20,255)
def edge(a):  # 지운 자리의 가장자리를 원화와 같은 어두운 선으로 닫는다
    m=a[...,3]>0; e=nd.binary_dilation(m)&~m; a=a.copy(); a[e]=INK; return a
def kneel():
    a=flow('hero',261); u=(XX-139)*33+(YY-203)*20; L=np.hypot(33,20); d=np.abs((XX-139)*20-(YY-203)*33)/L
    blade=(d<3.3)&(u>0)&(u<L*L+80)&(a[...,3]>0); out=a.copy(); solid=(a[...,3]>0)&~blade
    for x in range(136,178):  # 칼 자리: 위아래가 몸이면 그 천으로 메우고, 다리 사이면 비운다
        ys=np.nonzero(blade[:,x])[0]
        if not len(ys): continue
        t,b=ys[0]-1,ys[-1]+1; body=solid[t,x] and solid[min(b,221),x] and not (157<=x<=164)
        for n,y in enumerate(ys):
            if body: out[y,x]=a[t if n<len(ys)/2 else min(b,221),x]
            else: out[y,x]=0
    out[YY>222]=0
    lab,n=nd.label(out[...,3]>0,np.ones((3,3))); z=nd.sum(out[...,3]>0,lab,range(1,n+1)); out[lab!=1+int(np.argmax(z))]=0
    m=zone((151,178),(160,178),(161,189),(150,190))&(out[...,0]>120); out[m]=(36,28,40,255)  # 무릎에 얹었던 팔꿈치는 그늘로
    return out
def hero(deg,grip=False):
    b=kneel(); s=flow('hero',277); m=zone((160,137),(172,137),(197,137),(197,148),(160,148))&(s[...,3]>0); a=np.zeros_like(s); a[m]=s[m]
    im=Image.fromarray(np.roll(a,(36,-7),(0,1)),'RGBA')
    if deg: big=im.resize((900,900),0).rotate(deg,0,center=(155*3+1,177*3+1)); im=big.resize((300,300),0)
    a=np.array(im); m=a[...,3]>127; b[m]=a[m]; b[(b[...,3]<128)]=0; b[...,3]=np.where(b[...,3]>0,255,0); return b
def liv(i):
    a=flow('liv',i); cutz={393:zone((60,170),(110,150),(118,160),(114,170),(104,182),(60,225)),394:zone((60,160),(108,164),(116,166),(114,172),(108,178),(104,186),(98,204),(60,204)),395:zone((82,170),(98,176),(104,178),(108,182),(110,190),(113,198),(80,202))}[i]; a[cutz]=0
    if i==395: a[zone((115,163),(124,161),(125,166),(117,171))&(a[...,:3].max(-1)<150)]=0
    lab,n=nd.label(a[...,3]>0,np.ones((3,3))); z=nd.sum(a[...,3]>0,lab,range(1,n+1)); a[lab!=1+int(np.argmax(z))]=0; return edge(a)
def shrink(o,s,pal=None,cool=(1,1,1)):
    h,w=o.shape[:2]; al=o[...,3:]/255; z=np.concatenate([o[...,:3]*al,al*255],-1).clip(0,255).astype('uint8'); W_,H_=round(w*s),round(h*s); t=np.array(Image.fromarray(z,'RGBA').resize((W_,H_),Image.LANCZOS)).astype(float); A=t[...,3]; rgb=t[...,:3]/np.maximum(A,1)[...,None]*255; rgb=(((rgb-80)*1.12+82)*np.array(cool)).clip(0,255)
    m=A>127; q=np.array(Image.fromarray(rgb.astype('uint8')).quantize(palette=pal,dither=0).convert('RGB')) if pal else rgb.astype('uint8'); e=m&~nd.binary_erosion(m,border_value=1); q[e]=(20,15,27); q[~m]=0; return np.dstack([q,m*255]).astype('uint8')
def ramp(L,cols):
    k=np.array([[int(c[i:i+2],16) for i in (0,2,4)] for c in cols.split()],float); t=np.clip(L,0,.9999)*(len(k)-1); i=t.astype(int); f=(t-i)[...,None]; return k[i]*(1-f)+k[np.minimum(i+1,len(k)-1)]*f
CLOAK='1d1a22 332d32 4c443f 6b5f52 8b7c67 a9987c c2b293'
def hood(a,head=True):  # 같은 옷 주름에 물 빠진 천 색. 얼굴은 두건 그늘에 가린다
    face0=a.copy(); a=a.copy(); r,g,b=a[...,0],a[...,1],a[...,2]; L=a[...,:3]@[.3,.59,.11]; on=a[...,3]>127; cloth=on&(L>40)&(((r>b*1.55)&(r-g<66)&(g>b*1.2))|((L>112)&(r-g<28))|((g>=r-4)&(L<130))); cream=on&(L>150)&(r-g<28)
    a[cloth,:3]=ramp((L-40)/150*np.where(cream,.62,1),CLOAK)[cloth]
    if head:
        # 가방은 연의 것이다. 이 사람에게는 망토가 무릎까지 내려온다
        Yb,Xb=np.mgrid[:N,:N]; Xb=Xb+OX; Yb=Yb+OY; cap=poly([(776,470),(800,500),(812,494),(872,480),(900,500),(916,540),(934,574),(922,616),(906,612),(886,626),(860,618),(838,640),(824,606),(806,560),(790,520)]); u=(Xb-780)/150; v=(Yb-480)/150
        t0=.46+.17*np.sin(u*15+v*2)+.09*np.sin(u*27-v*3)-.18*v; a[cap,:3]=ramp(t0,CLOAK)[cap]; a[cap,3]=255; e0=cap&~nd.binary_erosion(cap,iterations=3); a[e0,:3]=(20,16,24); st=poly([(716,420),(738,420),(776,470),(766,482)])&(a[...,0]>60); a[st,:3]=ramp(np.full((N,N),.22),CLOAK)[st]
        Y,X=np.mgrid[:N,:N]; X=X+OX; Y=Y+OY
        h=poly([(640,300),(648,272),(668,250),(700,238),(738,244),(768,266),(786,300),(800,336),(806,366),(770,392),(730,404),(690,398),(668,380),(656,352),(646,330)]); inn=poly([(646,306),(660,282),(684,272),(702,286),(708,314),(706,342),(694,364),(676,372),(664,356),(652,332)])
        t=.62-(X-690)/260-(Y-280)/330+.10*np.sin((X-640)*.09+(Y-240)*.05)+.07*np.sin((Y+X*.4)*.13); a[h,:3]=ramp(t,CLOAK)[h]; a[h,3]=255
        inn=poly([(650,304),(664,286),(684,280),(700,292),(706,314),(704,342),(692,364),(678,372),(664,358),(654,334)]); lip=nd.binary_dilation(inn,iterations=5)&~inn&h
        a[inn]=face0[inn]; sh=np.clip((336-Y)/26,0,1)[...,None]*.80+.10; a[inn,:3]=(a[...,:3]*(1-sh)+np.array([26,20,32])*sh)[inn]; a[lip,:3]=ramp(t+.24,CLOAK)[lip]
        seam=nd.binary_dilation(h,iterations=3)&~h; a[seam&(a[...,3]<128)|(seam&(Y<330))]=(20,16,24,255)
    return a
bodyG,armG=hood(body),hood(arms['open'],False)
def guest(deg,dx):
    a=np.array(Image.fromarray(armG.clip(0,255).astype('uint8'),'RGBA').rotate(deg,Image.BICUBIC,center=PIV,translate=(dx,0))).astype(float); return paste(bodyG.copy(),a)

SG=.155
def pack(cells,keep):
    old=Image.open(R/'first-touch.png').convert('RGBA'); j=json.loads((R/'first-touch.json').read_text()); cells=[(k,np.array(old.crop((j[k][0],j[k][1],j[k][0]+j[k][2],j[k][1]+j[k][3])))) for k in keep]+cells
    at_,x,y,row={},0,0,0; W_=512; sh=Image.new('RGBA',(W_,1800))
    for n,a in cells:
        h,w=a.shape[:2]
        if x+w>W_: x,y,row=0,y+row+1,0
        sh.paste(Image.fromarray(a.astype('uint8'),'RGBA'),(x,y)); at_[n]=[x,y,w,h]; x+=w+1; row=max(row,h)
    sh=sh.crop((0,0,W_,y+row)); sh.save(R/'first-touch.png',optimize=True); (R/'first-touch.json').write_text(json.dumps(at_,indent=1)+'\n'); print(sh.size,(R/'first-touch.png').stat().st_size)
if __name__=='__main__' and len(sys.argv)==1:
    ex=Image.open(R/'yeon-exit.webp').convert('RGBA'); ej=json.loads((R/'yeon-exit.json').read_text())['frames']
    child=lambda n:np.array(ex.crop(tuple(ej[n]['frame'][:2])+(ej[n]['frame'][0]+128,ej[n]['frame'][1]+128)).transpose(0))[28:120]
    st=np.array(Image.open(R.parent/'travel/hero.png').convert('RGBA').crop((0,160,160,320))); yy,xx=np.mgrid[:160,:160]; v=np.array([35-62,136-96]); d=np.abs((xx-62)*v[1]-(yy-96)*v[0])/np.hypot(*v); st[(d<4.2)&(yy>97)&((xx-62)*v[0]+(yy-96)*v[1]>4)]=0
    C=[('hero%d'%i,hero(a)[130:223,96:200]) for i,a in enumerate((-32,-14,2,15))]+[('yeon%d'%i,child(n)) for i,n in enumerate(('rest','stop','empty-hand'))]+[('sheathed',st)]
    C+=[('liv%d'%i,liv(n)[108:192,66:216]) for i,n in enumerate((393,394,395))]+[('guest%d'%i,shrink(guest(a,x)[:470],SG,None,(.94,.92,1.02))) for i,(a,x) in enumerate(((34,8),(25,5),(15,2),(6,0),(0,0)))]
    pack(C,['keel','oar','pier'])
if __name__=='__main__' and len(sys.argv)>1:
    o=Image.new('RGBA',(1840,1240),(70,74,90,255))
    for n,a in enumerate((hero(-38),hero(0),hero(6),liv(393),liv(394),liv(395))): o.alpha_composite(Image.fromarray(a,'RGBA').crop((66,108,216,226)).resize((600,472),0),(n%3*610,n//3*480))
    o.convert('RGB').save(sys.argv[1])

"""리브의 결말, 밤 선착장. 리브는 결정타 원화의 상반신과 뻗은 팔(무기는 뺀다), 손님은 웅크린 원화에 두건을 씌운다."""
from yeon_fire import *
import yeon_fire as yf
LIV=np.array(Image.open(R.parent/'finisher-cinematic-v1/source/liv.png').convert('RGBA')).astype(float); LX,LY,LW,LH=250,512,670,290; SL,SG=.26,.195
def lpoly(p):
    im=Image.new('L',(LW,LH)); ImageDraw.Draw(im).polygon([(x-LX,y-LY) for x,y in p],fill=255); return np.array(im)>0
BODY=[(560,548),(574,536),(590,526),(612,520),(642,522),(660,536),(666,550),(678,548),(683,568),(691,590),(688,608),(676,604),(668,602),(664,610),(684,612),(692,640),(695,660),(690,674),(677,683),(675,700),(671,720),(681,738),(700,744),(716,748),(730,770),(728,801),(400,801),(390,762),(384,738),(410,724),(470,726),(520,730),(556,726),(590,732),(604,722),(596,706),(586,700),(566,690),(551,670),(530,677),(522,686),(500,692),(486,696),(430,697),(400,694),(389,672),(393,652),(410,642),(432,640),(454,648),(462,656),(476,648),(496,636),(508,634),(470,630),(438,618),(410,618),(392,604),(366,606),(338,610),(356,644),(330,644),(308,634),(306,600),(288,612),(286,590),(300,570),(322,556),(352,560),(348,544),(374,536),(396,552),(408,570),(432,566),(452,570),(462,560),(484,563),(502,578),(520,576),(536,564),(550,560)]
ARM_L=[(640,612),(662,607),(690,609),(715,610),(728,605),(750,603),(774,599),(796,601),(830,606),(852,603),(880,604),(902,608),(906,624),(902,642),(880,648),(866,640),(856,633),(830,633),(804,636),(794,646),(778,640),(745,642),(716,654),(694,652),(684,642),(650,630)]
_g=Image.fromarray(LIV.astype('uint8'),'RGBA'); _d=ImageDraw.Draw(_g)  # 노려보던 눈을 내리깐다
_d.polygon([(636,570),(652,572),(663,580),(660,590),(646,588)],fill=(214,146,116,255)); _d.line([(637,578),(646,585),(658,587)],fill=(40,20,26,255),width=3); _d.line([(642,568),(656,571)],fill=(120,72,56,255),width=2); LIV=np.array(_g).astype(float)
src=LIV[LY:LY+LH,LX:LX+LW]; sky=(src[...,2]-src[...,0]>12)&(src[...,2]>=src[...,1]-2)
def take(m):
    o=src.copy(); m=m&~sky; m=nd.binary_opening(m,iterations=1)|(m&nd.binary_erosion(m)); lab,n=nd.label(m); sz=nd.sum(m,lab,range(1,n+1)); m=np.isin(lab,1+np.where(sz>120)[0]); m=nd.binary_closing(m,iterations=1); e=nd.binary_dilation(m,iterations=2)&~m; o[e]=(18,14,26,255); m|=e; o[~m]=0; o[m,3]=255; return o
bodyL=take(lpoly(BODY)); armL=take(lpoly(ARM_L)); PL=(676-LX,626-LY)
def livpose(deg):
    a=np.array(Image.fromarray(armL.astype('uint8'),'RGBA').rotate(deg,Image.BICUBIC,center=PL)).astype(float); o=bodyL.copy(); return paste(o,a)
def shrink(o,s,pal,cool=(1,1,1)):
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
if __name__=='__main__':
    L_=[shrink(livpose(d),SL,None,(.92,.88,.98)) for d in (-40,-28,-17,-7,0)]; G_=[shrink(guest(d,x)[:470],SG,None,(.94,.92,1.02)) for d,x in ((32,6),(24,4),(15,2),(6,0),(0,0))]
    old=Image.open(R/'first-touch.png').convert('RGBA'); j=json.loads((R/'first-touch.json').read_text()); keep=[k for k in j if not k.startswith(('liv','guest')) and k not in ('listener','braid')]
    cells=[(k,np.array(old.crop((j[k][0],j[k][1],j[k][0]+j[k][2],j[k][1]+j[k][3])))) for k in keep]+[('liv%d'%i,a) for i,a in enumerate(L_)]+[('guest%d'%i,a) for i,a in enumerate(G_)]
    at,x,y,row=dict(),0,0,0; sh=Image.new('RGBA',(768,1400))
    for n,a in cells:
        h,w=a.shape[:2]
        if x+w>768: x,y,row=0,y+row+1,0
        sh.paste(Image.fromarray(a,'RGBA'),(x,y)); at[n]=[x,y,w,h]; x+=w+1; row=max(row,h)
    sh=sh.crop((0,0,768,y+row)); s=np.array(sh); m=s[...,3]>0; q=np.array(Image.fromarray(s[...,:3]).quantize(160,method=Image.Quantize.MAXCOVERAGE,kmeans=4,dither=0).convert('RGB')); q[~m]=0
    Image.fromarray(np.dstack([q,m*255]).astype('uint8'),'RGBA').save(R/'first-touch.png',optimize=True); (R/'first-touch.json').write_text(json.dumps(at,indent=1)+'\n'); print(sh.size,L_[0].shape,G_[0].shape)

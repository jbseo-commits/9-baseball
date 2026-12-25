"""수레를 미는 손주: 연의 원화에서 미는 자세와 걷는 다리를 가져와 다른 아이로 입힌다. 몸은 새로 그리지 않는다."""
from pathlib import Path
import numpy as np, scipy.ndimage as nd
from PIL import Image, ImageDraw
R=Path(__file__).resolve().parents[4]/'assets/melee/prologue/source'; N=313; c=1254/4
sheet=Image.open(R/'yeon-exit.png').convert('RGBA'); Y,X=np.mgrid[:N,:N].astype(float)
def cell(i,flip=False):
    a,b=i%4,i//4; k=sheet.crop((round(a*c),round(b*c),round((a+1)*c),round((b+1)*c))).resize((N,N),0); return np.array(k.transpose(0) if flip else k)
def hx(s): return np.array([[int(h[i:i+2],16) for i in (0,2,4)] for h in s.split()],float)
RAMP=dict(cloak=hx('171c2c 20293e 2c3a54 3b4d69 50667f 6d8495 8fa3aa'), scarf=hx('43161c 641f22 86302a a34436 bd6248 d38a68'),
 tunic=hx('221b20 352a2a 4b3b35 625044 7a6652 927e66'), hair=hx('0f0c12 1a141b 281e26 3a2c32 4e3c3e'), cap=hx('33241f 503728 725138 94704c b48f64 cfae82 e2caa2'),
 boot=hx('1c1418 30211f 463027 5d4333 755840 8d6f52'))
lum=lambda p:p[...,0]*.3+p[...,1]*.59+p[...,2]*.11
def col(name,t):  # 원화의 붓 결을 살리려고 색 단계 사이를 잇는다
    k=RAMP[name]; t=np.clip(t,0,.9999)*(len(k)-1); i=t.astype(int); f=(t-i)[...,None]; return k[i]*(1-f)+k[np.minimum(i+1,len(k)-1)]*f
def poly(*pts):
    im=Image.new('L',(N*4,N*4)); ImageDraw.Draw(im).polygon([(x*4,y*4) for x,y in pts],fill=255); return np.array(im.resize((N,N),Image.BOX))>127
def classes(p):
    q=p.astype(float); r,g,b=q[...,0],q[...,1],q[...,2]; a=p[...,3]>100; L=lum(q); mx=q[...,:3].max(-1); mn=q[...,:3].min(-1); s=(mx-mn)/np.maximum(mx,1); line=a&(L<44)
    sc=np.full((5,N,N),-1.); 
    sc[0]=(r>b*1.6)&(g>b*1.22)&(s>.40)&(r-g<66); sc[1]=(L>112)&(s<.36)&(r-g<28); sc[2]=(g>=r-3)&(L<130); sc[3]=(r>168)&(r-g>26)&(s>.18); sc[4]=1
    pr=[3,2.4,2.6,2.8,1]; w=[nd.uniform_filter((sc[i]>0)*(a&~line)*pr[i]*1.,5)+(sc[i]>0)*.5 for i in range(5)]; k=np.argmax(w,0); names='must cream teal skin brown'.split()
    out={n:a&~line&(k==i) for i,n in enumerate(names)}; low=out['must']&(Y>236); out['brown']|=low; out['must']&=~low; out['line']=line; return out
def dress(p,k,boots=True):
    o=p.astype(float); L=lum(o)
    for n,to,lo,hi in (('must','cloak',44,176),('cream','scarf',96,212),('teal','tunic',40,112),('brown','boot',44,140)): o[k[n],:3]=col(to,(L-lo)/(hi-lo))[k[n]]
    return o
def torso():
    s=cell(2); k=classes(s); hairy=poly((95,45),(185,45),(190,100),(150,108),(100,122)); o=dress(s,k); L=lum(s.astype(float)); hair=hairy&(k['brown']|((k['line']|k['must'])&(Y<112)))&~k['skin']
    o[hair,:3]=col('hair',(L-34)/120)[hair]
    # 긴 망토: 가방을 덮으며 무릎까지 내려온다. 주름은 어깨에서 끝단으로 모인다
    body=poly((148,128),(178,136),(208,152),(219,178),(227,205),(231,222),(222,220),(215,230),(204,224),(195,234),(185,221),(176,226),(168,208),(160,190),(152,165))
    v=np.clip((Y-140)/92,0,1); u=(X-(150+v*22))/(48+v*6); fold=.5+.24*np.sin(u*13+v*1.6)+.12*np.sin(u*23-v*2.4+1); t=.70*fold+.30-.26*v-.20*np.clip(u-.62,0,1)*2
    keep=(k['must']&(Y<172)&(X>146))|(k['cream']&(X>140)); keep=nd.binary_closing(keep,iterations=3); keep=nd.binary_dilation(keep,iterations=2); m=body&~keep
    under=nd.binary_dilation(keep,iterations=9)&m; o[m,:3]=col('cloak',t-.16*under)[m]; o[m,3]=255
    e=m&~nd.binary_erosion(body,iterations=3); o[e,:3]=(22,20,26); f=m&(np.abs(np.sin(u*6.5+v*.8+.5))<.09)&(v>.28); o[f,:3]=o[f,:3]*.55
    o[(k['must']&(Y>200)),:3]*=.6
    # 털모자: 접은 단과 방울
    hat=poly((104,74),(105,62),(113,51),(126,44),(142,42),(157,46),(169,56),(175,70),(176,80),(150,72),(125,69)); brim=poly((101,71),(110,63),(127,59),(147,60),(166,66),(180,76),(178,89),(164,81),(146,74),(125,72),(110,76),(103,82)); pom=(X-153)**2+(Y-39)**2<9.5**2
    lit=np.clip(.58-(X-128)/110-(Y-58)/80,0,1); knit=.10*np.sin((X*.9+Y*.25)*1.05)
    for g,t2 in ((pom,.72-(X-150)/34-(Y-36)/34+.12*np.sin(X*1.9)*np.sin(Y*1.7)),(hat,lit+knit),(brim,.80-(X-112)/130-(Y-68)/40+.16*np.sin((X+Y*.2)*1.15))):
        o[nd.binary_dilation(g,iterations=3)&~g]=(24,19,22,255); o[g,:3]=col('cap',t2)[g]; o[g,3]=255
    top=poly((88,40),(200,40),(236,150),(236,227),(204,234),(166,246),(150,219),(127,193),(106,186),(40,170),(40,95),(95,110)); top|=hat|brim|pom
    o[~top,3]=0; return o
def legs(i,flip,cut,dx=0):
    s=cell(i,flip); k=classes(s); o=dress(s,k); a=s[...,3]>100
    if i==2: o[(k['must']&(Y>200)),:3]*=.6; o[Y<cut,3]=0; return o
    m=nd.binary_dilation(k['must'],iterations=2); far=nd.binary_dilation(k['must'],iterations=7)&k['line']&~nd.binary_dilation(k['teal']|(k['brown']&(Y>235)),iterations=4)
    keep=a&(Y>cut-26)&~m&~far&~((k['skin']|k['brown'])&(Y<228))&~((X+dx>210)&(Y<240))&~((X+dx<112)&(Y<202)&(i!=9))&~((X+dx<122)&(Y<196))
    # 손과 가방이 가린 자락은 바로 옆의 천으로 메운다
    hole=nd.binary_closing(keep&(Y<228),iterations=9)&~keep&(Y<228); keep=nd.binary_opening(keep,iterations=2)&keep; lab,n=nd.label(keep); sz=nd.sum(np.ones((N,N)),lab,range(1,n+1)); keep=np.isin(lab,1+np.where(sz>400)[0])
    cloth=keep&k['teal']; idx=nd.distance_transform_edt(~cloth,return_distances=False,return_indices=True); o[hole,:3]=o[idx[0],idx[1]][hole][:,:3]*.86; keep|=hole
    keep|=nd.binary_fill_holes(keep)&(Y>236)&a&~nd.binary_dilation(~a,iterations=2); ed=nd.binary_dilation(keep,iterations=3)&~keep&(Y<240); o[ed]=(24,20,22,255); keep|=ed; o[~keep,3]=0; return np.roll(o,dx,1)
STEP=[(2,0,196,0,0),(4,0,212,0,-5),(10,1,205,15,-8),(9,1,205,-10,-8),(7,1,205,20,-6),(8,1,205,15,-2)]
def push(n):
    i,f,cut,dx,dy=STEP[n]; o=legs(i,f,cut,dx); b=np.roll(TOP,dy,0); m=b[...,3]>100; o[m]=b[m]; return o
TOP=torso()
def boy(n,s=.30):  # 연과 같은 방식으로 가까운 점을 고르고, 떨어진 부스러기를 지운다
    im=Image.fromarray(push(n).clip(0,255).astype('uint8'),'RGBA'); w=round(N*s); q=np.array(im.resize((w,w),Image.NEAREST)); a=q[...,3]>100; core=nd.binary_opening(a,np.ones((3,3))); lab,k=nd.label(core); sz=nd.sum(core,lab,range(1,k+1)); core=lab==1+int(np.argmax(sz))
    a&=nd.binary_dilation(core,np.ones((3,3)),iterations=1); q[...,3]=a*255; return q
if __name__=='__main__':
    F=[push(n) for n in range(6)]
    b=Image.new('RGBA',(3*626,2*626),(120,74,50,255))
    for n,o in enumerate(F): b.alpha_composite(Image.fromarray(o.clip(0,255).astype('uint8'),'RGBA').resize((626,626),0),(n%3*626,n//3*626))
    b.convert('RGB').save('t.png')

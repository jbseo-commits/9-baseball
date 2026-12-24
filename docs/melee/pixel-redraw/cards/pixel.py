# 카드 도트 정리기. 테마마다 돌과 하늘의 색 단계를 정하고 재질 팔레트는 함께 쓴다.
import sys
from dot import *
RP.update(ghost='1a0812 340f1e 5c1a2a 8c2c38 b8483e e07a58 ffc49a',blackwater='0a0610 160a18 2c0e1e 561424 94202a d8423a ff8a62 ffd8b0',iron='07080f 10121d 1c2030 2d3447 47536a 71809a a9b8c6 eef4ee',steel='0b0f1e 1a2338 31415a 516681 7e95a8 b2c3c9 e2ecea fffdf0',cloth='1a0610 360a18 641221 95202a c83a34 ec6a4c ffb084',leather='0e080e 1d1016 331a1e 512a26 7a4434 a96c4a d8a070',
 bone='1e1420 41292e 6f4a42 a0785a cfae7e efdcaa fff9dc',blood='22040e 4c0714 860f1e c01e2a ec4a42 ff9a7a fff0e0',hot='a8321e e8642a ffa63e ffe07a fffbe0',glow='2a6a9a 4fb0d0 9be8ec e4fff6',green='2f7a34 6ac046 bff06a f8ffc8',red='7a0f1e c81f2a ff5a42 ffd0a0',
 glass='0a1420 14283a 234760 3f7488 74aeb4 bfe4d8 fdfff2',water='07101f 0d1c34 163050 24507a 3c80a0 6fbcc4 b8ecdf fbfff0',parch='2a1a18 543624 86592f b98744 dcb468 f2d896 fff3c8',earth='0c0810 1a1016 2c1b1c 452c26 654434 8c6448 b98e62 e4c28c',dark='06060c 0a0a12',ice='0c1440 1a2a70 2f4fa8 5583d8 8cb8f2 c8e6ff ffffff',cord='22131a 4b2920 80502b b9823f e6b96a fbe6a8')
TH=dict(night=('0a0c1a 111832 1d2a4c 2f4468 4a668a 7391a8 a9c0c6 e4ece0','070a16 0c1226 141d3a 1f2e54 2f4872 48698e'),red=('12080f 22101c 38182a 56263a 7c3c48 a8625a d29a80 f4d6ae','0e060e 1c0a18 301024 4c1830 70263a 9a4040'),
 green=('0a0f16 131c26 1f2d36 304349 48605d 6b8472 9dae88 d6d8ac','071015 0b1a1e 112a29 1a3d36 285545 3f7157'),dusk=('0d0b19 171427 262039 3a2f4d 554460 7b6176 ab8a8c dcbfa8','0c0a18 171228 281c3c 42294e 633a58 8c5460'),
 gold=('100c14 1f1720 34262c 523c38 775a48 a5805c d4b07c f6dfac','0d0a14 1b1220 301e2a 4e3030 744834 a26a3c'),teal=('08101a 0e1d2a 17313f 254c58 3b6e74 629894 9cc6b4 dcf0d8','060e18 0a1a28 102c3c 1a4454 2a6270 46888c'))
WARM='150e1a 27182a 40263a 603a42 8b5444 b9763f e3a24f ffd58c'
def card(n,th='night',warm=.05,over=None,gl=(64,44,46),g=.8,out=None,rp=None,smooth=1):
    if rp: RP.update(rp)
    a=Dot(n,128,96,4); a.cls=np.where(a.cls=='void','',a.cls); X,Y=a.X,a.Y; ST,BG=TH[th]; none=a.cls==''; cx,cy,r=gl
    b=np.exp(-((X-cx)/r)**2-((Y-cy)/(r*.85))**2); nz=a.fbm(X/26+3,Y/13+7,sum(map(ord,n)),3); a.put(none,b*3.4+nz*2.6-.4,BG)
    if a.K('stone').any():
        s=a.K('stone'); L=a.med(a.L,s,1); p,q=np.percentile(L[s],[1,99.3]); i=np.clip((L-p)/(q-p+1e-6),0,.999)**g*7.99; a.put(s,i,ST); a.put(s&(a.W>warm),i,WARM)
    for k in sorted(set(a.cls.ravel())-{'','stone'}):
        if k in RP: a.fill(k,g={'cord':1.5,'bone':1.3}.get(k,.9) if k not in('hot','glow','red','green') else .7,med=smooth,lo=2,hi=99 if k in('cord','bone','wood') else 98.6)
    fg=~np.isin(a.cls,['','stone','earth','water','dark','hot','glow','red','green']); em=a.K('hot','glow','red','green')
    nb=np.roll(fg,1,0)&np.roll(fg,-1,0)&np.roll(fg,1,1)&np.roll(fg,-1,1); e=fg&~nb&~em; touch=np.roll(em,1,0)|np.roll(em,-1,0)|np.roll(em,1,1)|np.roll(em,-1,1)
    for k in sorted(set(a.cls[e])): 
        m=e&(a.cls==k); md=np.percentile(a.L[a.cls==k],64); lit=m&(a.L>md); a.shift(lit,1,RP[k]); a.put(m&~lit&~touch,0,RP[k])
    if em.any():  # 빛나는 것 둘레 두 칸을 한 단계 올린다
        d=nd.distance_transform_edt(~em); 
        for k in sorted(set(a.cls[(d<4)&~em])):
            q=(a.cls==k)&~em&(d<3.2); rp=BG if k=='' else ST if k=='stone' else RP.get(k); 
            if k=='stone': a.shift(q&(a.W<=warm),1,ST); a.shift(q&(a.W>warm),1,WARM)
            elif rp: a.shift(q,1,rp)
    if over: over(a)
    a.clean(); a.save((out or 'k-'+n)+'.png'); return a
def sparks(a,x,y,n,ang,spread,L,seed=1,cols='fff6cf ffd06a f08a35 a8402c'):  # 튀는 불티. 짧은 획이 멀어지며 식는다
    r=np.random.default_rng(seed); C=cols.split()
    for _ in range(n):
        t=ang+r.normal(0,spread); d0=r.uniform(1,L*.7); l=r.uniform(1.5,L*.42); 
        for q in np.arange(0,l,.5):
            d=d0+q; px=x+math.cos(t)*d; py=y+math.sin(t)*d+.012*d*d; k=min(3,int(d/L*4)); 
            if 0<=px<a.w and 0<=py<a.h: a.c[int(py),int(px)]=hx(C[k])[0]
import math
def star(a,x,y,r,c='ffffff',c2='ffd98a'):
    for d in range(-r,r+1):
        for px,py in ((x+d,y),(x,y+d)):
            if 0<=px<a.w and 0<=py<a.h: a.c[py,px]=hx(c if abs(d)<=r//2 else c2)[0]
def contact(names,f,cols=4,k=3,pre='k-'):
    rows=-(-len(names)//cols); o=Image.new('RGB',(cols*(128*k+8),rows*(96*k+8)),(70,70,80))
    for i,n in enumerate(names): o.paste(Image.open(pre+n+'.png').resize((128*k,96*k),0),((i%cols)*(128*k+8),(i//cols)*(96*k+8)))
    o.save(f)

from PIL import ImageFilter
EG='../../../../assets/melee/'
def person(src,box,out,n=60,sharp=70,keep=None):  # 있는 원화에서 뽑는다. 줄인 뒤 윤곽을 다시 세우고 색을 묶는다
    z=Image.open(EG+src).convert('RGB').crop(box).resize((128,96),Image.BOX).filter(ImageFilter.UnsharpMask(.8,sharp,0)); a=Art(128,96); src_=np.asarray(z).astype(float)
    c=np.asarray(z.quantize(n,method=Image.Quantize.MAXCOVERAGE,kmeans=6,dither=0).convert('RGB')).astype(float); a.c=c.copy(); a.c[c.sum(-1)<30]=hx('0c0a14')[0]; a.clean(); a.save('k-'+out+'.png')

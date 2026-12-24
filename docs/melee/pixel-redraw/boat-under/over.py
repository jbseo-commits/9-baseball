# 3D 밑그림 위에 도트를 정리한다. 밑그림에서는 빛의 세기와 부품 경계만 읽고, 색은 전부 손으로 정한 팔레트에서 고른다.
import json,sys
from kit import *
U,OUT,FR=sys.argv[1],sys.argv[2],int(sys.argv[3]); B=np.asarray(Image.open(U+'.png').convert('RGB')).astype(float); SX,SY=160,88  # 세로 시안(320×404)이 놓인 자리
I=np.asarray(Image.open(U+'-id.png').convert('RGB')).astype(int); names={int(k):v for k,v in json.load(open(U+'-id.json')).items()}
_n=I[...,2]+251*I[...,1]
if FR: _w=np.isin(_n,[k for k,v in names.items() if v in('water','fw')])&(np.arange(len(B))[:,None]>=542); B=np.where(_w[...,None],np.asarray(Image.open(U+'-%d.png'%FR).convert('RGB')).astype(float),B)
H,W=B.shape[0]//2,B.shape[1]//2; a=Art(W,H,2); X,Y=a.X,a.Y
idh=I[...,2]+251*I[...,1]; idh=np.where(np.isin(idh,list(names)),idh,0); blk=lambda z:z.reshape(H,2,W,2,*z.shape[2:]).swapaxes(1,2).reshape(H,W,4,*z.shape[2:])
ib,cb=blk(idh),blk(B); PRI={'iron':3,'gl':3,'rope':1}; cnt=(ib[...,None]==ib[...,None,:]).sum(-1)+np.vectorize(lambda q:PRI.get(names.get(q,''),0))(ib)*.6; pick=cnt.argmax(-1); ID=np.take_along_axis(ib,pick[...,None],2)[...,0]
w=(ib==ID[...,None]).astype(float); C=(cb*w[...,None]).sum(2)/w.sum(2)[...,None]; L=C@np.array([.3,.55,.15])/255; WARM=(C[...,0]-C[...,2])/255
cls=np.vectorize(lambda q:names.get(q,'sky'))(ID); K=lambda *n:np.isin(cls,n)
def flat(L_,m,s=3):  # 같은 부품 안에서만 고르게
    out=L_.copy(); r=s//2; st=[];ok=[]
    for dy in range(-r,r+1):
        for dx in range(-r,r+1): q=np.roll(L_,(dy,dx),(0,1)); st.append(np.where(np.roll(ID,(dy,dx),(0,1))==ID,q,np.nan))
    out=np.nanmedian(np.array(st),0); return np.where(m,out,L_)
def norm(m,lo=2,hi=98,g=1.): p,q=np.percentile(L[m],[lo,hi]); return np.clip((L-p)/(q-p+1e-6),0,1)**g
def runs(ix,m,lens):  # 가로로 너무 짧은 조각은 옆 색에 합친다
    ix=np.where(m,ix,-1)
    for y in range(H):
        n=lens(y); r=ix[y]; x=0
        for _ in range(2):
            x=0
            while x<W:
                e=x
                while e<W and r[e]==r[x]: e+=1
                if r[x]>=0 and e-x<n:
                    if x>0 and r[x-1]>=0: r[x:e]=r[x-1]
                    elif e<W and r[e]>=0: r[x:e]=r[e]
                x=e
    return np.where(m,ix,0)
hy=int(np.argmax(K('fw').any(1))) or 190
# 하늘
SKY='15132a 211a3b 32234c 472d58 5f355b 7c3f59 9c4a54 bf5c4c dd7d47 f2a350 fcc96f'; sk=K('sky'); Ls=nd.gaussian_filter(L,(0.6,1.6)); n=np.clip((Ls-.10)/.60,0,1)**.80; n=n*np.clip(.62+Y/230,0,1); i=np.floor(n*10.4).astype(int); i=runs(i,sk,lambda y:3+int(3*(1-y/hy))); a.put(sk,i,SKY)
sx,sy,R=SX+183,SY+170,19
d=np.hypot(X-sx,Y-sy); a.put(sk&(d<R+7),9,SKY); a.put(sk&(d<R+3.5),10,SKY); a.put(sk&(d<R),0,'ffe9a6'); a.put(sk&(d<R-3),0,'fff8dc')
for y,x0,x1,c in ((sy+4,-R-9,-6,8),(sy+5,-R-2,0,9),(sy+10,4,R+10,8),(sy-7,9,R+7,9)): a.put(sk&(Y==y)&(X>sx+x0)&(X<sx+x1),c,SKY)
# 건너편: 두 겹 실루엣, 해를 보는 모서리만 밝힌다
for nm,rp in (('sil','221a37 2f2142 45294d 7a3f55'),('near','1a1427 251a31 38223a 8a4650')):
    m=K(nm); e=m&~np.roll(m,-1 if nm=='sil' else 1,1)&(np.abs(X-sx)<95); t=m&~np.roll(m,1,0); a.put(m,1+(a.noise(X/3,Y/2,5)>.80)*1.-(a.noise(X/4,Y/2,6)>.84),rp); a.put(t,2,rp); a.put(e,3,rp)
a.put(K('win'),1,'c96b2c ffc45c')
# 바다: 어두운 바탕, 보랏빛 등, 햇빛 조각의 세 무리
sea=K('water','fw'); p=np.maximum(Y-hy,0); Lw=nd.gaussian_filter(L,(.35,.9)); row=np.array([np.median(Lw[y][sea[y]]) if sea[y].any() else 0 for y in range(H)]); row=nd.gaussian_filter1d(row,9)[:,None]; rel=(Lw-row)/(row+.05)
SEA='0a0d1d 101730 1a2443 2b3155 473c63 6e4a68 a15d60 d68352 f7b95f ffe59c fffbe4'
i=1.55+2.4*np.exp(-p/30)+rel*2.6; hot=np.clip((Lw-.34)/.5,0,1)
wt=sea.astype(float); gw=lambda q:nd.gaussian_filter(q*wt,(9,22))/(nd.gaussian_filter(wt,(9,22))+1e-6); Lg=np.log(np.maximum(Lw,.004)); mu=gw(Lg); sdv=np.sqrt(np.maximum(gw((Lg-mu)**2),1e-6)); z=(Lg-mu)/(sdv+.05); fg=np.clip((p-45)/50,0,1)
hull_near=nd.binary_dilation(K('wood'),structure=np.ones((3,1)),iterations=26)&(Y>SY+250); shade=np.where(hull_near,.9,0)
zi=1.35+np.clip(z,-1.4,2.6)*.95-shade*(z<1.6); i=i*(1-fg)+zi*fg
cx_=sx+3*np.sin(Y/6); band=np.exp(-((X-cx_)/(10+p*.16))**2); under=band*np.clip((p-112)/25,0,1); i=np.where((under*1.35+z*.62>1.22)&(p>108),5.6+(under*1.35+z*.62-1.22)*3.1,i); Lw=np.where(p>95,np.minimum(Lw,.33),Lw); i=np.where((Lw>.34)&((WARM>.10)|(Lw>.72)),np.maximum(i,6+hot*4.4),np.where(p>108,i,np.minimum(i,5.4))); i=np.clip(np.floor(i),0,10).astype(int); i=runs(i,sea,lambda y:2+int(max(0,y-hy)/42)); a.put(sea,i,SEA); a.put(sea&(Y==hy)&(abs(X-sx)<70),8,SEA)
# 나무
WD='120a14 24111c 3d1d22 5e2e26 844729 ad692f d5964a f6cd84'; IN='0f0912 1d101a 32191f 4e2a24 744026 a3632f dd9c4e'; PO='100a14 20141d 38222a 553530 7d5037 b27a48 e2b170'; RO='1a0f18 3c211f 684022 976330 c8934c f0cd86'
Lf=flat(L,~sea&~sk); L0=L; L=Lf
for nm,rp,k,g in (('wood',WD,8,.82),('inner',IN,7,.85),('post',PO,7,.85),('rope',RO,6,.8)):
    m=K(nm); 
    if m.any(): a.put(m,.75+norm(m,3,97.5,g)*(k-1.55)+(a.noise(X/8+ID*3.1,Y/1.4+ID,9)-.5)*(1.05 if nm!='rope' else .4),rp)
boat=K('wood','inner'); up=lambda z,n=1:np.roll(z,n,0); 
idn=np.roll(ID,-1,0); wd=K('wood'); seam=wd&np.roll(wd,-1,0)&(idn!=ID); shift=lambda m,dl:_sh(m,dl)
def _sh(m,dl,rp=WD):
    R_=hx(rp); cur=np.abs(a.c[:,:,None]-R_[None,None]).sum(-1).argmin(-1); a.put(m,np.clip(cur+dl,0,len(R_)-1),rp)
_sh(seam,-2); _sh(np.roll(seam,1,0)&wd,1)  # 판자 이음: 아래는 어둡게, 턱은 한 단계 밝게
inn=K('inner'); 
for q in (np.roll(ID,1,1),): m=inn&(q!=ID)&np.isin(np.roll(cls,1,1),['wood']); _sh(m,-1,IN)
solid=K('wood','inner','post','rope','iron','gl'); a.put(K('iron'),1+(L>np.median(L[K('iron')]))*1.+(L>.45),'0c0a13 1f1822 4a3230 a56a3a') if K('iron').any() else None
out=solid&~(np.roll(solid,1,0)&np.roll(solid,-1,0)&np.roll(solid,1,1)&np.roll(solid,-1,1)); lit=out&~np.roll(solid,1,0)&(L>.30); a.put(out&~lit&~K('rope','iron','gl'),0,WD); _sh(lit&wd,2)
rp_=K('rope'); a.put(rp_&~np.roll(rp_,1,1)&~np.roll(solid,1,1),0,RO); tw=rp_&(np.floor((X+Y*1.0)/2.)%3==0)&(X>SX+190); _sh(tw,-1,RO)
# 등불: 점 흩뿌리기 대신 둘레 색을 한두 단계 올린다
g=K('gl'); 
if g.any():
    ly,lx=[int(round(q.mean())) for q in np.where(g)]; g=(abs(X-lx)<=3)&(abs(Y-ly)<=5); a.put((abs(X-lx)<=5)&(abs(Y-ly)<=7),0,'0c0a13'); a.put(g,np.where(np.hypot(X-lx,(Y-ly)*.8)<1.8,2,1)-(abs(Y-ly)>4)*1.,'e8842e ffc75a fff6d0'); D=np.hypot(X-lx,Y-ly)
    IR='0c0a13 2a1c22 7a4a2c d9913f'; a.put((X==lx)&(abs(Y-ly)<=5),0,'7a3c1e'); a.put((abs(X-lx)==4)&(abs(Y-ly)<=5),2,IR)
    for q,(hw,c) in enumerate(((1,1),(3,2),(5,2),(6,3))): a.put((abs(X-lx)<=hw)&(Y==ly-10+q),c,IR)
    a.put((abs(X-lx)<=5)&(Y==ly+6),3,IR); a.put((abs(X-lx)<=4)&(Y==ly+7),1,IR); a.put((X==lx)&(Y<ly-10)&(Y>=ly-13),2,IR)
    for yy_,ww in ((17,3),(20,5),(22,2),(25,4),(29,3)): m=sea&(Y==ly+yy_)&(abs(X-lx+(yy_%3)-1)<=ww/2+.5); a.put(m,8 if ww>3 else 7,SEA)
for bx,by,s in ((SX+112,SY+92,5),(SX+124,SY+86,4),(SX+103,SY+99,3),(SX-88,SY+118,4),(SX-76,SY+112,3)):
    for sg in (-1,1): m,_,_=a.stroke(spl([(bx,by),(bx+sg*s*.6,by-s*.55),(bx+sg*s*1.3,by-s*.2)],6),.55); a.put(m,1,SKY)
a.clean(); C_=a.c.astype(int); np.savez(OUT,c=a.c.astype('uint8'),sea=sea&(Y>=hy),lamp=np.array([lx,ly])); print(FR,W,H,'sun',sx,sy,R,'hy',hy,'colors',len(np.unique(C_.reshape(-1,3),axis=0)))

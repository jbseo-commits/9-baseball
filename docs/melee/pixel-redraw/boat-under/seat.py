# 리브를 배 장면에 앉힌다. 머리·땋은 머리·몸은 게임 초상, 표정은 거부 컷의 눈물 얼굴. 빛은 노을 역광으로 다시 잡는다.
import sys
from kit import *
from scipy.cluster.vq import kmeans2
ART='../../../../assets/melee/'
SC,OX,OY=float(sys.argv[1]),float(sys.argv[2]),float(sys.argv[3]); OUT=sys.argv[4]; K_=4
bg=np.asarray(Image.open('boat.png').convert('RGB')).astype(float); H,W=bg.shape[:2]
fe=np.asarray(Image.open(ART+'ego-refusal/liv-fear.webp').convert('RGB')).astype(float); fa=np.asarray(Image.open(ART+'portraits/liv-face.webp').convert('RGBA')).astype(float)
M=np.array([[2.68905453,-.0483458447,291.783795],[.0561361339,2.65877123,-59.7843339]])
Yh,Xh=(np.mgrid[0:H*K_,0:W*K_]+.5)/K_; x=(Xh-OX)/SC; y=(Yh-OY)/SC  # 초상 좌표
al=fa[...,3]/255; al=np.where(al>.5,al,0); inside=(x>=0)&(x<480)&(y>=0)&(y<480); S=lambda im:nd.map_coordinates(im,[y,x],order=1,cval=0)
A=S(al)*inside; pm=np.stack([S(fa[...,c]*al) for c in range(3)],-1)/np.maximum(A,1e-3)[...,None]
xs,ys=M[0,0]*x+M[0,1]*y+M[0,2],M[1,0]*x+M[1,1]*y+M[1,2]; f=np.stack([nd.map_coordinates(nd.gaussian_filter(fe[...,c],.9),[ys,xs],order=1,cval=0) for c in range(3)],-1)
poly=spl([(281,114),(279,98),(284,84),(297,68),(314,58),(336,57),(353,62),(366,66),(380,77),(391,95),(397,115),(399,133),(397,150),(391,170),(382,190),(371,208),(357,224),(343,236),(322,236),(298,228),(287,219),(286,190),(286,150),(284,130)],8,True)
pi=Image.new('L',(1920,1920)); ImageDraw.Draw(pi).polygon([(a*4,b*4) for a,b in poly],fill=255); pm_=nd.gaussian_filter(np.asarray(pi).astype(float)/255,7); w=nd.map_coordinates(pm_,[y*4,x*4],order=1,cval=0)*inside; w=np.clip((w-.15)/.7,0,1)
gain=np.array([np.median(pm[...,c][(w>.95)&(x>290)&(x<330)&(y>150)&(y<175)])/np.median(f[...,c][(w>.95)&(x>290)&(x<330)&(y>150)&(y<175)]) for c in range(3)]); col=pm*(1-w[...,None])+f*gain*w[...,None]; 
blk=lambda z:z.reshape(H,K_,W,K_,*z.shape[2:]).swapaxes(1,2).reshape(H,W,K_*K_,*z.shape[2:])
aw=blk(A); C=(blk(col)*aw[...,None]).sum(2)/np.maximum(aw.sum(2),1e-3)[...,None]; m=aw.mean(2)>.5; lum=lambda c:c@np.array([.3,.59,.11])
Lb=lum(blk(col)); dk=np.take_along_axis(blk(col),Lb.argsort(2)[...,1][...,None,None],2)[:,:,0]; thin=np.clip((lum(C)-Lb.min(2)-34)/90,0,.62)[...,None]; C=C*(1-thin)+dk*thin  # 속눈썹·입선처럼 가는 어두운 선을 살린다
br=C-nd.gaussian_filter(C,(1,1,0)); C=np.clip(C+br*.35,0,255)
# 노을 역광
Y,X=np.mgrid[0:H,0:W].astype(float); L=lum(C)/255; wt=m.astype(float); sm=nd.gaussian_filter(wt,5); gy,gx=np.gradient(sm); n=np.hypot(gx,gy)+1e-6; d=nd.distance_transform_edt(m)
U_=(X-OX)/SC; V_=(Y-OY)/SC; u=lambda a,b:np.interp(V_,a,b)
# 얼굴의 빛 경계: 이마에서 광대를 돌아 턱으로 내려가는 한 줄. 곧은 띠 대신 면을 따라 꺾인다
tl=u([55,75,95,118,140,160,180,200,222,240,300,360,480],[318,322,338,344,326,318,322,330,335,338,300,330,352]); lit=1/(1+np.exp(-(U_-tl)/3.2)); skin=(C[...,0]>C[...,1]*1.18)&(C[...,2]>C[...,0]*.42)&(L>.42); greenish=((C[...,1]>C[...,0]*1.02)|((C[...,1]>C[...,0]*.93)&(C[...,2]<C[...,1]*.55)&(L<.42)))&~((V_>300)&(L>.34))
hr=np.clip((U_-150)/250,0,1); s=np.where(skin,.16+.66*lit,np.clip(.20+.62*hr+(L-.55)*.7,0,1))[...,None]; low=np.clip((V_-262)/170,0,1)[...,None]
sh=np.where(skin[...,None],np.array([.70,.52,.62]),np.array([.72,.56,.60])); T=sh*(1-s)+np.array([1.05,.86,.68])*s; T=np.where(greenish[...,None],np.array([.62,.74,.66])*(.85+.35*s),T)
ct=np.clip((L-.5)*1.18+.5,0,1)[...,None]/np.maximum(L,.03)[...,None]; G=C*np.clip(ct,.55,1.25)*T*(1-.46*low)+np.array([13,6,24])*(1-L[...,None])
eyes=greenish&(V_>105)&(V_<165)&(U_>285)&(U_<400); G[eyes]=np.clip(C[eyes]*np.array([.84,.86,.74]),0,255)
fe_=(-(gx/n)*.90+(gy/n)*.30*-1); onsun=m&(U_>262)&(V_<470); r1=onsun&(d<=1.5)&(fe_>.30); r2=onsun&(d>1.5)&(d<=2.6)&(fe_>.55)&(L>.25); fade=np.clip(1.1-V_/620,.35,1)[...,None]
G=np.where(r2[...,None],G*.45+np.array([246,168,84])*.55*fade,G); k_=np.clip((V_-150)/260,0,1)[...,None]; G=np.where(r1[...,None],np.array([255,222,146])*(1-k_)+np.array([196,104,72])*k_,G); face_e=np.where(U_>262,fe_,0)
G=np.clip(G,0,255)
# 팔레트: 이 인물에만 쓰는 색을 뽑아 고정하고 장면의 어두운 색을 섞는다
px=G[m]; lab=np.c_[px@np.array([.3,.59,.11])*1.25,px[:,0]-px[:,1],px[:,1]-px[:,2]]; np.random.seed(4); cen,lb=kmeans2(lab,44,minit='++',iter=40,seed=4); pal=np.array([px[lb==k].mean(0) if (lb==k).any() else px[0] for k in range(44)]).round()
q=pal[lb]; out=bg.copy(); out[m]=q
o2=nd.binary_dilation(m)&~m; dark=o2&~nd.binary_dilation(r1); out[dark]=(18,12,30)
a=Art(W,H); a.c=out; a.clean(m)
def dot(u0,v0,c): a.c[int(round(OY+v0*SC)),int(round(OX+u0*SC))]=c
tx,ty=int(round(OX+296*SC)),int(round(OY+133*SC))  # 눈물: 눈꼬리에서 뺨을 타고 내려온 한 줄
for k,(dx,c) in enumerate(((0,(255,240,214)),(0,(222,170,160)),(0,(222,170,160)),(1,(222,170,160)),(1,(232,186,170)),(1,(255,246,226)),(1,(255,246,226)))): a.c[ty+k,tx+dx]=c
a.c[ty+5,tx+2]=(214,150,146); a.c[ty+6,tx+2]=(214,150,146); a.c[ty+7,tx+1]=(150,84,96)
a.save(OUT); print('eyes',OX+314*SC,OX+374*SC,OY+125*SC,'colors',len(np.unique(a.c.astype(int).reshape(-1,3),axis=0)))

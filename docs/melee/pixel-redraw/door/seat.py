import sys; sys.path[:0]=['../cards','../boat-under']
# 검은 검사를 쪽문 앞에 세운다. 초상 원화를 줄이고, 문틈의 빛이 닿는 오른쪽 윤곽만 데운다
from kit import *
SRC='../../../../assets/melee/portraits/hero-face.webp'; K=4; SC=.51; W=H=249
f=Image.open(SRC).convert('RGBA'); a_=np.asarray(f).astype(float); al=(a_[...,3]>127).astype(float)
Yh,Xh=(np.mgrid[0:H*K,0:W*K]+.5)/K; x=(Xh-2)/SC; y=(Yh-2)/SC; S=lambda z:nd.map_coordinates(z,[y,x],order=1,cval=0)
A=S(al); col=np.stack([S(a_[...,c]*al) for c in range(3)],-1)/np.maximum(A,1e-3)[...,None]; blk=lambda z:z.reshape(H,K,W,K,*z.shape[2:]).swapaxes(1,2).reshape(H,W,K*K,*z.shape[2:])
aw=blk(A); C=(blk(col)*aw[...,None]).sum(2)/np.maximum(aw.sum(2),1e-3)[...,None]; m=aw.mean(2)>.5; lum=lambda c:c@np.array([.3,.59,.11])
Lb=lum(blk(col)); dk=np.take_along_axis(blk(col),Lb.argsort(2)[...,1][...,None,None],2)[:,:,0]; thin=np.clip((lum(C)-Lb.min(2)-34)/90,0,.62)[...,None]; C=C*(1-thin)+dk*thin; C=np.clip(C+(C-nd.gaussian_filter(C,(1,1,0)))*.35,0,255)
Y,X=np.mgrid[0:H,0:W].astype(float); L=lum(C)/255; wt=m.astype(float); sm=nd.gaussian_filter(wt,5); gy,gx=np.gradient(sm); n=np.hypot(gx,gy)+1e-6; d=nd.distance_transform_edt(m)
s=np.clip((X-96)/110,0,1)[...,None]; s=s*s*(3-2*s); low=np.clip((Y-150)/95,0,1)[...,None]
T=np.array([.50,.46,.66])*(1-s)+np.array([1.02,.84,.70])*s; G=C*T*(1-.42*low)+np.array([8,6,20])*(1-L[...,None]); e=-(gx/n)
r1=m&(X>130)&(d<=1.5)&(e>.25)&(Y<215); r2=m&(X>130)&(d>1.5)&(d<=2.6)&(e>.5)&(L>.2)&(Y<215); G=np.where(r2[...,None],G*.5+np.array([232,138,62])*.5,G); G=np.where(r1[...,None],np.array([255,206,128]),G); G=np.clip(G,0,255)
from scipy.cluster.vq import kmeans2
px=G[m]; lab=np.c_[px@np.array([.3,.59,.11])*1.25,px[:,0]-px[:,1],px[:,1]-px[:,2]]; cen,lb=kmeans2(lab,44,minit='++',iter=40,seed=4); pal=np.array([px[lb==k].mean(0) if (lb==k).any() else px[0] for k in range(44)]).round(); out=np.zeros((H,W,3)); out[m]=pal[lb]
o2=nd.binary_dilation(m)&~m; dark=o2&~nd.binary_dilation(r1); out[dark]=(14,10,24); a=Art(W,H); a.c=out; a.clean(m); np.savez('hero-sprite',c=a.c.astype('uint8'),alpha=m|dark); Image.fromarray(np.dstack([a.c,(m|dark)*255]).clip(0,255).astype('uint8')).save('hero-sprite.png'); print(m.sum())

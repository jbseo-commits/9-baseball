import sys; sys.path[:0]=['../cards','../boat-under']
from kit import *
RG=hx('120c18 241626 40243058 6b3c2e 965a30 c48238 e8b254 ffe08c fff6cc'.replace('40243058','402430')); COLD=hx('0c0e20 182038 28365a 3e5480 6078a4 90a8c8')
W,H,K=164,180,4; F=[np.asarray(Image.open('bl%d.png'%i).convert('RGBA')).astype(float) for i in range(5)]
blk=lambda z:z.reshape(H,K,W,K,*z.shape[2:]).swapaxes(1,2).reshape(H,W,K*K,*z.shape[2:]); ref=None; S=Image.new('RGBA',(5*(W+2),H))
for i,f in enumerate(F):
    al=blk(f[...,3])/255; c=(blk(f[...,:3])*al[...,None]).sum(2)/np.maximum(al.sum(2),1e-3)[...,None]; m=al.mean(2)>.5; L=c@np.array([.3,.55,.15])/255; warm=(c[...,0]-c[...,2])/255
    if ref is None: ref=np.percentile(L[m],[2,99])
    n=np.clip((L-ref[0])/(ref[1]-ref[0]),0,.999)**.82; a=Art(W,H,2); a.put(m,n*(len(RG)-.01),RG); a.put(m&(warm<.015),n*5.9,COLD)
    e=m&~(np.roll(m,1,0)&np.roll(m,-1,0)&np.roll(m,1,1)&np.roll(m,-1,1)); a.put(e&(n<.42),0,'0c0814'); o=nd.binary_dilation(m)&~m; a.clean(m); a.c[o]=(12,8,20)
    S.paste(Image.fromarray(np.dstack([a.c,(m|o)*255]).astype('uint8'),'RGBA'),(i*(W+2),0))
S.save('bells.png'); print(S.size,len(np.unique(np.asarray(S).reshape(-1,4),axis=0)))

import json
def night(n):  # 달빛 아래 색으로 눌러 주고, 종에 가까운 끝만 따뜻하게 둔다
    i=np.asarray(Image.open(n+'.png')).astype(float).copy(); h,w=i.shape[:2]; Y,X=np.mgrid[0:h,0:w]; k=np.clip(1-np.hypot(X-160,Y-140)/105,0,1)[...,None]; c=i[...,:3]; c=c*(np.array([.84,.80,.96])*(1-k)+np.array([1.06,.97,.86])*k); a=i[...,3]>0
    q=Image.fromarray(c.clip(0,255).astype('uint8')).quantize(64,method=Image.Quantize.MAXCOVERAGE,kmeans=4,dither=0).convert('RGB'); r=np.asarray(q).copy(); r[r.sum(-1)==0]=(8,6,14); lab,n_=nd.label(a); 
    if n_>1: sz=nd.sum(a,lab,range(1,n_+1)); a=lab==1+int(np.argmax(sz))
    return Image.fromarray(np.dstack([r*a[...,None],a*255]).astype('uint8'),'RGBA')
A=[night('arm-hero'),night('arm-liv')]; sh=Image.new('RGBA',(5*166,182+max(a.height for a in A)+2)); at={}
for i in range(5): sh.paste(S.crop((i*166,0,i*166+164,180)),(i*166,0)); at['bell%d'%i]=[i*166,0,164,180]
for i,(n,a) in enumerate(zip(('hero','liv'),A)): sh.paste(a,(i*180,182)); at[n]=[i*180,182,a.width,a.height]
b=np.asarray(S.crop((0,0,164,180)))[...,3]>0; row=122; at['flank']=[int(np.where(b[row])[0][0]),row]; at['tip']=[160,140]
D='../../../../assets/melee/prologue/bell-answer'; sh.save(D+'.png',optimize=True); json.dump(at,open(D+'.json','w'),indent=1); import os; print(at,os.path.getsize(D+'.png'))

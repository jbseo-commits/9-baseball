"""밑그림에서 빛의 세기와 부품 경계만 읽어, 부품마다 정한 색 단계로 다시 찍는다."""
import sys,json; sys.path[:0]=['../boat-under']
from kit import *
K=4
PAL={'wood':hx('1c1018 2e1a1e 46291f 623a26 834f30 a56a3e c68a52 e6b272'),'post':hx('1a0f18 2a181c 40251e 5a3423 78482c 9a6238 bd834c e2ad6c'),
 'iron':hx('0f121e 1b2232 2c3748 435262 607482 86989c b6bfb2'),'cloth':hx('2a0f1a 471622 68202a 8a2e30 aa4236 c85f46 e28a5c'),'cream':hx('4a3230 6e4c3e 94705200 b99470 d8b98a f0dcae'.replace('94705200','947052')),
 'blue':hx('121828 1c273c 2a3a54 3c526c 557084 7892a0 a4b8b6'),'sack':hx('2c1c1c 4a3228 6c4c36 8e6c48 b08e60 d2b480'),'cord':hx('3a241e 5e3e2a 8a623c b48a54 dab47c'),'basket':hx('24141a 42261f 663e26 8c5a30 b27c42 d8a660'),'gold':hx('4a2618 86501f c08436 ecc060 fff0b4')}
PAL.update({'stone':hx('190f16 26161b 381f21 4c2b27 63392e 7b4b37 946043'),'arch':hx('2a191c 422625 5f3a2e 805038 a06a46 bf8858 dba974'),'floor':hx('1b1319 2d1f23 443030 5f4439 7c5b46 9a7655 b9946a'),'deep':hx('0d090e 160f14'),'far':hx('2a1719 3d2320 543027 6d4030 85523a'),'hot':hx('f07a2a ffb347 ffe08a fff6cc')})
def pixel(name,w,h,K=4):
    f=np.asarray(Image.open(name+'.png').convert('RGBA')).astype(float); d=np.asarray(Image.open(name+'-id.png').convert('RGBA')).astype(int); names=json.load(open(name+'.json'))
    b=lambda z:z.reshape(h,K,w,K,*z.shape[2:]).swapaxes(1,2).reshape(h,w,K*K,*z.shape[2:])
    F=b(f); I=b(d[...,1]*251+d[...,2]); A=b(f[...,3])>127; m=A.mean(2)>.5; ident=np.zeros((h,w),int); L=np.zeros((h,w))
    for y in range(h):
        for x in range(w):
            if m[y,x]:
                q=I[y,x][A[y,x]]; q=q[q>0]; 
                if len(q): v=np.bincount(q); ident[y,x]=v.argmax(); s=(I[y,x]==ident[y,x])&A[y,x]; L[y,x]=(F[y,x][s][:,:3]@[.3,.55,.15]).mean()/255
    kind=np.array([''] + [names.get(str(i),'') for i in range(1,2000)],dtype=object)[ident]; a=Art(w,h,3)
    for n,R in PAL.items():
        s=m&(kind==n)
        if not s.any(): continue
        lo,hi=np.percentile(L[s],[2,98]); hi=max(hi,lo+.12); t=np.clip((L-lo)/(hi-lo),0,.999); a.put(s,t*len(R),R)
    # 부품이 만나는 자리의 그늘 선
    for dy,dx in ((1,0),(0,1)):
        n2=np.roll(ident,(-dy,-dx),(0,1)); e=m&(n2!=ident)&(np.roll(m,(-dy,-dx),(0,1)))&~np.isin(kind,['cloth','cream','blue']); a.c[e]=a.c[e]*.62
    a.clean(m); o=nd.binary_dilation(m)&~m; a.c[o]=(20,13,20); return np.dstack([a.c,(m|o)*255]).clip(0,255).astype('uint8')

# 고밀도 도트 붓: 모든 판단은 원화 격자 1칸 단위. 확대·축소·흐림·AA 없음
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd
hx=lambda s:np.array([[int(c[i:i+2],16) for i in (0,2,4)] for c in s.split()],float)
BAY=np.array([[0,8,2,10],[12,4,14,6],[3,11,1,9],[15,7,13,5]])/16.
class Art:
    def __init__(s,w,h,seed=1): s.w,s.h=w,h; s.c=np.zeros((h,w,3)); s.Y,s.X=np.mgrid[0:h,0:w].astype(float); s.r=np.random.default_rng(seed)
    def put(s,m,idx,ramp,dith=0.):
        R=hx(ramp) if isinstance(ramp,str) else ramp
        i=np.broadcast_to(np.asarray(idx,float),(s.h,s.w))
        if dith: i=i+(np.tile(BAY,(s.h//4+1,s.w//4+1))[:s.h,:s.w]-.5)*dith
        i=np.clip(np.floor(i),0,len(R)-1).astype(int); s.c[m]=R[i][m]
    def poly(s,pts):
        im=Image.new('1',(s.w,s.h)); ImageDraw.Draw(im).polygon([(float(a),float(b)) for a,b in pts],fill=1); return np.array(im)
    def shape(s,pts,n=14): return s.poly(spl(pts,n,True))
    def stroke(s,pts,wid,t0=1,t1=1):  # 굵기가 변하는 획. 거리와 진행률도 돌려준다
        pts=np.array(pts,float); D=np.full((s.h,s.w),1e9); T=np.zeros((s.h,s.w)); N=len(pts)-1
        seg=np.r_[0,np.cumsum(np.hypot(*np.diff(pts,axis=0).T))]; tot=seg[-1] or 1; S=np.zeros((s.h,s.w))
        x0=max(0,int(pts[:,0].min()-wid-2)); x1=min(s.w,int(pts[:,0].max()+wid+3)); y0=max(0,int(pts[:,1].min()-wid-2)); y1=min(s.h,int(pts[:,1].max()+wid+3))
        if x0>=x1 or y0>=y1: return np.zeros((s.h,s.w),bool),T,S
        X=s.X[y0:y1,x0:x1]; Y=s.Y[y0:y1,x0:x1]; d_=D[y0:y1,x0:x1]; t_=T[y0:y1,x0:x1]; s_=S[y0:y1,x0:x1]
        for k in range(N):
            a,b=pts[k],pts[k+1]; v=b-a; L=v@v or 1e-9; q=np.clip(((X-a[0])*v[0]+(Y-a[1])*v[1])/L,0,1)
            ex=X-a[0]-q*v[0]; ey=Y-a[1]-q*v[1]; d=np.hypot(ex,ey); u=d<d_; d_[u]=d[u]; t_[u]=((seg[k]+q*L**.5)/tot)[u]; s_[u]=(np.sign(v[0]*ey-v[1]*ex)*d)[u]
        W=wid*np.minimum(1,np.minimum((t_+.001)/max(1e-6,1-t0) if t0<1 else 9,(1-t_+.001)/max(1e-6,1-t1) if t1<1 else 9)); m=np.zeros((s.h,s.w),bool); m[y0:y1,x0:x1]=d_<=W
        return m,T,S/max(wid,.01)
    def noise(s,x,y,seed=0):
        g=np.random.default_rng(seed).random((257,257)); xi=np.floor(x).astype(int); yi=np.floor(y).astype(int); fx=x-xi; fy=y-yi; fx=fx*fx*(3-2*fx); fy=fy*fy*(3-2*fy)
        A=lambda a,b:g[(yi+b)%256,(xi+a)%256]; return (A(0,0)*(1-fx)+A(1,0)*fx)*(1-fy)+(A(0,1)*(1-fx)+A(1,1)*fx)*fy
    def fbm(s,x,y,seed=0,o=4): return sum(s.noise(x*2**k+k*17.3,y*2**k+k*9.1,seed+k)*.5**k for k in range(o))/sum(.5**k for k in range(o))
    def normal(s,m,R,soft=1.2):  # 덩어리감: 가장자리에서 둥글게 말리는 면
        d=nd.distance_transform_edt(np.pad(m,1))[1:-1,1:-1]; q=np.clip(d/R,0,1); h=R*np.sqrt(1-(1-q)**2); h=nd.gaussian_filter(h,soft)
        gy,gx=np.gradient(h); n=np.sqrt(gx*gx+gy*gy+1); return -gx/n,-gy/n,1/n,d
    def save(s,f): Image.fromarray(np.clip(s.c,0,255).astype('uint8')).save(f)
    def clean(s,m=None):  # 외톨이 픽셀 정리
        k=(s.c[...,0]*65536+s.c[...,1]*256+s.c[...,2]).astype(np.int64); same=np.zeros_like(k)
        for a,b in ((0,1),(0,-1),(1,0),(-1,0),(1,1),(1,-1),(-1,1),(-1,-1)): same+=np.roll(k,(a,b),(0,1))==k
        o=same==0; o=o if m is None else o&m; s.c[o]=np.roll(s.c,1,1)[o]
def spl(p,n=14,closed=False):
    p=np.array(p,float); N=len(p); out=[]
    for i in range(N if closed else N-1):
        g=(lambda k:p[k%N]) if closed else (lambda k:p[min(max(k,0),N-1)]); a,b,c,d=g(i-1),g(i),g(i+1),g(i+2)
        for t in np.linspace(0,1,n,endpoint=False): out.append(.5*((2*b)+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3))
    if not closed: out.append(p[-1])
    return np.array(out)

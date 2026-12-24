# 3D 밑그림을 도트로 정리한다. 재질마다 손으로 정한 팔레트에서 색을 고른다.
import sys,json
sys.path.insert(0,'../boat-under')
from kit import *
RP=dict(stone='0b0c18 14152a 21203a 352b45 54394a 7c4f47 a8704a d49a58',road='070a16 0d1326 161f38 22304e 344766 4d6683 7b93a6 b9c9cd',warmroad='0c0a16 1c1428 34203a 58303c 8a4a3a c2733c efa957 ffdf93',
 wax='2a1a30 4c2b3e 7a4545 ad6c4c d9a064 f3cd8c fff0c2',iron='0a0a14 17141f 2a2028 4a2f2b 7a4a32 b57840 e8b869',steel='0b0f1e 1a2338 31415a 516681 7e95a8 b2c3c9 e2ecea fffdf0',
 wood='130a12 27121a 46201f 6e3626 9a5530 c8803f ecb468',gold='1c0f14 45201a 7a3f1d b56d24 e3a33a fbd773 fff6c4',vine='0a1414 10231c 19382a 2a5434 477541 749a52 b4c878',thorn='2a1518 5a2d22 98572f cf9450 f3cf87 fff3c8',
 leaf='0b1a18 12302a 1d4d38 35733f 5f9b4a 9cc463 dcea9c',shaft='160c12 2c161a 4d2820 7a4527 a96a34 d69a50 f6d38a',cord='22131a 4b2920 80502b b9823f e6b96a fbe6a8',fletch='1a0810 3a0c18 681420 9c2027 cf3a30 f06f4a ffb27a',
 chalk='1e2438 3a4358 66707c 98a09f c9cbbd f4efd6',wall='07080f 0e0f1e 19182c 2b2238 47303c 6f4636 a56a38 dc9c4a',door='0a080f 180f18 2b1a20 482a26 6f432c a06a38 d69b50')
RP['deep']=RP['arch']=RP['stone']; RP['wet']=RP['road']
class Dot(Art):
    def __init__(s,U,W,H,k,warm=True,sm=0):
        super().__init__(W,H,2); B=np.asarray(Image.open(U+'.png').convert('RGB')).astype(float); I=np.asarray(Image.open(U+'-id.png').convert('RGB')).astype(int); nm={int(a):b for a,b in json.load(open(U+'.json')).items()}
        idh=I[...,2]+251*I[...,1]; idh=np.where(np.isin(idh,list(nm)),idh,0); blk=lambda z:z.reshape(H,k,W,k,*z.shape[2:]).swapaxes(1,2).reshape(H,W,k*k,*z.shape[2:]); ib,cb=blk(idh),blk(B)
        thin=('cord','thorn','vine','chalk'); cnt=(ib[...,None]==ib[...,None,:]).sum(-1)+np.isin(ib,[a for a,b in nm.items() if b in thin])*(k*k*.12); s.ID=np.take_along_axis(ib,cnt.argmax(-1)[...,None],2)[...,0]
        w=(ib==s.ID[...,None]).astype(float); C=(cb*w[...,None]).sum(2)/w.sum(2)[...,None]; s.L=(C@np.array([.3,.55,.15]))/255; s.W=(C[...,0]-C[...,2])/255; s.cls=np.vectorize(lambda q:nm.get(q,''))(s.ID)
    def K(s,*n): return np.isin(s.cls,n)
    def med(s,z,m,r=1):
        st=[np.where(np.roll(s.ID,(a,b),(0,1))==s.ID,np.roll(z,(a,b),(0,1)),np.nan) for a in range(-r,r+1) for b in range(-r,r+1)]; return np.where(m,np.nanmedian(np.array(st),0),z)
    def fill(s,name,ramp=None,lo=1,hi=99.3,g=.85,a=0,b=None,med=1,only=None):
        m=s.K(name) if isinstance(name,str) else s.K(*name)
        if only is not None: m=m&only
        if not m.any(): return m
        R=hx(ramp or RP[name if isinstance(name,str) else name[0]]); n=len(R); L=s.med(s.L,m,med) if med else s.L; p,q=np.percentile(L[m],[lo,hi]); b=n if b is None else b
        i=a+np.clip((L-p)/(q-p+1e-6),0,.999)**g*(b-a); s.put(m,i,R); s.idx=np.floor(i); return m
    def shift(s,m,d,ramp):
        R=hx(ramp); cur=np.abs(s.c[:,:,None]-R[None,None]).sum(-1).argmin(-1); s.put(m,np.clip(cur+d,0,len(R)-1),R)
    def line(s,group,color='0a0812',lit=None):  # 바깥 윤곽. 빛 받는 위쪽은 남긴다
        g=s.K(*group); up=np.roll(g,1,0); e=g&~(up&np.roll(g,-1,0)&np.roll(g,1,1)&np.roll(g,-1,1)); t=e&~up; s.put(e&~t,0,color); return t
    def out(s,f,z=0):
        s.clean(s.cls!='sky'); s.save(f); print(f,len(np.unique(s.c.reshape(-1,3),axis=0)))
def quant(img,n):  # 원화의 색을 줄여 카드 팔레트로 묶는다
    return np.asarray(img.quantize(n,method=Image.Quantize.MEDIANCUT,dither=0).convert('RGB')).astype(float)
def candle():
    a=Dot('candle',128,96,4); X,Y=a.X,a.Y
    a.fill(('stone','deep','arch'),RP['stone'],hi=99.8,g=.72); cold=a.K('stone','deep','arch')&(a.W<.0); a.put(cold,.6+np.clip(a.L*9,0,3.9),'0a0c1a 111832 1d2a4c 2f4468 4a668a')
    a.fill('iron',g=.8); w=a.fill('wax',g=1.1); e=w&~np.roll(w,1,1); a.shift(e,-1,RP['wax']); e=w&~np.roll(w,-1,1); a.shift(e&(Y>45),-2,RP['wax'])
    ys,xs=np.where(a.K('iron')&(Y<50)&(abs(X-62)<8)); 
    wy=int(np.where(w.any(1))[0][0]); wx=int(round(np.where(w[wy+1])[0].mean())); fx,fy=wx+2,wy-3
    # 꺼져 가는 불: 옆으로 눕고, 끝이 떨어져 나간다
    for r,c in ((14,1),(8.5,2)): d=np.hypot((X-fx-2)/1.25,Y-fy+5); q=a.K('stone','deep','arch')&(d<r); a.shift(q,1,RP['stone'])
    fl=[(fx-2,fy+2),(fx-3,fy-1),(fx-1,fy-5),(fx+3,fy-9),(fx+8,fy-12),(fx+6,fy-7),(fx+5,fy-3),(fx+3,fy+2)]; m=a.shape(fl); a.put(m,0,'c9502a')
    for pts,c in (([(fx-1,fy+2),(fx-2,fy-1),(fx,fy-4),(fx+4,fy-8),(fx+4,fy-4),(fx+3,fy),(fx+2,fy+2)],'f59a34'),([(fx-1,fy+1),(fx-1,fy-1),(fx+1,fy-4),(fx+3,fy-6),(fx+3,fy-3),(fx+2,fy+1)],'ffe08a'),([(fx,fy+1),(fx,fy-1),(fx+1,fy-3),(fx+2,fy-1),(fx+1,fy+1)],'fffbe6')): a.put(a.shape(pts),0,c)
    a.put((X==fx)&(Y>=fy+1)&(Y<=fy+3),0,'2a1420')
    for x,y,c in ((fx+10,fy-14,'f59a34'),(fx+11,fy-14,'c9502a'),(fx+13,fy-17,'c9502a'),(fx+15,fy-21,'8a3a38')): a.put((X==x)&(Y==y),0,c)
    for pts,c in ((spl([(fx+9,fy-14),(fx+15,fy-19),(fx+13,fy-26),(fx+20,fy-32),(fx+18,fy-40),(fx+25,fy-48)],14),'6d6a86'),(spl([(fx+12,fy-18),(fx+17,fy-22),(fx+16,fy-28),(fx+23,fy-35),(fx+22,fy-44)],14),'4a4a6c')): m,t,_=a.stroke(pts,1.15,.3,.6); a.put(m&~((X+2*Y)%5==0),0,c)
    a.out('d-candle.png')
def sprout():
    a=Dot('sprout',128,96,4); X,Y=a.X,a.Y; F=Image.open('../../../../assets/melee/finisher-cinematic-v1/liv.webp').convert('RGB').crop((322,150,450,246)); none=a.cls==''
    l=np.asarray(F).astype(float)@np.array([.3,.55,.15])/255; g=np.exp(-((X-64)/44)**2-((Y-44)/40)**2); a.put(none,np.clip(l,0,.6)*5+g*3.6,'071015 0b1a1e 112a29 1a3d36 285545 3f7157 639070 98b58c')
    a.fill('stone','0a0f16 131c26 1f2d36 304349 48605d 6b8472 9dae88 d6d8ac',g=.75,hi=99.5); a.fill('vine',g=.85,lo=2,hi=98.5); a.fill('thorn',g=.9,lo=3,hi=97)
    v=a.K('vine','thorn'); nb=np.roll(v,1,0)&np.roll(v,-1,0)&np.roll(v,1,1)&np.roll(v,-1,1); e=v&~nb; lit=e&(a.L>np.percentile(a.L[v],62)); a.put(e&~lit,0,'0a1016'); a.shift(lit&a.K('vine'),1,RP['vine']); a.shift(lit&a.K('thorn'),1,RP['thorn'])
    a.out('d-barb.png')
def hero():
    from PIL import ImageFilter
    F=Image.open('../../../../assets/melee/finisher-cinematic-v1/hero.webp').convert('RGB')
    def half(box,f,n=56,dim=None):  # 원화 두 칸을 한 칸으로. 줄인 뒤 윤곽을 다시 세운다
        z=F.crop(box).resize((128,96),Image.BOX).filter(ImageFilter.UnsharpMask(.8,95,0)); a=Art(128,96); a.c=quant(z,n); a.save(f)
    half((210,262,466,454),'d-lunge.png'); half((128,8,384,200),'d-focus.png')
def arrows(W=640,H=440,night=False):
    DUSK='070a16 0d1326 161f38 22304e 344766 4d6683 7b93a6 b9c9cd' if night else '0d0b19 171427 262039 3a2f4d 554460 7b6176 ab8a8c dcbfa8'
    a=Dot('arrows',W,H,2); X,Y=a.X,a.Y; B=Image.open('../../../../assets/melee/bg-gate'+('' if night else '-sunset')+'.webp').convert('RGB'); sky=a.cls==''; S=np.asarray(B).astype(float)[(0 if night else 8):(150 if night else 158)]; S=np.concatenate([S[:,130:0:-1],S,S[:,-2:-160:-1]],1)[:,-20+20:640]; hh=int(np.where(sky.any(1))[0].max())+1; 
    base=np.zeros((H,W,3)); base[:150]=S; a.c[sky]=base[sky]
    wl=a.K('wall','stone','back'); a.fill(('wall','back'),g=.62,hi=99.6); cold=wl&(a.L<.10)&(a.W<.06); a.put(cold,.4+np.clip(a.L*34,0,3.5),'070a16 0d1326 15203a 1f2f4c' if night else '0d0a18 171226 241b36 382a48'); a.fill('door',g=.75); a.fill('iron',g=.8)
    rd=a.K('road','wet'); L=a.med(a.L,rd,1); q=np.percentile(L[rd],[1,99.4]); n=np.clip((L-q[0])/(q[1]-q[0]),0,.999); a.put(rd,np.minimum(n**.78*7.4,np.where(Y>300,5.2-(Y-300)/70,7.9)),DUSK); wm=rd&(a.W>.045); a.put(wm,.8+n**.62*7.1,RP['warmroad']); a.put(a.K('wet')&(L<.05),0,DUSK)
    a.fill('chalk',g=.8)
    for k in ('shaft','steel','cord','fletch'): a.fill(k,g=.9,lo=2,hi=98.5)
    big=Y>int(H*.5); g=a.K('shaft','steel','cord','fletch'); up=np.roll(g,1,0); e=g&~(up&np.roll(g,-1,0)&np.roll(g,1,1)&np.roll(g,-1,1)); a.put(e&~up&~a.K('cord'),6,RP['steel']) if 0 else None; a.put(e&up&big,0,'080812')
    lit=e&~up&big; a.shift(lit&a.K('steel'),2,RP['steel']); a.shift(lit&a.K('shaft'),2,RP['shaft'])
    J=json.load(open('head.json')); O,U_,V_=[np.array(J[k]) for k in 'oxy']; U_=U_-O; V_=V_-O; M=np.linalg.inv(np.array([U_,V_]).T); u=M[0,0]*(X+.5-O[0])+M[0,1]*(Y+.5-O[1]); v=M[1,0]*(X+.5-O[0])+M[1,1]*(Y+.5-O[1])
    G=["............................",
"............#.........#......",
".######.....#.........#.##...",
"............#......#..###....",
"............#......#..#......",
"........#########..########..",
"............#.......#.#......",
"............#......#..#..#...",
"............#.....#...#.#....",
"#########...#........##......",
"............#......##........",
"............................"]; gw,gh=28.,12.; gi=np.clip(np.floor(u*gw).astype(int),-1,28); gj=np.clip(np.floor(v*gh).astype(int),-1,12)
    g_=np.zeros((H,W),bool); st_=a.K('steel')
    for q in range(H):
        for p in range(W):
            if st_[q,p] and 0<=gi[q,p]<28 and 0<=gj[q,p]<12 and G[gj[q,p]][gi[q,p]]=='#': g_[q,p]=True
    g_&=st_; a.shift(np.roll(g_,(1,1),(0,1))&st_&~g_,2,RP['steel']); a.put(g_,0,'0d1120')
    print('flames',J['flames'])
    a.out('d-arrows-night.png' if night else 'd-arrows.png'); np.save('arrows-steel.npy',a.K('steel'))
def marks(W=640,H=440,night=False):
    a=Dot('marks',W,H,2); X,Y=a.X,a.Y; w=a.K('wall'); L=a.med(a.L,w,1); p,q=np.percentile(L[w],[2,99.3]); n=np.clip((L-p)/(q-p),0,.999); COLD='080b18 101830 1a2644 263857 38506e 527088 7a96a4 aebfc0' if night else '0e0c1a 191628 27213a 383049 4d4259 685869 8a7480 b59a96'; WARM='150e1a 27182a 40263a 603a42 8b5444 b9763f e3a24f ffd58c'
    a.put(w,n**.80*7.99,COLD); a.put(w&(a.W>.05),np.minimum(n**.80*7.99,6.6),WARM); a.put(a.K('back'),0,'08070f')
    def hand(x,y,s,rot,seed,flip=1):  # 마른 핏자국 손바닥
        g=np.random.default_rng(seed); c,q_=np.cos(rot),np.sin(rot); T=lambda u,v:(x+s*(u*flip*c-v*q_),y+s*(u*flip*q_+v*c)); m=a.shape([T(*p_) for p_ in ((-6,1),(-6.4,8),(-3,13),(3,13),(6.2,8),(6,0),(0,-2))],8)
        for u0,v0,u1,v1,r in ((-5,0,-7,-11,1.7),(-1.8,-2,-2.6,-15,1.8),(1.8,-2,2,-15.5,1.8),(5,0,6.4,-12,1.6),(5.6,7,12.5,1.5,1.8)): m|=a.stroke([T(u0,v0),T((u0+u1)/2,(v0+v1)/2),T(u1,v1)],r*s)[0]
        nz=a.fbm(X/2.2,Y/2.2,seed,3); m&=w&(nz>.33); R_='2a0d18 4a1420 74202a a03630 c65a42'; a.put(m,.9+n*4.4+(nz-.5)*2.4,R_)
        for _ in range(3):
            u=g.uniform(-5,5); m2,_,_=a.stroke([T(u,10),T(u+.4,16+g.uniform(2,14))],.8,.2,.4); a.put(m2&w&(nz>.42),1+n*2.5,R_)
    for q in ((250,300,1.5,-.12,3,1),(206,322,1.2,.2,4,-1),(405,330,1.3,.18,6,1),(330,318,1.35,-.3,7,-1),(120,300,1.3,.1,8,1),(520,312,1.4,-.15,9,-1),(60,330,1.2,.25,10,1),(588,342,1.1,.1,11,1)): hand(q[0],q[1],q[2]*1.45,*q[3:])
    a.fill('chalk',g=.7,a=2); a.put(a.K('nick','hole'),0,'09070f'); nk=a.K('nick'); a.shift(np.roll(nk,1,1)&w&~nk,2,WARM)
    for k in ('shaft','steel','cord','fletch'): a.fill(k,g=.9,lo=2,hi=98.5)
    g=a.K('shaft','steel','cord','fletch'); up=np.roll(g,1,0); e=g&~(up&np.roll(g,-1,0)); a.put(e&up,0,'080812'); a.shift(e&~up&a.K('shaft'),1,RP['shaft']); a.out('d-marks-night.png' if night else 'd-marks.png')
if __name__=="__main__":
  for f in sys.argv[1:]: globals()[f.split(':')[0]](**({'night':True} if f.endswith(':night') else {}))

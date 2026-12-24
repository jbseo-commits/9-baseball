import sys; sys.path[:0]=['../cards','../boat-under']
from dot import *
import shutil
W,H=640,500
COLD='07081a 0d1126 151c36 1f2a48 2d3b5c 415273 5f7190 8a9ab0'; WARM='150e1a 27182a 40263a 603a42 8b5444 b9763f e3a24f ffd58c'
def paint(src):
    shutil.copy(src,'L.png'); shutil.copy('listen-id.png','L-id.png'); shutil.copy('listen.json','L.json'); a=Dot('L',W,H,2); X,Y=a.X,a.Y; return a
RP['knocker']=RP['gold']
def ramp(a,ref):  # 여러 장이 같은 기준으로 물든다
    s=a.K('stone'); L=a.med(a.L,s,1); n=np.clip((L-ref['s'][0])/(ref['s'][1]-ref['s'][0]),0,.999); a.put(s,n**.72*7.9,COLD); a.put(s&(a.W>.03),n**.62*7.99,WARM)
    for k,g in (('wood',.80),('iron',.8),('gold',.85),('knocker',.85)):
        m=a.K(k)
        if not m.any(): continue
        n=np.clip((a.med(a.L,m,1)-ref[k][0])/(ref[k][1]-ref[k][0]),0,.999); a.put(m,n**g*(len(hx(RP[k]))-.01),RP[k])
    a.put(a.K('hot'),0,'ffe6a4'); h=a.K('hot'); a.put(h&~np.roll(h,1,1),0,'ffc264'); a.put(a.cls=='',0,'07081a'); fg=a.K('gold','knocker'); up=np.roll(fg,1,0); e=fg&~(up&np.roll(fg,-1,0)&np.roll(fg,1,1)&np.roll(fg,-1,1)); a.put(e&(a.L<.35),0,'160c14')
b=paint('listen-c.png'); ref={k:np.percentile(b.L[b.K(n)],q) for k,n,q in (('s','stone',[1,99.6]),('wood','wood',[1,99]),('iron','iron',[2,99]),('gold','gold',[2,98]),('knocker','knocker',[2,98]))}; ramp(b,ref); b.c[362:466,333:354]=b.c[258:362,333:354]; b.clean(); base=b.c.copy(); J=json.load(open('listen-at.json')); rx,ry=[int(round(v)) for v in J['ring']]; bx=(rx-30,ry-12,rx+30,ry+52)
# 고리만 떼어 낸다. 뒤에는 고리를 숨기고 찍은 문을 깔고, 아래로 갈수록 크게 기울여 흔든다
ringm=b.K('knocker')|((np.abs(b.c-np.array([22,12,20])).sum(-1)==0)&nd.binary_dilation(b.K('knocker')))
B=np.asarray(Image.open('listen-c.png').convert('RGB')).astype(float).copy(); N=np.asarray(Image.open('listen-n.png').convert('RGBA')).astype(float); on=N[...,3]>0; B[on]=N[...,:3][on]; Image.fromarray(B.astype('uint8')).save('listen-bare.png')
I=np.asarray(Image.open('listen-id.png').convert('RGB')).astype(int).copy(); nm={int(k):v for k,v in json.load(open('listen.json')).items()}; idh=I[...,2]+251*I[...,1]; kid=[k for k,v in nm.items() if v=='knocker'][0]; hole=idh==kid; dist,(iy,ix)=nd.distance_transform_edt(hole,return_indices=True); I[hole]=I[iy[hole],ix[hole]]; Image.fromarray(I.astype('uint8')).save('listen-bare-id.png')
shutil.copy('listen-bare.png','M.png'); shutil.copy('listen-bare-id.png','M-id.png'); shutil.copy('listen.json','M.json'); c_=Dot('M',W,H,2); ramp(c_,ref); c_.clean(); bare=base.copy(); near=nd.binary_dilation(ringm,iterations=3); bare[near]=c_.c[near]
ys,xs=np.where(ringm); bx=(int(xs.min())-5,int(ys.min())-1,int(xs.max())+6,int(ys.max())+3); cels=[]
for A in (0,3.2,-2.4,1.6,-.9):
    o=bare.copy(); hgt=ys.max()-ys.min()
    for y,x in zip(ys,xs): t=(y-ys.min())/hgt; o[y+(1 if A>3 and t>.5 else 0),x+int(round(A*t))]=base[y,x]
    if A>3:  # 아래로 한 칸 늘어난 자리를 메운다
        yy=int(ys.min()+hgt*.5)+1; o[yy]=np.where(ringm[yy-1][:,None],o[yy-1],o[yy])
    cels.append(o[bx[1]:bx[3],bx[0]:bx[2]])
hero=np.load('hero-sprite.npz'); hw=hero['alpha'].shape
sheet=np.zeros((H+2+cels[0].shape[0]+3,W+2+hw[1]+2,4),np.uint8); fr={}
def put(n,x,y,c,al=None,k=1): h,w=c.shape[:2]; al=np.ones((h,w),bool) if al is None else al; sheet[y:y+h,x:x+w]=np.dstack([np.maximum(c,1)*al[...,None],al*255]).astype(np.uint8); fr.setdefault(n,[x,y,w,h,k])
put('door',1,1,base); put('hero',W+3,1,hero['c'].astype(float),hero['alpha']); w=bx[2]-bx[0]
for k,c in enumerate(cels): put('ring',1+k*(w+2),H+3,c,None,5)
D='../../../../assets/melee/prologue/listening-door'; Image.fromarray(sheet).save(D+'.png',optimize=True); json.dump({'width':sheet.shape[1],'height':sheet.shape[0],'frames':fr,'at':{'ring':[bx[0],bx[1]]},'handle':[rx,ry+30]},open(D+'.json','w'),indent=2); import os; print(os.path.getsize(D+'.png'),fr,rx,ry,len(np.unique(sheet.reshape(-1,4),axis=0)))
o=Image.new('RGB',(1280,1000)); im=Image.fromarray(base.astype('uint8')); hs=Image.open('hero-sprite.png'); im.paste(hs,(92,230),hs); im.resize((1280,1000),0).save('u.png'); o=Image.new('RGB',(1300,300)); [o.paste(Image.fromarray(np.uint8(c)).resize((c.shape[1]*2,c.shape[0]*2),0),(i*250,0)) for i,c in enumerate(cels)]; o.save('u2.png')

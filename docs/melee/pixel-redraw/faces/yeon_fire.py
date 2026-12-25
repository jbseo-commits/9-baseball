"""모닥불 곁의 연 서른 장. 서 있는 연(yeon-exit)과 같은 배율이다. 웅크려 손을 내민 원화를 쓰고, 팔만 어깨에서 돌린다. 지도는 원화에서 들고 있던 그 지도다."""
from yeon_bust import *
Q=.132; OX,OY,N=480,220,480
at=lambda x,y,ox=0,oy=0:(x-OX+ox,y-OY+oy)
def poly(p,ox=0,oy=0):
    im=Image.new('L',(N,N)); ImageDraw.Draw(im).polygon([at(x,y,ox,oy) for x,y in p],fill=255); return np.array(im)>0
full=np.array(P.crop((OX,OY,OX+N,OY+N))).astype(float); high=np.array(P.crop((OX+1180,OY-205,OX+1180+N,OY-205+N))).astype(float)
ARM=[(486,440),(512,414),(560,412),(604,420),(640,410),(668,424),(692,440),(697,462),(682,478),(640,483),(600,478),(560,480),(516,478),(486,466)]
HAND=[(1704,222),(1740,216),(1800,210),(1840,212),(1866,226),(1874,250),(1862,268),(1820,274),(1780,268),(1752,266),(1738,258),(1716,264),(1704,258)]
MAP=[(1636,244),(1706,228),(1740,214),(1800,210),(1840,212),(1866,226),(1874,250),(1862,268),(1820,274),(1778,268),(1772,318),(1690,336),(1678,350),(1640,262)]
def cut(a,m): o=a.copy(); o[~m]=0; return o
arms=dict(open=cut(full,poly(ARM)),pinch=cut(high,poly(HAND,-1180,205)),map=cut(high,poly(MAP,-1180,205)))
body=full.copy(); body[poly(ARM)&(np.mgrid[:N,:N][1]+OX<642)]=0; body[poly([(480,400),(600,400),(612,480),(480,480)])]=0
PIV=at(682,450)
def pose(kind,deg,dx): return np.array(Image.fromarray(arms[kind].astype('uint8'),'RGBA').rotate(deg,Image.BICUBIC,center=PIV,translate=(dx,0))).astype(float)
_q=np.array(P.convert('RGB').quantize(34,method=Image.Quantize.MAXCOVERAGE,kmeans=4).getpalette()[:34*3]).reshape(-1,3)
_p=np.vstack([_q,[[238,226,202],[216,202,176],[186,170,146],[150,134,114],[246,204,178],[228,172,146]]]).astype('uint8')
SRC=Image.new('P',(1,1)); SRC.putpalette(np.resize(_p,(256,3)).ravel().tolist())
def small(o,w=112,h=96,x0=-52,y0=0):  # 칸 왼쪽 위에 오는 원화의 자리
    c=Image.new('RGBA',(round(w/Q),round(h/Q))); c.alpha_composite(Image.fromarray(o.clip(0,255).astype('uint8'),'RGBA'),(-x0,-y0)); a=np.array(c).astype(float); al=a[...,3:]/255
    s=np.array(Image.fromarray(np.concatenate([a[...,:3]*al,al*255],-1).clip(0,255).astype('uint8'),'RGBA').resize((w,h),Image.LANCZOS)).astype(float); A=s[...,3]; rgb=(s[...,:3]/np.maximum(A,1)[...,None]*255).clip(0,255); rgb=((rgb-88)*1.10+92).clip(0,255)
    q=np.array(Image.fromarray(rgb.astype('uint8')).quantize(palette=SRC,dither=0).convert('RGB')); m=A>127; e=m&~nd.binary_erosion(m,border_value=1); q[e]=(27,22,24); q[~m]=0; return np.dstack([q,m*255]).astype('uint8')
def tip(x,y,deg,dx):  # 돌린 뒤 손끝이 오는 칸
    r=np.radians(-deg); x,y=at(x,y); u,v=x-PIV[0],y-PIV[1]; return ((u*np.cos(r)-v*np.sin(r)+PIV[0]+dx+52)*Q,(u*np.sin(r)+v*np.cos(r)+PIV[1])*Q)
SWING=dict(brow=('pinch',(34,16,-4,-22,-34,-30)),cloth=('pinch',(12,18,26,34,40,38)),palm=('open',(32,22,10,0,-8,-6)),wick=('pinch',(30,22,13,4,-5,-3)),route=('map',(34,24,15,8,2,4)))
REACH=(4,1,-3,-7,-10,-8)
def lantern(): return np.array(Image.open(R/'gate-passage.png').convert('RGBA').crop((123,2,145,42)).resize((9,17),Image.BOX).quantize(8,method=Image.Quantize.FASTOCTREE).convert('RGBA'))
def cloth(k):
    c=[(140,176,182),(92,130,142),(62,94,110),(40,62,80)]; im=Image.new('RGBA',(22,30)); g=ImageDraw.Draw(im); s=(1,3,4,2,1,0)[k]; L=(15,17,19,21,23,23)[k]
    p=[(7,0),(13,0),(16+s//2,8),(14+s,L),(9+s,L-3),(4+s//2,L+1),(2,9)]; g.polygon(p,fill=(*c[1],255),outline=(27,22,24,255)); g.polygon([(8,2),(11,2),(9+s//2,L-4),(5+s//2,L-2),(4,9)],fill=(*c[0],255)); g.line([(12,2),(13+s//2,9),(12+s,L-3)],fill=(*c[2],255),width=2); return np.array(im.resize((14,19),Image.NEAREST))
def put(c,a,x,y):
    x,y=round(x),round(y); h,w=a.shape[:2]
    for j in range(h):
        for i in range(w):
            if a[j,i,3]>127 and 0<=y+j<c.shape[0] and 0<=x+i<c.shape[1]: c[y+j,x+i]=(*a[j,i,:3],255)
if __name__=='__main__':
    spec=json.loads((R/'yeon-by-fire.json').read_text()); W_,H_=spec['cell']; sheet=np.zeros((H_*5,W_*6,4),'uint8'); wrists={}
    for r,act in enumerate(spec['actions']):
        kind,degs=SWING[act]; wrists[act]=[]
        for k,deg in enumerate(degs):
            dx=REACH[k]; o=body.copy(); lean=(0,0,1,2,3,3)[k]; up=o.copy(); arm=pose(kind,deg,dx); paste(o,arm); c=small(o)
            hx,hy=tip(*((545,455) if kind!='open' else (575,450)),deg,dx); wrists[act].append([round(hx),round(hy)])
            if act=='wick': hand=c.copy(); put(c,lantern(),hx-5,hy); 
            if act=='cloth': put(c,cloth(k),hx-6,hy)
            low=np.where(c[...,3].any(1))[0].max(); c=np.roll(c,93-low,0); sheet[r*H_:(r+1)*H_,k*W_:(k+1)*W_]=c
    m=sheet[...,3]>0; q=Image.fromarray(sheet[...,:3]).quantize(48,method=Image.Quantize.MAXCOVERAGE,kmeans=4,dither=0).convert('RGB'); s=np.dstack([np.array(q),m*255]).astype('uint8'); s[~m]=0
    Image.fromarray(s,'RGBA').save(R/'yeon-by-fire.png',optimize=True); spec['wrists']=wrists; (R/'yeon-by-fire.json').write_text(json.dumps(spec,indent=2)+'\n'); print(len(np.unique(s[m][:,:3],axis=0)))

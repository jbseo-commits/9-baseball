import sys; sys.path[:0]=['../cards','../boat-under']
# 전신 초상에서 무기를 쥔 팔을 떼어 정확히 90도 돌린다. 도트는 한 칸도 다시 찍지 않는다
from kit import *
P='../../../../assets/melee/portraits/'; W=H=640
def load(n): return np.asarray(Image.open(P+n+'.webp').convert('RGBA')).astype(int).copy()
def poly(*pts): im=Image.new('1',(W,H)); ImageDraw.Draw(im).polygon(list(pts),fill=1); return np.array(im)
def finish(c,m,name,at):  # 90도 돌리고 무기 끝(at)을 기준점으로 적는다
    dark=nd.binary_dilation(m)&~m; c=c[...,:3].copy(); c[dark]=(14,10,22); a=m|dark
    R=np.rot90(c); A=np.rot90(a); tx,ty=at[1],W-1-at[0]; ys,xs=np.where(A); x0,y0,x1,y1=xs.min(),ys.min(),xs.max()+1,ys.max()+1
    x0=max(x0,tx-160); y0=max(y0,ty-140); y1=min(y1,ty+76); o=np.dstack([R,A*255])[y0:y1,x0:x1].astype('uint8'); Image.fromarray(o).save(name+'.png'); print(name,o.shape,'tip',tx-x0,ty-y0); return tx-x0,ty-y0
h=load('hero'); al=h[...,3]>127
fore=poly((300,232),(312,226),(322,228),(340,225),(353,231),(362,240),(372,247),(386,255),(398,263),(403,267),(409,261),(417,260),(426,264),(432,271),(432,279),(426,288),(419,298),(411,298),(409,293),(400,303),(400,313),(397,321),(388,325),(380,321),(378,311),(383,304),(391,302),(396,296),(402,288),(396,287),(386,287),(376,281),(364,278),(350,272),(335,269),(324,265),(316,258),(300,250))
rear=poly((396,243),(404,241),(415,241),(421,236),(427,228),(433,223),(441,224),(441,220),(434,213),(434,209),(438,207),(444,209),(452,214),(520,122),(548,92),(570,110),(505,178),(470,222),(471,232),(473,240),(468,242),(460,238),(458,246),(455,254),(447,260),(438,265),(431,270),(424,266),(418,260),(410,262),(398,262),(396,255))
m=(fore|rear)&al; c=h.copy()
# 몸에 가렸던 뒤쪽 팔목은 보이는 갑옷 띠를 아래로 이어 채운다
src=(slice(243,262),slice(397,411)); blk=h[src]; bm=al[src]
for k in range(1,3):
    x=397-14*k; y=243+3*k; put=np.zeros((H,W),bool); put[y:y+19,x:x+14]=bm; put&=~m; c[y:y+19,x:x+14][put[y:y+19,x:x+14]]=blk[put[y:y+19,x:x+14]]*[.72,.72,.80,1]; m|=put
hp=finish(c,m,'arm-hero',(388,322))
l=load('liv'); al=l[...,3]>127
arm=poly((199,196),(236,196),(238,240),(252,247),(256,258),(252,276),(244,285),(243,299),(238,306),(240,316),(242,322),(243,328),(252,326),(259,331),(264,338),(269,348),(266,356),(258,359),(246,364),(238,368),(232,362),(226,357),(222,352),(214,346),(209,349),(204,338),(207,326),(203,318),(206,306),(199,298),(202,284),(205,276),(204,262),(199,256))
Y,X=np.mgrid[0:H,0:W].astype(float)
def band(p,q,r):  # 자루: 두 점을 잇는 띠
    p,q=np.array(p,float),np.array(q,float); v=q-p; t=((X-p[0])*v[0]+(Y-p[1])*v[1])/(v@v); return (t>=0)&(t<=1)&(np.abs((X-p[0])*v[1]-(Y-p[1])*v[0])/np.hypot(*v)<=r)
green=(l[...,1]>l[...,0]*1.02)&(l[...,:3].sum(-1)>70)
upper=band((262,337),(430,214),6.6); nearh=band((190,387),(232,357),6.6)
c=l.copy(); c[green&arm]=(38,26,36,255); m=(arm|((upper|nearh)&~green))&al
tip=poly((55,478),(60,469),(72,460),(78,457),(86,459),(89,467),(84,474),(77,479),(68,487),(56,485)); end=(tip|band((80,467),(128,433),6.6))&al&~green
dx,dy=100,-71; roll=lambda z:np.roll(z,(dy,dx),(0,1)); e2=roll(end); put=e2&~m; c[put]=roll(l)[put]; m|=put; m=nd.binary_opening(m,iterations=1)|(m&arm)
lp=finish(c,m,'arm-liv',(161,411))

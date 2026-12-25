"""여는 이야기의 손들. 손과 팔은 연의 원화(source/yeon-poses.png)에 그려진 것을 그대로 쓰고 옷 색만 바꾼다.

baker: 빵을 내미는 어머니. sentry: 받으려는 문지기. wake: 빗속에서 쥐었다 펴 보는 내 손. 얼굴도 몸도 그리지 않는다.
bronze: 종은 bell-answer.png의 종을 줄인다. 빵, 돌벽, 디딤돌 칸은 건드리지 않는다."""
from endings import *
SHEET=R/'bread-at-gate.png'; J=json.loads((R/'bread-at-gate.json').read_text())
WOOL='2a1019 47202a 6b2f35 8e4640 b06a52 cf9672'; CUFF='4a3a34 7d6655 b39a7c e0cba4 f6e8c8'; IRON='171b24 2b3440 465463 6c7d8b 9aabb4 cfdadc'; TRIM='3a2417 6b4220 a06a2c d79c48 f2cf82'; GLOVE='24161a 432a27 633f33 855944 a97a5b cba07a'; SKIN='6d3a34 a86854 cf9474 e8b592 f6d2b0'
FIST=[(730,464),(752,460),(792,462),(832,454),(836,502),(796,502),(764,512),(738,500)]
def dress_arm(kind):
    a=arms['open'].copy(); r,g,b=a[...,0],a[...,1],a[...,2]; L=a[...,:3]@[.3,.59,.11]; on=(a[...,3]>127)&(L>40); X=np.mgrid[:N,:N][1]+OX
    cape=on&(r>b*1.5)&(X>622); band=on&(X>577)&(X<=599); cuff=on&(X>599)&(X<=620); hand=on&(X<=577); sleeve=on&(X>620)&~cape
    for m,c,lo,hi in ((sleeve,WOOL if kind=='baker' else IRON,44,122),(cape,WOOL if kind=='baker' else IRON,60,300),(band,WOOL if kind=='baker' else TRIM,30,120),(cuff,CUFF if kind=='baker' else TRIM,60,225),(hand,SKIN if kind=='baker' else GLOVE,90,232)): a[m,:3]=ramp((L-lo)/(hi-lo),c)[m]
    if kind=='sentry':  # 팔을 두른 쇠띠
        for x0 in (626,652,678):
            m=sleeve&(np.abs(X-x0-(np.mgrid[:N,:N][0]-230)*.16)<2.2); a[m,:3]=np.array((23,27,36))
            m=sleeve&(np.abs(X-x0-4-(np.mgrid[:N,:N][0]-230)*.16)<1.6); a[m,:3]=ramp((L-20)/90,IRON)[m]
    return a
def thin(q,kind):
    Yq,Xq=np.mgrid[:q.shape[0],:q.shape[1]]; hand=Xq>92 if kind=='baker' else Xq<92 if kind=='sentry' else Xq<577-OX
    lit=(q[...,3]>127)&(q[...,:3].max(-1)>np.where(hand,{None:34,'baker':126,'sentry':62}[kind],52)); lab,k=nd.label(lit); z=nd.sum(lit,lab,range(1,k+1)); lit=np.isin(lab,1+np.where(z>25)[0]); pad=np.pad(lit,9,mode='edge')
    near,wide=(nd.binary_closing(pad,iterations=i)[9:-9,9:-9] for i in (3 if kind is None else 2,8))
    m=nd.binary_dilation(np.where(hand,near,wide))&(q[...,3]>127); lab,k=nd.label(m); return lab==1+int(np.argmax(nd.sum(m,lab,range(1,k+1))))
def arm_cell(kind,deg):
    a=np.array(Image.fromarray(dress_arm(kind).clip(0,255).astype('uint8'),'RGBA').rotate(deg,Image.BICUBIC,center=PIV)); c=Image.new('RGBA',(180,100)); im=Image.fromarray(a,'RGBA')
    c.paste(im.crop((0,0,217,N)).crop((6,190,186,290))); q=np.array(c); q=q[:,::-1] if kind=='baker' else q; m=thin(q,kind); q[...,3]=m*255; q[~m]=0  # 원화의 굵은 테두리는 한 칸만 남긴다
    e=m&~nd.binary_erosion(m,border_value=1); q[e]=(24,17,24,255)
    if kind=='sentry': q=np.pad(q,((0,11),(0,8),(0,0)),mode='edge')[11:,8:]; q[-11:]=0  # 손끝이 빵 밑에 먼저 닿는 자리
    return q
fist=np.zeros_like(full); _m=poly(FIST); fist[_m]=full[_m]
CLOTH='15161f 23262f 363b45 4d545e 68717a 8b949a'; WORN='1c1519 33262a 4b393b 654e4c 826862 a38a80'
def mine(kind):  # 내 손. 아직 아무도 고르지 않았으니 얼굴도 몸도, 누구의 옷인지도 보이지 않는다
    a=arms['open'].copy()
    if kind!='open':  # 쥔 손은 무릎에 얹혀 있던 손이다. 손목 아래는 그대로 둔다
        a[:, :578-OX]=0; hand=np.roll(fist,(-26,-216),(0,1)); m=hand[...,3]>127; hand[~m]=0; hand[:,586-OX:]=0
        if kind=='half': hand=np.array(Image.fromarray(hand.clip(0,255).astype('uint8'),'RGBA').rotate(-16,Image.BICUBIC,center=(580-OX,452-OY))).astype(float)
        a=paste(hand.copy(),a)
    r,b=a[...,0],a[...,2]; L=a[...,:3]@[.3,.59,.11]; on=(a[...,3]>127)&(L>40); X=np.mgrid[:N,:N][1]+OX; hand=on&(X<=577)
    for m,c,lo,hi in ((on&(X>620),CLOTH,44,150),(on&(X>577)&(X<=599),WORN,30,130),(on&(X>599)&(X<=620),CLOTH,40,225),(hand,WORN,132,238)): a[m,:3]=ramp((L-lo)/(hi-lo),c)[m]
    return a
ZOOM,LEAN=1.5,-62
def wake_cell(kind,deg,dy=0):  # 화면 아래에서 비스듬히 올라와 빗물을 받는 손. 소매는 칸 아래로 나간다
    a=mine(kind).clip(0,255).astype('uint8'); m=thin(a,None); a[~m]=0; a[...,3]=m*255; f=a.astype(float); f[...,:3]*=f[...,3:]/255; t=np.radians(-(LEAN+deg)); c,s_=np.cos(t),np.sin(t); px,py=540-OX,450-OY  # 손바닥 가운데가 칸의 (70,62)
    M=(c/ZOOM,s_/ZOOM,px-(c*70+s_*(62+dy))/ZOOM,-s_/ZOOM,c/ZOOM,py-(-s_*70+c*(62+dy))/ZOOM); K=4
    z=np.array(Image.fromarray(f.astype('uint8'),'RGBA').transform((164*K,152*K),Image.AFFINE,(M[0]/K,M[1]/K,M[2],M[3]/K,M[4]/K,M[5]),Image.BICUBIC)).astype(float).reshape(152,K,164,K,4).mean((1,3)); A_=z[...,3]
    q=np.dstack([(z[...,:3]/np.maximum(A_,1)[...,None]*255).clip(0,255),(A_>127)*255]).astype('uint8'); m=A_>127; q[~m]=0; e=m&~nd.binary_erosion(m,border_value=1); q[e]=(20,17,24,255); return q
def cells():
    out={f'baker{i}':arm_cell('baker',d) for i,d in enumerate((-4,-2,0,1))}|{f'sentry{i}':arm_cell('sentry',d) for i,d in enumerate((5,3,1,0))}
    out|={f'wake{i}':wake_cell(*p) for i,p in enumerate((('open',0),('open',3),('open',6),('half',4),('half',0),('fist',2),('fist',-2,3)))}
    b=Image.open(R/'bell-answer.png').convert('RGBA').crop((0,0,164,180)); b=np.array(b); y,x=np.nonzero(b[...,3]>127); b=Image.fromarray(b[y.min():y.max()+1,x.min():x.max()+1]); k=min(104/b.width,112/b.height); w,h=round(b.width*k),round(b.height*k)
    b=np.array(b.resize((w,h),Image.LANCZOS)); m=b[...,3]>127; b[...,3]=m*255; b[~m]=0; b[m&~nd.binary_erosion(m,border_value=1)]=(24,17,24,255); c=np.zeros((112,104,4),'uint8'); c[112-h:,(104-w)//2:(104-w)//2+w]=b; out['bronze']=c
    for n,a in out.items():
        m=a[...,3]>0; q=np.array(Image.fromarray(a[...,:3]).quantize(15 if n[:4]=='wake' else 40,method=Image.Quantize.MAXCOVERAGE,kmeans=4,dither=0).convert('RGB')); q[~m]=0; out[n]=np.dstack([q,m*255]).astype('uint8')
    return out
if __name__=='__main__':
    s=np.array(Image.open(SHEET).convert('RGBA'))
    for n,a in cells().items(): x,y,w,h=J[n]; assert a.shape[:2]==(h,w),(n,a.shape); s[y:y+h,x:x+w]=a
    Image.fromarray(s,'RGBA').save(sys.argv[1] if len(sys.argv)>1 else SHEET,optimize=True)

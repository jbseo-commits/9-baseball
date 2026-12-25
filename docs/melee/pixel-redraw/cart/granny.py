"""수레 안의 할머니: 웃는 옆얼굴 원화에 흰 쪽머리, 뜨개 숄, 감은 눈과 주름을 입힌다."""
from people import *
P=Image.open(R/'yeon-poses.png').convert('RGBA'); W=300; H=250
YY,XX=np.mgrid[:H,:W].astype(float)
RAMP.update(silver=hx('4a4450 6e6672 938b92 b7afb0 d8d1ca f1ebdf'), shawl=hx('2a1626 44233a 633450 82496a a26a84 c39aa6'), dress=hx('221a26 34283a 4a3a50 62506a'))
def poly2(*pts):
    im=Image.new('L',(W*3,H*3)); ImageDraw.Draw(im).polygon([(x*3,y*3) for x,y in pts],fill=255); return np.array(im.resize((W,H),Image.BOX))>127
def curve(pts,r):
    im=Image.new('L',(W*3,H*3)); ImageDraw.Draw(im).line([(x*3,y*3) for x,y in pts],fill=255,width=round(r*3),joint='curve'); return np.array(im.resize((W,H),Image.BOX))>110
def bust():
    s=np.array(P.crop((1830,20,1830+W,20+H))); o=s.astype(float); L=lum(o); r,g,b=o[...,0],o[...,1],o[...,2]; a=s[...,3]>100
    return s,o,L,a

def ink(o,m,c,k=1.): o[m,:3]=o[m,:3]*(1-k)+np.array([int(c[i:i+2],16) for i in (0,2,4)])*k; o[m,3]=255
def granny(wave=None):
    s,o,L,a=bust(); r,g,b=[s[...,i].astype(float) for i in range(3)]
    face=poly2((80,72),(82,60),(90,48),(104,42),(118,50),(132,64),(139,80),(139,100),(131,112),(118,122),(108,126),(97,121),(87,111),(82,96)); 
    ear=poly2((140,92),(144,84),(153,79),(159,84),(158,94),(150,101),(143,101))
    hair=poly2((79,74),(74,60),(76,44),(86,29),(104,19),(126,16),(148,22),(164,36),(172,54),(172,76),(166,96),(156,112),(142,118),(139,104),(140,80),(130,62),(116,49),(104,43),(92,49),(84,60)); bun=((XX-181)/20)**2+((YY-46)/19)**2<1
    skin=(r>165)&(r-g>20)&a; ref=o[(face&skin)][:,:3].mean(0)
    # 얼굴: 원화의 명암만 남기고 이목구비를 새로 놓는다
    sm=nd.gaussian_filter(np.where((face&skin)[...,None],o[...,:3],0),(5,5,0))/np.maximum(nd.gaussian_filter((face&skin).astype(float),5),.05)[...,None]
    base=np.where((nd.gaussian_filter((face&skin).astype(float),5)>.25)[...,None],sm,ref); sh=np.clip((XX-104)/70+(YY-88)/150,-.3,.55)
    tone=base*np.array([.95,.88,.84])*(1-.30*np.clip(sh,0,1))[...,None]; body=o.copy(); k=dict(must=a&(r>b*1.6)&(g>b*1.22)&(r-g<66)&(L>50),cream=a&(L>112)&(r-g<28)&(YY>112))
    body[k['must'],:3]=col('shawl',(L-44)/135)[k['must']]; body[k['cream'],:3]=col('cap',(L-96)/125)[k['cream']]
    knit=(np.sin(XX*.75+YY*.42)*np.sin(YY*.62-XX*.2)); body[k['must'],:3]*=(1+.13*knit)[k['must']][:,None]; body[k['cream'],:3]*=(1+.08*np.sin((XX*.5-YY)*1.0))[k['cream']][:,None]
    o=body; o[(YY<118)&~face,3]=0; o[(YY<134)&(XX<76),3]=0; o[(YY<128)&(XX>176),3]=0
    o[face,:3]=tone[face]; o[face,3]=255; ink(o,ear,'d8a184'); ink(o,curve([(146,95),(147,87),(154,84)],2.5),'a06a58')
    neck=poly2((118,120),(136,108),(150,112),(146,128),(124,130)); ink(o,neck,'a8755f')
    ang=np.arctan2(YY-46,XX-176); d=np.hypot(XX-176,YY-46); strand=.5+.5*np.sin(ang*34+d*.035); t=.80-(XX-90)/260-(YY-24)/190+.20*(strand-.5)
    o[hair,:3]=col('silver',t)[hair]; o[hair,3]=255; a2=np.arctan2((YY-46)/19,(XX-181)/20); rr=np.hypot((XX-181)/20,(YY-46)/19); o[bun,:3]=col('silver',.72-(XX-172)/80-(YY-38)/70+.16*np.sin(rr*13+a2))[bun]; o[bun,3]=255
    ink(o,curve([(168,30),(163,46),(166,64)],4),'5a3a5e'); ink(o,curve([(151,30),(201,62)],3),'c99a4a'); ink(o,(XX-151)**2+(YY-30)**2<16,'f0cf86')
    # 웃느라 감긴 눈, 눈썹, 주름, 볼
    for p,w in (([(80,86),(85,79),(91,80),(95,86)],4.2),([(107,85),(112,78),(120,77),(127,83)],4.6)): ink(o,curve(p,w),'2a1820')
    for p in ([(80,71),(87,67),(94,70)],[(106,68),(115,63),(126,67)]): ink(o,curve(p,4),'b9b0ac')
    for p,w in (([(129,80),(135,77)],2.6),([(130,85),(137,86)],2.6),([(129,97),(126,106),(120,112)],3),([(92,57),(103,54),(114,57)],2.6),([(86,95),(88,102)],2.4),([(108,91),(119,91)],2.4)): ink(o,curve(p,w),'a86a58',.8)
    ink(o,(((XX-122)/9)**2+((YY-96)/6)**2<1)&face,'e08a72',.45); ink(o,(((XX-88)/4)**2+((YY-94)/5)**2<1)&face,'e08a72',.35)
    ink(o,curve([(98,84),(94,94),(99,97)],2.8),'b37763'); ink(o,curve([(94,106),(101,111),(110,110),(118,104)],3.4),'7a3034')
    if wave is not None:
        h=np.array(P.crop((1080,205,1240,345))).astype(float); hl=lum(h); hr,hg=h[...,0],h[...,1]; yy,xx=np.mgrid[:140,:160]
        m=np.array(Image.new('L',(160,140))); im=Image.new('L',(160,140)); ImageDraw.Draw(im).polygon([(24,14),(38,14),(56,26),(60,60),(64,76),(104,80),(108,112),(60,112),(44,104),(24,84),(22,60),(26,44)],fill=255); m=(np.array(im)>0)&(h[...,3]>100)
        sk=m&(hr-hg>20)&(hl>110); h[sk,:3]=h[sk,:3]*np.array([.95,.87,.83]); h[~m,3]=0
        cut=m&(xx>74); h[cut,3]=0
        hi=Image.fromarray(h.clip(0,255).astype('uint8'),'RGBA').resize((186,163),0)
        arm=Image.new('RGBA',(260,260)); d=ImageDraw.Draw(arm); d.polygon([(100,126),(140,122),(158,220),(96,220)],fill=(20,15,22,255)); d.polygon([(105,131),(135,127),(152,216),(102,216)],fill=(100,52,80,255)); d.polygon([(105,131),(116,129),(122,216),(102,216)],fill=(150,90,120,255)); d.polygon([(101,125),(139,121),(141,136),(102,140)],fill=(196,160,110,255)); d.line([(101,140),(141,136)],fill=(60,40,34,255),width=3)
        arm.alpha_composite(hi,(62,8)); arm=arm.rotate(wave,Image.NEAREST,center=(126,190)); c=Image.new('RGBA',(W+80,H)); c.alpha_composite(Image.fromarray(o.clip(0,255).astype('uint8'),'RGBA'),(80,0)); c.alpha_composite(arm.crop((40,0,220,230)),(0,28)); o=np.array(c).astype(float)
    else: o=np.concatenate([np.zeros((H,80,4)),o],1)
    m=o[...,3]>100; e=nd.binary_dilation(m,iterations=4)&~m; o[e]=(24,18,26,255); o[...,3]=np.where(o[...,3]>100,255,0); return o

def seated(wave=None,s=.18,worry=False):  # 줄인 뒤 눈웃음과 입꼬리는 칸 단위로 다시 놓는다
    o=granny(wave); h,w=o.shape[:2]; q=np.array(Image.fromarray(o.clip(0,255).astype('uint8'),'RGBA').resize((round(w*s),round(h*s)),Image.NEAREST))
    at=lambda x,y:(int((x+80)*s),int(y*s)); sk=lambda x,y,c:q.__setitem__((y,x,slice(0,3)),c)
    x0,y0=at(80,66); x1,y1=at(134,113)
    for y in range(y0,y1+1):
        for x in range(x0,x1+1):
            if q[y,x,0]<190 and q[y,x,0]>q[y,x,2]*1.0: sk(x,y,(222,170,142) if x<x0+6 else (200,144,120))
    X0,Y0=at(82,82)
    for dx,dy in (((0,1),(1,1),(5,1),(6,1),(7,1),(6,2),(1,2)) if worry else ((0,1),(1,0),(2,1),(5,1),(6,0),(7,0),(8,1))): sk(X0+dx,Y0+dy,(48,28,36))
    for dx in (1,): sk(X0+dx,Y0-2,(190,180,176))
    for dx in (5,6,7): sk(X0+dx,Y0-2-(dx==6),(190,180,176))
    sk(X0+3,Y0+3,(178,118,98)); sk(X0+7,Y0+3,(222,138,116)); sk(X0+8,Y0+3,(222,138,116))
    for dx,dy in (((3,6),(4,5),(5,6)) if worry else ((2,5),(3,6),(4,6),(5,6),(6,5))): sk(X0+dx,Y0+dy,(136,62,62))
    return q

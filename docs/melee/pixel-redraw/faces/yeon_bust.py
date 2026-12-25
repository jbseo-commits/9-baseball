"""문 안의 연 흉상 여덟 장. 원화의 표정 셋을 같은 몸 위에 눈 높이를 맞춰 올린다. 문, 화살, 나뭇조각 칸은 건드리지 않는다."""
from pathlib import Path
import json, sys, numpy as np, scipy.ndimage as nd
from PIL import Image, ImageDraw
R=Path(__file__).resolve().parents[4]/'assets/melee/prologue'; P=Image.open(R/'source/yeon-poses.png').convert('RGBA'); K=.58
W,H=360,380
def crop(x,y): return np.array(P.crop((x,y,x+W,y+H))).astype(float)
def mask(*p):
    im=Image.new('L',(W,H)); ImageDraw.Draw(im).polygon(p,fill=255); return np.array(im)>0
def shift(a,dx,dy): return np.array(Image.fromarray(a.clip(0,255).astype('uint8'),'RGBA').transform((W,H),Image.AFFINE,(1,0,-dx,0,1,-dy),Image.NEAREST)).astype(float)
def tilt(a,deg,c): return np.array(Image.fromarray(a.clip(0,255).astype('uint8'),'RGBA').rotate(deg,Image.NEAREST,center=c)).astype(float)
# 눈의 자리(가까운 눈)를 (133,79)에 맞춘다
calm=crop(82,14); look=crop(596,220); cry=crop(1148,112)
HEAD=dict(calm=(calm,(138,80),mask((40,0),(240,0),(236,122),(206,122),(178,121),(166,132),(150,139),(120,132),(104,124),(40,124))),
 look=(look,(86,95),mask((10,0),(250,0),(200,98),(172,104),(152,118),(139,136),(132,146),(112,146),(64,150),(10,140))),
 cry=(cry,(91,87),mask((10,0),(250,0),(192,96),(172,98),(150,102),(132,108),(114,117),(100,130),(86,137),(70,136),(62,140),(10,140))))
def paste(b,a): m=a[...,3]>127; b[m]=a[m]; return b
def shut(a):  # 감은 눈: 눈동자를 살빛으로 덮고 속눈썹 한 줄만 남긴다
    a=a.copy(); d=Image.fromarray(a.clip(0,255).astype('uint8'),'RGBA'); g=ImageDraw.Draw(d)
    g.polygon([(125,72),(135,71),(146,74),(147,86),(138,91),(126,88)],fill=(240,186,158,255)); g.polygon([(107,78),(115,78),(116,94),(110,95),(106,88)],fill=(240,186,158,255))
    g.line([(125,81),(130,86),(138,87),(146,82)],fill=(36,24,26,255),width=4); g.line([(106,87),(110,91),(115,90)],fill=(36,24,26,255),width=4); g.line([(128,92),(138,93)],fill=(222,150,128,255),width=2); return np.array(d).astype(float)
def bust(name,dx=0,dy=0,deg=0,closed=False,body=(0,0)):
    b=calm.copy(); m=HEAD['calm'][2]; b[m]=0; y,x=np.mgrid[:H,:W]; b[(y<128)]=0
    # 머리가 내려앉을 때 드러날 목과 목도리 안쪽
    q=Image.fromarray(b.clip(0,255).astype('uint8'),'RGBA'); under=Image.new('RGBA',(W,H)); g=ImageDraw.Draw(under); g.polygon([(116,112),(190,104),(196,150),(122,150)],fill=(27,22,24,255)); g.polygon([(140,108),(174,106),(176,150),(144,150)],fill=(196,136,114,255)); g.polygon([(140,108),(156,107),(152,150),(144,150)],fill=(150,96,82,255)); under.alpha_composite(q); b=np.array(under).astype(float)
    b=shift(b,*body); a,(ex,ey),hm=HEAD[name]; h=a.copy(); h[~hm]=0
    if closed: h=shut(h)
    h=shift(h,138-ex+dx,80-ey+dy)
    if deg: h=tilt(h,deg,(150+dx,130+dy))
    return paste(b,h)
FRAMES=[dict(name='calm'),dict(name='cry',dx=2,dy=1),dict(name='calm',dx=0,dy=5,deg=-3,closed=True,body=(0,2)),dict(name='calm',dx=-3,dy=15,deg=-7,closed=True,body=(-1,7)),dict(name='calm',dx=-2,dy=11,deg=-5,closed=True,body=(-1,5)),dict(name='look',dx=0,dy=6,body=(0,3)),dict(name='look',dx=0,dy=2,body=(0,1)),dict(name='look')]
PAL=P.convert('RGB').quantize(56,method=Image.Quantize.MAXCOVERAGE,kmeans=4)
def cell(o,w=158,h=168,x0=-24,y0=0):
    c=Image.new('RGBA',(round(w/K),round(h/K))); c.alpha_composite(Image.fromarray(o.clip(0,255).astype('uint8'),'RGBA'),(-x0,-y0)) if True else 0
    a=np.array(c).astype(float); al=a[...,3:]/255; pm=np.concatenate([a[...,:3]*al,al*255],-1).clip(0,255).astype('uint8'); s=np.array(Image.fromarray(pm,'RGBA').resize((w,h),Image.LANCZOS)).astype(float); A=s[...,3]; rgb=(s[...,:3]/np.maximum(A,1)[...,None]*255).clip(0,255)
    q=np.array(Image.fromarray(rgb.astype('uint8')).quantize(palette=PAL,dither=0).convert('RGB')); m=A>127; e=m&~nd.binary_erosion(m,border_value=1); q[e]=(27,22,24); q[~m]=0; return np.dstack([q,m*255]).astype('uint8')[:,::-1]
def fingers(old):  # 창살을 쥔 손가락은 모양을 두고 원화의 살빛 단계로 옮긴다
    a=old.astype(float); L=a[...,:3]@[.3,.55,.15]; m=a[...,3]>127; R_=np.array([[27,22,24],[96,56,50],[158,100,84],[200,138,114],[224,166,138],[240,192,164]],float); t=np.clip((L-20)/170,0,.999); a[m,:3]=R_[(t*len(R_)).astype(int)][m]; return a.astype('uint8')
if __name__=='__main__':
    j=json.loads((R/'yeon-at-door.json').read_text()); s=np.array(Image.open(R/'yeon-at-door.png').convert('RGBA')); x,y,w,h,n=j['frames']['yeon']
    for i,f in enumerate(FRAMES): s[y:y+h,x+(w+2)*i:x+(w+2)*i+w]=cell(bust(**f),w,h)
    x,y,w,h,n=j['frames']['hand']; 
    if len(np.unique(s[y:y+h,x:x+w*n].reshape(-1,4),axis=0))!=7: s[y:y+h,x:x+(w+2)*n]=fingers(s[y:y+h,x:x+(w+2)*n])
    Image.fromarray(s,'RGBA').save(R/'yeon-at-door.png',optimize=True); print(s.shape)

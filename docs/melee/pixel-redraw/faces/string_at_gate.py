"""지시 배우기의 띠 다섯 줄. 이미 그려 둔 큰 그림에서 가져온다. 코드로 그린 손과 물건은 없다.

draw: 전투의 사수(archer.png)가 시위를 당기는 장, door와 answer: 문 앞의 큰 문(listening-door.png), line: 첫 종(bell-answer.png), skiff: 마지막 배(last-boat.png)."""
from yeon_bust import *
A=R.parent; W_,H_=240,76; BAYER=np.array([[0,8,2,10],[12,4,14,6],[3,11,1,9],[15,7,13,5]])/16
op=lambda p:Image.open(p).convert('RGBA'); y_,x_=np.mgrid[:H_,:W_]
def under(im,box): return np.array(im.crop(box).convert('RGB').resize((W_,H_),Image.LANCZOS)).astype(float)
def over(b,im,x,y):
    c=Image.fromarray(b.clip(0,255).astype('uint8')).convert('RGBA'); t=Image.new('RGBA',(W_,H_)); t.paste(im,(x,y)); a=np.array(t); a[...,3]=np.where(a[...,3]>127,255,0); c.alpha_composite(Image.fromarray(a,'RGBA')); return np.array(c.convert('RGB')).astype(float)
def draw():
    d=json.loads((A/'v1/archer.json').read_text()); rows=d['rows']['attack']['frames']; sheet=op(next((A/'v1').glob('archer.*[gp]'))); bg=op(A/'bg-gate.webp'); g=under(bg,(150,40,390,116))*.62+np.array([6,8,16]); out=[]
    for k in range(6):
        n=(0,1,1,2,2,2)[k]; x,y=rows[n]; c=sheet.crop((x,y,x+108,y+108)); out.append(over(g,c,92-(0,0,1,0,0,1)[k],-34+(0,0,0,0,1,0)[k]))
    return out
def door(answer):
    j=json.loads((R/'listening-door.json').read_text()); s=op(R/'listening-door.png'); out=[]
    for k in range(6):
        x,y,w,h=j['frames']['door'][:4]; p=s.crop((x,y,x+w,y+h)); rx,ry,rw,rh,_=j['frames']['ring']; f=(0,1,2,3,4,2)[k] if answer else 0; p.paste(s.crop((rx+f*(rw+2),ry,rx+f*(rw+2)+rw,ry+rh)),tuple(j['at']['ring'])); b=under(p,(250,214,515,298) if answer else (170,190,524,302))
        seam=(341-250)*240/265 if answer else (341-170)*240/354; glow=np.clip(1-np.abs(x_-seam)/46,0,1)[...,None]; out.append(b+glow*np.array([26,16,5])*(0,.5,1,.7,.3,-.3)[k])
    return out
ROPE=[(38,24,22),(96,62,40),(158,108,62),(212,162,98),(244,212,150)]
def bell():  # 종은 울리지 않는다. 혀에 묶인 줄의 여유만 조금씩 사라진다
    j=json.loads((R/'bell-answer.json').read_text()); s=op(R/'bell-answer.png'); bg=op(A/'bg-gate.webp'); g=under(bg,(150,30,390,106))*.5+np.array([7,8,15]); out=[]; x,y,w,h=j['bell0']; c=s.crop((x,y,x+w,y+h))
    for k in range(6):
        b=g.copy(); sag=(15,11,8,5,3,2)[k]; px,py=94,60
        def rope(b,x0,y0,x1,y1,sag):
            n=int(max(abs(x1-x0),abs(y1-y0))*2)
            for pas in (0,1):
                for i in range(n+1):
                    t=i/n; u,v=x0+(x1-x0)*t,y0+(y1-y0)*t+sag*np.sin(np.pi*t); u,v=int(round(u)),int(round(v))
                    for d in range(-3,3):
                        if not(0<=v+d<H_ and 0<=u<W_): continue
                        if pas==0: b[v+d,u]=ROPE[0]
                        elif -2<=d<=1: q=(u+d*2)%6; b[v+d,u]=ROPE[(1,2,3,4,3,2)[q]] if d<1 else ROPE[1+(q%3==0)]
        b=over(b,c,12,-120)
        for d,col in ((7,ROPE[0]),(6,(70,52,44)),(4,(122,92,66)),(2,(196,158,104))): b[np.hypot(x_-px+(6-d)*.4,y_-py+(6-d)*.5)<d]=col  # 종의 혀
        rope(b,px+3,py+3,239,58,sag)
        for i in range(-4,5):  # 매듭
            for d in range(-2,3): b[py+3+d+i//3,px+i]=ROPE[(0 if abs(d)==2 or abs(i)==4 else 2+((i+d)%3))]
        out.append(b)
    return out
def boat():
    j=json.loads((R/'last-boat.json').read_text()); s=op(R/'last-boat.png'); x,y,w,h=j['frames']['place'][:4]; tx,ty,tw,th,_=j['frames']['tide']; out=[]
    for k in range(6):
        p=s.crop((x,y,x+w,y+h)); t=s.crop((tx,ty+k*(th+2),tx+tw,ty+k*(th+2)+th)); p.paste(t,tuple(j['at']['tide']),t); out.append(under(p,(176,264,556,384)))
    return out
if __name__=='__main__':
    names=['draw','door','line','answer','skiff']; rows=[draw(),door(False),bell(),door(True),boat()]; out=np.zeros((H_*5,W_*6,4),'uint8')
    fade=np.minimum(np.minimum(x_/26,(W_-1-x_)/26),np.minimum((y_+1)/7,(H_-y_)/7)); m=fade>BAYER[y_%4,x_%4]*.96+.02
    for r,fr in enumerate(rows):
        pal=Image.fromarray(np.concatenate(fr,1).clip(0,255).astype('uint8')).quantize(40,method=Image.Quantize.MAXCOVERAGE,kmeans=4)
        for f,a in enumerate(fr):
            q=np.array(Image.fromarray(a.clip(0,255).astype('uint8')).quantize(palette=pal,dither=0).convert('RGB')); q[q.sum(-1)==0]=(8,8,14); q[~m]=0; out[r*H_:r*H_+H_,f*W_:f*W_+W_]=np.dstack([q,m*255])
    Image.fromarray(out,'RGBA').save(sys.argv[1] if len(sys.argv)>1 else R/'string-at-gate.png',optimize=True)

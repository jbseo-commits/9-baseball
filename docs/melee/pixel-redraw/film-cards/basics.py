"""기본 카드 열여덟 장: 전투에서 그 카드가 실제로 보여 주는 장을 128×96 배경 위에 한 칸도 바꾸지 않고 세운다."""
import sys
from film import *
BAD=[]; OUT=A/'repertoire/cards'; CW,CH=128,96
# 카드: 영상 장, 배경, 배경에서 잘라 올 자리, 발의 자리, 가로 손패에 보일 띠의 윗줄, 눈이 가는 자리, 땅을 딛고 있는가
PICK={
 'hero-precise':(('bramble',151),'gate',(150,70),(46,124),6,(84,24),1), 'hero-wide':(('ward',92),'escarpment',(170,60),(44,104),14,(108,36),1), 'hero-cut':(('ward',59),'causeway',(40,60),(42,120),4,(86,44),1),
 'hero-assist':(('ward',89),'ironmile',(20,90),(56,102),14,(92,47),1), 'hero-stance':(('beacon',114),'campfire-rest',(80,100),(62,106),4,(54,14),1), 'hero-heavy':(('ink',71),'ash-procession',(130,70),(66,102),30,(58,70),1),
 'hero-advance':(('lunge',98),'salt-road',(150,60),(56,92),28,(88,68),1), 'hero-finisher':(('lance',79),'foundry',(150,60),(40,104),16,(98,44),1), 'hero-evade':(('skim',87),'foundry',(40,60),(66,84),32,(90,74),0),
 'liv-precise':(('coil',54),'gate',(300,40),(40,116),2,(82,20),1), 'liv-wide':(('warding',33),'escarpment',(230,40),(50,104),8,(106,36),1), 'liv-cut':(('warding',45),'causeway',(290,60),(44,102),12,(104,44),1),
 'liv-assist':(('warding',81),'ironmile',(250,100),(50,98),20,(80,58),1), 'liv-stance':(('sunbeam',50),'campfire-rest',(170,60),(62,112),2,(68,16),1), 'liv-heavy':(('crash',53),'ash-procession',(230,40),(56,102),12,(86,34),1),
 'liv-advance':(('dash',77),'salt-road',(260,60),(54,102),8,(100,38),1), 'liv-finisher':(('petal',88),'foundry',(250,70),(38,104),16,(98,44),1), 'liv-evade':(('duck',45),'foundry',(300,40),(66,90),22,(96,36),0)}
def ground(name,at,spot,warm):
    b=Image.open(A/f'bg-{name}.webp').convert('RGB'); x=min(at[0],b.width-CW); y=min(at[1],b.height-CH); c=np.array(b.crop((x,y,x+CW,y+CH))).astype(float); Y,X=np.mgrid[:CH,:CW]
    c=c*(.78-.40*np.clip(np.hypot((X-64)/80,(Y-46)/62),0,1.2)**2)[...,None]+np.array([5,4,11]); g=np.clip(1-np.hypot(X-spot[0],Y-spot[1])/60,0,1)[...,None]**1.6; c+=g*np.array(warm)
    return np.array(Image.fromarray(c.clip(0,255).astype('uint8')).quantize(36,method=Image.Quantize.MAXCOVERAGE,kmeans=4,dither=0).convert('RGB'))
def fire(c):
    fl=np.array(Image.open(A/'stages/prop-brazier-flame-4f.webp').convert('RGBA')); w=fl.shape[1]//4
    for i,(x,l) in enumerate(((2,16),(18,6),(33,12),(50,4),(66,10),(82,2),(98,8),(113,14))):
        t=fl[:,(i%4)*w:(i%4+1)*w]; ys,xs=np.nonzero(t[...,3]>127); t=t[ys.min():ys.max()+1,xs.min():xs.max()+1]; h_,w_=t.shape[:2]; y0=CH-h_+l; x0=x-w_//2+6
        for v in range(h_):
            for u in range(w_):
                if t[v,u,3]>127 and 0<=x0+u<CW and 0<=y0+v<CH: c[y0+v,x0+u]=t[v,u,:3]
def card(key):
    who,kind=key.split('-'); (reel,n),bg,at,(fx,fy),top,spot,stands=PICK[key]; c=ground(bg,at,spot,(70,22,18) if who=='hero' else (66,48,14)); i=node(who,reel,n); a=art(who,i); left,up=FX-fx,FY-fy; s=a[up:up+CH,left:left+CW]
    if kind=='evade': fire(c)
    if stands and fy<CH+6:
        Y,X=np.mgrid[:CH,:CW]
        for r,k in ((40,.78),(28,.70)): m=((X-fx-4)/r)**2+((Y-fy-1)/(r/9))**2<1; c[m]=(c[m]*k).astype('uint8')
    m=s[...,3]>0; c[m]=s[m][:,:3]; c[c.sum(-1)==0]=(8,8,14)
    ys,xs=np.nonzero(m&(s[...,:3].astype(int)@[3,6,1]>1100)); ys,xs=(v[(xs>18)&(xs<110)] for v in (ys,xs)); k=np.argmin(np.hypot(xs-spot[0],ys-spot[1])); f=[int(xs[k]),int(ys[k])]
    r1,r2=128*44/126,128*39/91; look=round(100*top/(96-r1)); t2=(96-r2)*look/100
    if not (np.hypot(f[0]-spot[0],f[1]-spot[1])<14 and top<=f[1]<=top+r1-1 and t2<=f[1]<=t2+r2): print('!!',key,f,top); BAD.append(key)
    return c,dict(film=[reel,n],art=i,origin=[left,up],focus=f,look=look,palette=len(np.unique(c.reshape(-1,3),axis=0)))
if __name__=='__main__':
    cards={k:card(k) for k in PICK}
    if len(sys.argv)>1:
        o=Image.new('RGB',(6*326,3*330),(20,20,20))
        for i,(k,(c,r)) in enumerate(cards.items()): o.paste(Image.fromarray(c).resize((320,240),0),(i%6*326,i//6*330)); t=round((96-44)*r['look']/100); o.paste(Image.fromarray(c[t:t+44]).resize((224,77),0),(i%6*326,i//6*330+246))
        o.save(sys.argv[1]); print({k:(r['focus'],r['palette']) for k,(_,r) in cards.items()})
    elif BAD: sys.exit(1)
    else:
        old=json.loads((OUT/'scenes.json').read_text()); rec={}
        for k,(c,r) in cards.items():
            Image.fromarray(np.dstack([c,np.full((CH,CW),255,'uint8')])).save(OUT/f'{k}-scene.png',optimize=True); rec[k]={'file':f'{k}-scene.png',**r,'caption':old['cards'][k]['caption']}
        (OUT/'scenes.json').write_text(json.dumps({**old,'size':[CW,CH],'foot':[FX,FY],'cards':rec},ensure_ascii=False,indent=2)+'\n')

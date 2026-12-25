"""메뉴에 서는 인물: 덱 선택의 짧은 시연, 보상과 성장의 작은 인물. 전투 영상의 장을 한 칸도 바꾸지 않고 모은다."""
import sys
from film import *
OUT=A/'film-cards'; CELL,COLS=160,8; SW,SH,SX,SY=248,144,116,132
r=lambda reel,*n:[(reel,k) for k in n]
# 카드마다 네 장. 마지막 장이 그 카드가 하는 일이다. 이름이 없는 카드는 아래의 역할 이름을 쓴다
PLAY={'hero':{
 'scarfBreak':r('ink',50,53)+r('spear',80,86),'scarfBreak-breach':r('ink',50,53)+r('spear',80,88),'scarfBreak-tempo':r('ink',47,53)+r('spear',86,90),
 'ironPoint':r('moon',54,57,102,101),'ironPoint-rip':r('moon',54,58,103,101),'ironPoint-crush':r('moon',54,60,103,102),
 'heroLunge':r('lunge',50,58,90,98),'heroRelease':r('brand',56,62,68,72),'heroOath':r('oath',47,75,80,129),'cleave':r('cleave',50,62,71,84),'quickCut':r('ink',47,50,53,57),'woundCut':r('thrust',16,56,60,106),'edgeBurst':r('ink',57,65,67,71),
 'point':r('bramble',146,149,150,151),'row':r('ward',83,86,89,92),'cross':r('ward',47,50,53,59),'mod':r('beacon',42,50,64,114),'ready':r('moon',54,57,58,60),
 'move':r('lunge',52,58,90,95),'finisher':r('lance',43,49,54,79),'evade':r('skim',65,71,83,87)},
'liv':{
 'hookReap':r('dance',94,98,102,110),'hookReap-crush':r('dance',94,97,104,107),'hookReap-rip':r('dance',96,99,105,112),
 'hookBind':r('storm',66,69,102,105),'hookBind-guard':r('storm',64,70,102,107),'hookBind-retreat':r('storm',66,70,105,103),
 'livSweep':r('dance',18,27,30)+r('warding',48),'livReap':r('vine',38,46,60,70),'livHarvest':r('chain',28,47,74,103),'cleave':r('crash',77,92,20,21),'quickCut':r('crash',14,16,18)+r('dance',19),'woundCut':r('chain',42,46,50)+r('storm',61),'edgeBurst':r('vine',70,76,80,86),
 'point':r('coil',45,47,57,54),'row':r('warding',40,41,42,45),'cross':r('warding',93,96,99,105),'mod':r('sunbeam',42,46,54,50),'ready':r('crash',15,77,80,83),
 'move':r('dash',50,69,73,77),'finisher':r('petal',43,61,76,88),'evade':r('duck',13,17,45,47)}}
# 덱 선택: 화살을 쳐 내고 전용기로 잇는다. [영상, 장, 초]. '막'은 쳐 내는 순간, '격'은 전용기가 닿는 순간
def beats(who,name,fit=None,upto=None):
    reel,fr=FILM['moves'][who]['clips']['hero-reel-'+name]; fr=[(f[2] if len(f)>2 else reel,f[0],f[1]/1000) for f in fr]
    if upto: fr=fr[:upto]
    k=fit/sum(f[2] for f in fr) if fit else 1; return [(a,b,t*k) for a,b,t in fr]
def guard(who,name,zone,span): return [('rest',.06)]+beats(who,name+'-wind',.2)+[('막',name,zone)]+beats(who,name+'-cut',span,2)
SHOW={('hero','scarfBreak'):lambda w:guard(w,'swat-low-b',8,.19)+beats(w,'scarfBreak-wind',.20)+['격']+beats(w,'scarfBreak-cut',None,3),
 ('hero','ironPoint'):lambda w:guard(w,'swat-mid-a',4,.19)+beats(w,'ironPoint-wind',.24)+['격']+beats(w,'ironPoint-cut',None,1),
 ('liv','hookReap'):lambda w:guard(w,'swat-high-a',1,.14)+beats(w,'swat-mid-a-wind',.16)+[('막','swat-mid-a',4)]+beats(w,'swat-mid-a-cut',.17,2)+beats(w,'hookReap-wind',.24)+['격']+beats(w,'hookReap-cut',None,8),
 ('liv','hookBind'):lambda w:guard(w,'swat-mid-a',4,.19)+beats(w,'hookBind-wind',.245)+['격']+beats(w,'hookBind-cut',None,3)}
REST={'hero':('ward',83),'liv':('warding',18)}; HOLD=.4
def taper(s):  # 전투 칸(180)의 오른쪽 끝에서 잘린 빛은 붓끝처럼 뾰족하게 맺는다
    edge=FX+96; col=(s[:,edge-2:edge+1,3]>0).any(1); lab,k=nd.label(col)
    for i in range(1,k+1):
        ys=np.nonzero(lab==i)[0]; lit=s[ys[0]:ys[-1]+1,edge-6:edge+1,:3].max(-1); 
        if lit.max()<150: continue
        c,half=(ys[0]+ys[-1])/2,(len(ys)+1)/2; n=int(min(26,8+half*1.5))
        for j in range(n):
            x=edge-j; keep=half*(j/n)**.6; y=np.arange(max(0,ys[0]-6),min(H,ys[-1]+7)); s[y[np.abs(y-c)>keep],x]=0
            for v in (int(np.ceil(c-keep)),int(np.floor(c+keep))):
                if s[v,x,3] and keep>1: s[v,x,:3]=s[v,x,:3]*.55
    return s
def place(a,w,h,x,y):
    s=taper(a.copy())
    o=np.zeros((h,w,4),'uint8'); y0,x0=FY-y,FX-x
    for v in range(h):
        if 0<=y0+v<H:
            l=max(0,-x0); c=min(w,W-x0); o[v,l:c]=s[y0+v,x0+l:x0+c]
    return o
def grid(tiles,cols):
    h,w=tiles[0].shape[:2]; o=np.zeros((-(-len(tiles)//cols)*h,cols*w,4),'uint8')
    for i,t in enumerate(tiles): o[i//cols*h:i//cols*h+h,i%cols*w:i%cols*w+w]=t
    return Image.fromarray(o)
def tip(t):  # 눈이 가는 끝: 밝은 칸 가운데 앞쪽 끝에서 조금 안쪽
    y,x=np.nonzero((t[...,3]>0)&(t[...,:3].astype(int)@[3,6,1]>1900)); k=np.argsort(x)[int(len(x)*.93)]; return [int(x[k]),int(y[k])]
if __name__=='__main__':
    OUT.mkdir(exist_ok=True); book={}
    for who,plays in PLAY.items():
        slots,tiles,rec={},[],{}
        for name,l in plays.items():
            x=84 if name.split('-')[0] in ('hookReap','hookBind','edgeBurst','livHarvest','livReap') else 62 if name=='finisher' else 70; q=[]
            for reel,n in l:
                k=(node(who,reel,n),x)
                if k not in slots: slots[k]=len(tiles); tiles.append(place(art(who,k[0]),CELL,CELL,x,152))
                q.append(slots[k])
            assert len(set(q))==4,(who,name,q); rec[name]={'poses':q,'tip':tip(tiles[q[-1]])}
        grid(tiles,COLS).save(OUT/f'{who}.webp',lossless=True,method=6); book[who]={'cell':CELL,'columns':COLS,'rows':-(-len(tiles)//COLS),'plays':rec,'shows':{}}
        for (w,kind),f in SHOW.items():
            if w!=who: continue
            t,shots,tl,gs,strike,idx=0,[],[],[],None,{}
            for b in f(who):
                if b=='격': strike=round(t,3); continue
                if b[0]=='막':
                    c=next(m for z in FILM['moves'][who]['catches'].values() for m in z['parry'] if m['name']==b[1]); gs.append({'t':round(t,3),'zone':b[2],'hit':[round((c['a'][i]+c['b'][i])/2)-(83,162)[i]+(SX,SY)[i] for i in (0,1)]}); continue
                reel,n=REST[who] if b[0]=='rest' else b[:2]; i=node(who,reel,n)
                if i not in idx: idx[i]=len(shots); shots.append(place(art(who,i),SW,SH,SX,SY))
                tl.append([idx[i],round(t,3)]); t+=b[-1]
            grid(shots,4).save(OUT/f'{who}-{kind}.webp',lossless=True,method=6); book[who]['shows'][kind]={'size':[SW,SH],'columns':4,'frames':tl,'guards':gs,'strike':strike,'duration':round(max(t,strike+HOLD),3),'tip':tip(shots[tl[-1][0]])}
        print(who,len(tiles),{k:len(v['frames']) for k,v in book[who]['shows'].items()})
    (OUT/'cast.json').write_text(json.dumps(book,ensure_ascii=False)+'\n')

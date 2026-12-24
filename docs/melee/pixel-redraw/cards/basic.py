# 기본 카드 18장: 전투 원화를 한 칸도 바꾸지 않고 128×96 배경 위에 세운다
import json,os
from pixel import *
A='../../../../assets/melee/repertoire/cards/'
BG={'precise':('gate',(150,70),(300,40)),'wide':('escarpment',(170,60),(230,40)),'cut':('causeway',(40,60),(290,60)),'assist':('ironmile',(20,90),(250,100)),'stance':('campfire-rest',(80,100),(170,60)),'heavy':('ash-procession',(130,70),(230,40)),'advance':('salt-road',(200,100),(40,120)),'finisher':('foundry',(270,90),(150,90)),'evade':('cinder',(20,110),(240,100))}
TOP=dict(precise=0,wide=2,cut=6,assist=8,stance=8,heavy=0,advance=6,finisher=6,evade=2)
def arrow_in(a,x,y,ang,L,c=('6b4a2e','d6a45a','f7e2a8')):  # 날아와 맞는 화살
    dx,dy=math.cos(ang),math.sin(ang); m,_,s=a.stroke([(x,y),(x+dx*L,y+dy*L)],.75); a.put(m,1,' '.join(c)); 
    for k in (-1,1): m,_,_=a.stroke([(x+dx*(L-2),y+dy*(L-2)),(x+dx*(L+5)-dy*k*3.4,y+dy*(L+5)+dx*k*3.4)],1.0); a.put(m,0,'c8323a')
def arc(a,pts,w,cs):
    m,t,s=a.stroke(spl(pts,16),w,.35,.75); a.put(m,np.clip((1-abs(s))*len(cs.split()),0,len(cs.split())-1),cs); return m
man=json.load(open(A+'scenes.json')); man['size']=[128,96]
def make(key):
    f,k=key.split('-'); r=man['cards'][key]; src=Image.open(A+key+'.png').convert('RGBA'); S=np.asarray(src).astype(int); top=TOP[k]; left=0
    if 'spot' not in r: r['spot']=[r['origin'][0]+r['focus'][0],r['origin'][1]+r['focus'][1]]
    ox,oy=r.pop('spot'); sx,sy=ox-left,oy-top; n,p,q=BG[k]; x0,y0=p if f=='hero' else q; b=Image.open(EG+'bg-'+n+'.webp').convert('RGB').crop((x0,y0,x0+128,y0+96)); a=Art(128,96); c=np.asarray(b).astype(float)
    g=1-.42*np.clip(np.hypot((a.X-64)/80,(a.Y-44)/62),0,1.2)**2; c=c*g[...,None]*.80+np.array([4,3,10]); a.c=np.asarray(Image.fromarray(np.clip(c,0,255).astype('uint8')).quantize(30,method=Image.Quantize.MAXCOVERAGE,kmeans=5,dither=0).convert('RGB')).astype(float)
    if k in('heavy',): arc(a,[(sx-70,sy+26),(sx-34,sy-6),(sx+6,sy-8),(sx+34,sy+16),(sx+42,sy+44)],3.2,'7a2a2a d8623a ffd98a')
    if k=='finisher': arc(a,[(sx-74,sy-30),(sx-34,sy-52),(sx+14,sy-40),(sx+30,sy-14),(sx+6,sy+8)],3.6,'8a1c2a e84a3a ffe0a8' if f=='hero' else '2f7a34 8ad24a f4ffc0')
    if k=='evade': 
        fl=Image.open(EG+'stages/prop-brazier-flame-4f.webp').convert('RGBA'); w_=fl.width//4
        for i,(x,l) in enumerate(((2,16),(18,6),(33,12),(50,4),(66,10),(82,2),(98,8),(113,14))):
            t=fl.crop(((i%4)*w_,0,(i%4+1)*w_,fl.height)); t=t.crop(t.getbbox()); T=np.asarray(t).astype(int); y0_=96-t.height+l
            for v in range(t.height):
                for u in range(t.width):
                    X_,Y_=x+u-t.width//2+6,y0_+v
                    if T[v,u,3]>127 and 0<=X_<128 and 0<=Y_<96: a.c[Y_,X_]=T[v,u,:3]
    if k=='advance':
        for i,(y,l) in enumerate(((20,40),(34,26),(52,34),(66,22),(78,38))): a.put((a.Y==y)&(a.X>4+i*3)&(a.X<4+i*3+l)&((a.X+y)%7!=0),0,'9fb6d8' if i%2 else 'dfe9f5')
    for y in range(max(0,-top),96):  # 원화를 그대로 얹는다
        for x in range(128):
            u,v=x+left,y+top
            if 0<=u<108 and 0<=v<108 and S[v,u,3]==255: a.c[y,x]=S[v,u,:3]
    if k in('precise','wide','cut','assist'): arrow_in(a,sx+1,sy-1,{'precise':-.18,'wide':-.75,'cut':-.55,'assist':-.62}[k],26); sparks(a,sx,sy,18,-1.2 if k!='precise' else 3.6,1.0,24,sum(map(ord,key)),'ffffff fff0a8 ffb04a c0602a' if f=='hero' else 'ffffff e8ffb8 a8e04a 4a8a3a')
    a.c[sy,sx]=S[oy,ox,:3]; c=a.c.astype(int); c[c.sum(-1)==0]=(8,8,14); im=Image.fromarray(c.astype('uint8')).convert('RGBA'); im.save(A+key+'-scene.png',optimize=True); im.save('k-'+key+'.png'); r.update(origin=[left,top],focus=[int(sx),int(sy)],palette=len(np.unique(c.reshape(-1,3),axis=0))); return r['palette']
if __name__=='__main__':
    print(max(make(k) for k in man['cards'])); json.dump(man,open(A+'scenes.json','w'),ensure_ascii=False,indent=2); open(A+'scenes.json','a').write('\n'); contact([k for k in man['cards']],'u.png',5)

# 두 장면과 횃불 네 장을 한 장에 담는다
import sys,json,numpy as np
sys.path.insert(0,'../boat-under')
from kit import *
# 덱빌딩의 관문은 비 오는 밤, 에고의 관문은 노을이다. 구도와 좌표는 같다
F=[];rng=np.random.default_rng(3)
L=[(0,0,0),(1,-1,1),(-1,1,-1),(0,-2,1)]
for k,(sx,h,b) in enumerate(L):
    s=Art(13,18,1); al=np.zeros((18,13),bool); s.c[:]=0
    for pts,c in (([(-3,2),(-4,-2),(-2-(k==2),-6),(sx,-10+h),(2+(k==1),-6),(4,-2),(3,2)],'d9652a'),([(-2,2),(-3,-1),(-1,-5),(1+sx*.6,-7+h),(2,-2),(2,2)],'ffb545'),([(-1,2),(-1,-1),(b*.5,-4),(1,-1),(1,2)],'fff3c4')):
        q=s.shape([(6+x,13+y) for x,y in pts],6); s.put(q,0,c); al|=q
    if k in(1,3): y,x=(1,6+sx*2); s.put((s.Y==y)&(s.X==x),0,'ffb545'); al[y,x]=True
    F.append(Image.fromarray(np.dstack([s.c,al*255]).astype('uint8'),'RGBA'))
D='../../../../assets/melee/prologue/gate-traces'
for tail in ('','-night'):
    W=Image.new('RGBA',(1284,460)); [W.paste(Image.open('d-'+n+tail+'.png').convert('RGBA'),(x,0)) for n,x in (('arrows',0),('marks',642))]; [W.paste(f,(k*15,442)) for k,f in enumerate(F)]; W.save(D+(tail or '-dusk')+'.png',optimize=True)
fl=[[round(x)-6,round(y)-13] for x,y in json.load(open('head.json'))['flames']]
json.dump({'width':1284,'height':460,'frames':{'arrows':[0,0,640,440],'marks':[642,0,640,440],'flame':[0,442,13,18,4]},'focus':{'arrows':[316,232],'marks':[322,232]},'flames':fl,'evidence':{'arrows':[290,226,138,76],'marks':[345,236,112,64]}},open(D+'.json','w'),indent=1); import os; print(os.path.getsize(D+'-night.png'),os.path.getsize(D+'-dusk.png'),fl)

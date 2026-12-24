# 카드 72장을 게임 폴더에 쓴다. 밑그림(scene 결과)이 이 폴더에 있어야 한다.
import json,os,copy
from pixel import *
import recipes,dot
BASE=copy.deepcopy(RP); OUT='../../../../assets/melee/'
def lit(a):  # 가장 밝은 자리. 폰에서 보이는 가운데 네모의 위쪽 3/4 안에서 찾는다
    c=np.asarray(a).astype(int); l=(c[...,0]*3+c[...,1]*6+c[...,2])/10; s=nd.uniform_filter(l,5); s[:, :22]=0; s[:,106:]=0; s[70:]=0; s[:8]=0; y,x=np.unravel_index(s.argmax(),s.shape); q=l[y-2:y+3,x-2:x+3]; j,i=np.unravel_index(q.argmax(),q.shape); return [int(x-2+i),int(y-2+j)]
for C in (recipes.SHARED1,recipes.SHARED2,recipes.HERO,recipes.LIV):
    for n,k in C.items(): RP.clear(); RP.update(copy.deepcopy(BASE)); card(n,**k)
RP.clear(); RP.update(copy.deepcopy(BASE)); dot.sprout(); dot.candle(); Image.open('d-barb.png').save('k-livBarb.png'); Image.open('d-candle.png').save('k-lastBreath.png')
for a in recipes.HERO_PEOPLE+recipes.LIV_PEOPLE: person(*a)
total=0
for d in ('hand-painted','first-cards'):
    p=OUT+d+'/manifest.json'; m=json.load(open(p)); m['size']=[128,96]
    for key,r in m['cards'].items():
        n=r['file'].split('-',1)[1][:-4]; im=Image.open('k-'+n+'.png').convert('RGB'); c=np.asarray(im).copy(); c[c.sum(-1)==0]=(8,8,14); im=Image.fromarray(c); r['focus']=lit(im)
        if 'palette' in r: r['palette']=len(np.unique(c.reshape(-1,3),axis=0))
        im.convert('RGBA').save(OUT+d+'/'+r['file'],optimize=True); total+=os.path.getsize(OUT+d+'/'+r['file'])
    json.dump(m,open(p,'w'),ensure_ascii=False,indent=2); open(p,'a').write('\n'); print(d,len(m['cards']),max(r.get('palette',0) for r in m['cards'].values()))
print(total)

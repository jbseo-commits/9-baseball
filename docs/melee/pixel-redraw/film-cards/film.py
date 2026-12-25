"""전투 영상의 장을 이름으로 꺼낸다. 번호는 src/melee/art/film-moves.js의 것을 그대로 읽으므로, 영상이 바뀌면 다시 돌리기만 하면 된다."""
import json, re, subprocess
from pathlib import Path
import numpy as np, scipy.ndimage as nd
from PIL import Image
ROOT=Path(__file__).resolve().parents[4]; A=ROOT/'assets/melee'
_js=re.sub(r"^import.*$|^const at = .*$",'',(ROOT/'src/melee/art/film-moves.js').read_text(),flags=re.M); _js=_js[:_js.index('\n};\n',_js.index('export const FILM_MOVES'))+4].replace('export const','const')
FILM=json.loads(subprocess.check_output(['node','-e',_js+';console.log(JSON.stringify({moves:FILM_MOVES,reels:REELS}))'],text=True))
FLOW={w:json.loads((A/f'reel/{w}-flow.json').read_text()) for w in ('hero','liv')}
_im=lambda n:Image.open(A/f'reel/{n}.webp').convert('RGBA')
SHEET={w:{'flow':_im(w+'-flow'),0:_im(w),1:_im(w+'-guard'),2:_im(w+'-wide')} for w in FLOW}
W,H,FX,FY=360,320,163,262   # 넉넉한 판과 발의 자리
def art(who,i):
    a=FLOW[who]['art'][i]; c=Image.new('RGBA',(W,H)); ox,oy=FX-83,FY-162
    if len(a)==2: x,y=a[1]%8*180,a[1]//8*180; c.paste(SHEET[who][a[0]].crop((x,y,x+180,y+180)),(ox,oy))
    else: c.paste(SHEET[who]['flow'].crop((a[0],a[1],a[0]+a[4],a[1]+a[5])),(ox+a[2],oy+a[3]))
    n=np.array(c); n[...,3]=np.where(n[...,3]>127,255,0); n[n[...,3]==0]=0; return n
def node(who,reel,n):  # film-moves.js처럼 장 번호는 1부터 센다. 묶이지 않은 장은 쓰지 않는다
    i=FLOW[who]['film'][FILM['reels'][reel]*288+n-1]
    if i<0: raise KeyError((who,reel,n))
    return i
def clip(who,name):
    reel,fr=FILM['moves'][who]['clips'][name]; return [node(who,f[2] if len(f)>2 else reel,f[0]) for f in fr]

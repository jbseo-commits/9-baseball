from pathlib import Path
import os,runpy,hashlib,sys,json
from concurrent.futures import ThreadPoolExecutor
from zipfile import ZipFile,ZIP_STORED
from PIL import Image
from palette_reference import reference_bytes
media=runpy.run_path(str(Path(__file__).with_name('nine-media.py')))
base=media['base']
read=media['read']
save=media['save']
root=Path(os.environ.get('MELEE_ROOT','.'))/'assets/melee/turns/responses'
def test(k):
    p=base/k
    log=read(p/'record.json')
    fighter=log['id']
    heavy=k.endswith('-heavy')
    assert not log["errors"] and all(a==b==9 for t,a,b in log["dots"])
    cells=[f['cell']for f in log['frames'] if f['row']=='response']
    if k=='ines-release':
        assert cells==[19,19,7,16]
        assert [o['result'] for o in log['outcomes']]==['피격','피격','정밀 패링']
    else:
        assert [i for i in cells if i>=18]==([21,22,23,19,21,22,23] if heavy else [18,19,20]),cells
        assert [o['result']for o in log['outcomes']]==(['정밀 패링','피격','정밀 패링'] if heavy else ['피격']*3)
    assert sum(c.get('text')=='강반격!'for c in log['cues'])==(2 if heavy else 0)
    atlas=Image.open(root/(fighter+'.png')).convert("RGBA")
    atlas = Image.frombytes("RGBA", atlas.size, reference_bytes(fighter, atlas.tobytes()))
    positions=read(root/(fighter+'.json'))
    textures={t['k']:t for t in log['textures']}
    for frame in log['frames']:
        if frame['row']!='response':continue
        t=textures[frame['k']]
        i=frame['cell']
        x,y=positions[i]['at']
        assert [x,y]==[t['x'],t['y']]
        authored=atlas.crop((x,y,x+160,y+160)).tobytes()
        with Image.open(p/t['image']) as im:
            actual=im.convert("RGBA").tobytes()
        assert actual==authored,(fighter,i)
    row={'name':k,'videoSHA256':media['checksum'](p/'play.webm'),'visibleResponseCels':cells,
         'cards':log['cards'],'selected':log['selected'],'hp':log['hp'][-1]['bar'],'outcomes':log['outcomes']}
    return {**row,'gif':media["render"](row)}
cases=[id+'-'+s for id in ['karna','sera','ines']for s in ['heavy','hits']]
if (base/'ines-release/record.json').exists():cases.append('ines-release')
with ThreadPoolExecutor(max_workers=2) as pool: results=list(pool.map(test,cases))
save(base/'duels.json',results)
for kind,file in [('live','live.gif'),('videos','play.webm')]:
    dest=base/('duels-'+kind+'.zip')
    with ZipFile(dest,'w',ZIP_STORED) as z:
        z.write(base/'duels.json','duels.json')
        for k in cases:
            fighter,mode=k.split('-')
            label=media['names'][fighter]+' · '+{'heavy':'강반격','hits':'상중하 피격','release':'중거리 복부 방어'}[mode]
            z.write(base/k/file,label+Path(file).suffix)
    with ZipFile(dest) as z:assert z.testzip() is None
    print(dest.name,dest.stat().st_size)

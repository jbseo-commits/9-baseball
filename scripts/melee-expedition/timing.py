from clips import base,read,save
from statistics import median
import sys
def sample(key,duration):
    d=base/key
    j=read(d/'journal.json')
    c=read(d/'capture.json')
    f=c['frames']
    a=[f0 for f0 in f if f0['pose'].startswith(('hero-turn-','hero-plant-','hero-mastery-'))]
    def segment(seq):
        wall_ms=round(seq[-1]['wall']-seq[0]['wall'])
        game_ms=round(1000*(seq[-1]['t']-seq[0]['t']))
        return dict(wall_ms=wall_ms,game_ms=game_ms,game_speed=round(game_ms/wall_ms,4))
    v={'key':key,'videoMs':round(duration*1000),'beforeSaveMs':j['steps'][-1][0], 'turn':segment(f), 'technique':segment(a)}
    v['millisecondsAfterLog']=v['videoMs']-v['beforeSaveMs']
    return v
if __name__=='__main__':
    rows=[sample(r['key'],r['duration'])for r in read(base/'media-checks.json')]
    for r in rows:print(r['key'],r['videoMs'],r['millisecondsAfterLog'],r['turn'],r['technique'])
    for label,values in [('extra',[r['millisecondsAfterLog'] for r in rows]),*[(k,[r[k]['game_speed'] for r in rows])for k in ('turn','technique')]]:
        print(label,min(values),median(values),max(values))
    if '--save' in sys.argv:save(base/'timing.json',rows)

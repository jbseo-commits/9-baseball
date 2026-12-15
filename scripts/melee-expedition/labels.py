from clips import read,save,base
from collections import Counter
zones=['왼어깨','머리','오른어깨','왼팔','가슴','오른팔','왼다리','복부','오른다리']
labels={'guard':'가드','parry':'패링','evade':'회피','hit':'피격'}
summary=Counter()
diff=[]
for row in read(base/'index.json')['rows']:
    key=row['key']; x=row['observed']; expected=row['contacts']; shots=x['actual']['shots']; actual=x['nativeShots']
    assert len(expected)==len(shots)==len(actual)
    for i,(e,shot,ui) in enumerate(zip(expected,shots,actual),start=1):
        zone,mode=shot.split(':')
        assert mode==e['kind']
        assert zones[int(zone)]==e['target'] or mode=='evade' and e['target']=='바닥'
        summary[mode]+=1
        summary['observed']+=1
        if e['precise']:summary['precise']+=1
        target=f"{i}타·{e['target']}{'정밀' if e['precise'] else ''}{labels[mode]}"
        display=''.join(ui['outcome'].split())
        if target!=display:diff.append({'key':key,'order':i,'actual':display,'expected':target})
    def dedup(matrix):
        return [row for i,row in enumerate(matrix) if not i or row!=matrix[i-1]]
    hpExpected=dedup([x['hpBefore']]+[[c['player'],c['enemy']] for c in x['hpTimeline']])
    hpActual=[r['bar'] for r in x['hpShown']]
    assert hpExpected[-1]==hpActual[-1]==x['actual']['hp']
    summary['finalHPPairs']+=1
    summary['hpActual']+=len(hpActual)
    summary['hpExpected']+=len(hpExpected)
    if hpExpected!=hpActual:
        print(key,'hp mismatch',hpExpected,hpActual)
        summary['hpMismatch']+=1
print(summary,diff)
save(base/'labels.json',dict(summary=summary,issues=diff))
assert not diff and not summary['hpMismatch'], 'See labels.json for contact or HP discrepancies'

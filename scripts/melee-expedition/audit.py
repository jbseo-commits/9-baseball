from pathlib import Path
import json,sys,math,os,hashlib,zipfile,collections
from clips import base,here,read,save,checksum
from PIL import Image
from palette_reference import reference_bytes
routes=Path(os.environ.get('ROUTE_DIR') or here/'routes').resolve()
source=read(routes/'proof.json')
keys={s['key']:s for s in source['rows']}
def maximum(data):
    return max(data,default=0)
def xy(p):return (p['x'],p['y']) if isinstance(p,dict) else tuple(p)
def dist(p,q):return math.dist(xy(p),xy(q))
def check(key):
    s=keys[key]
    d=base/key
    route=read(routes/'best'/(key+'.json'))
    c=read(d/'capture.json')
    j=read(d/'journal.json')
    x=read(d/'summary.json')
    assert j['observed']['name']==s['mastery']==x['skill']
    assert j['seed']==s['seed']==x['seed']
    assert (x['fight'],x['turn'])==(s['fight'],s['turn'])
    assert not j['errors'] and not x['errors'] and x['liveBodyCount']==9
    assert len(j['battles'])==10 and x['wins']==10 and x['turns']==route['total']
    assert all(b['fight']==i+1 for i,b in enumerate(j['battles']))
    assert sorted(j['native'])==sorted([[b+1,t,name] for b,t,name,kind in route['masteries']]),(key,j['native'],route['masteries'])
    combos=set()
    spent=checked=0
    resolved=[]
    for row in j['battles']:
        n=row['fight']
        raw=read(d/('fight-'+str(n)+'.json'))
        expected=route['battles'][n-1]
        assert raw['seed']==expected['seed'],(key,n,raw['seed'],expected['seed'])
        assert raw['result']=='won'
        assert len(raw['log'])==len(row['turns'])==len(expected['turns'])
        for z,a,y in zip(raw['log'],row['turns'],expected['turns']):
            assert z['hp']==[a['after'],a['afterEnemy']]==[y['hp'],y['enemy']]
            assert a['turn']==z['turn']==y['turn']
            assert z['distance']==y['dist']
            assert bool(z['plan'].get('focus'))==bool(a.get('focus'))==bool(y['plan'].get('focus')),(key,n,z['turn'],'focus')
            if z['plan'].get('focus'):
                assert a.get('chargeBefore')==2
                spent+=1
            if y.get('chargeBefore') is not None:
                assert a.get('chargeBefore')==y['chargeBefore'],(key,n,z['turn'],'charge before')
            if y.get('charge') is not None and y['phase']!='won':
                assert a.get('chargeAfter')==y['charge'],(key,n,z['turn'],'charge after')
                checked+=1
            if z['plan'].get('art') or y.get('art'):
                assert z['plan']['art']==a['art']==y['pose']==y.get('art',y['pose']),(key,n,z['turn'],'mastery variant')
                resolved.append(z['plan']['art'])
            combos.add(json.dumps(z['plan'],sort_keys=True,ensure_ascii=False))
    row=j['battles'][x['fight']-1]['turns'][x['turn']-1]
    assert [row['hp'],row['after']]==s['hp'] and [row['enemyHP'],row['afterEnemy']]==s['foeHp']
    # A mitigated piercing shot remains a hit. Check the engine proof against
    # the route, downloaded battle log, and effects on the exact impact beat.
    cast=route['battles'][x['fight']-1]['turns'][x['turn']-1]
    hits=[i for i,shot in enumerate(x['actual']['shots']) if ':hit' in shot]
    assert hits==cast.get('pierceGuards',[])==[i for i,o in enumerate(s['contacts']) if o['kind']=='hit'],(key,'unblocked hit')
    mitigated=[]
    for index in hits:
        proof=s['contacts'][index]
        zone,kind=cast['shots'][index]
        assert proof.get('pierceGuard') is True and kind=='hit' and x['actual']['shots'][index]==f'{zone}:hit'
        impact,=[q for q in c['cues'] if q['type']=='contact' and q['shot']==index]
        assert impact['kind']=='hit' and impact['zone']==zone and impact['red'] and not impact.get('ground')
        beat=[q for q in c['cues'] if q['t']==impact['t'] and q.get('zone')==zone]
        assert any(q['type']=='label' and q['text']=='관통 피해 완화' for q in beat)
        assert any(q['type']=='fx' and q['fx']=='guardHeavy' and q.get('at')=='blade' for q in beat)
        assert any(q['type']=='number' and q['actor']=='hero' and q['value']==proof['damage'] for q in beat)
        mitigated.append({'shot':index,'zone':zone,'damage':proof['damage']})
    assert len(c['contacts'])==len(s['contacts']),(key,c['contacts'],s['contacts'])
    frame=c['frames']
    allmoves=[f for f in frame if f['pose'].startswith(('hero-turn-','hero-plant-','hero-mastery-'))]
    assert any(f['pose'].startswith('hero-mastery-'+s['pose']+'-') for f in allmoves),(key,'missing mastery pose')
    if resolved:assert j['observed']['art']==s['pose']
    assert all(f.get('edge') and f['edge']['pose']==f['pose'] and f['audit'] and f.get('foot') for f in allmoves)
    assert all(len(f['audit']['sockets'])==len(f['dots'])==9 for f in allmoves)
    report={
        'mitigatedHits':mitigated,
        'focusSpends':spent,'chargeTransitions':checked,'resolvedVariants':resolved,
        'tipError':maximum(dist(a,b) for f in allmoves for a,b in zip(f['edge']['tips'],f['audit']['tips'])),
        'zoneError':maximum(dist(a,b) for f in allmoves for a,b in zip(f['dots'],f['audit']['sockets'])),
        'soleError':maximum(dist(f['foot'],f['audit']['sole']) for f in allmoves),
        'soleSnap':maximum(abs(f['foot']['target']-f['foot']['x'])for f in allmoves),
        'pathError':maximum(dist(p['to'],f['audit']['tips'][p['edge']])for f in allmoves for p in f['edge']['paths']),
        'paths':sum(len(f['edge']['paths']) for f in allmoves),
        'occludedFrames':sum(f['edge'].get('hiddenEdge') is not None for f in allmoves),
        'occludedStrokes':sum(p['edge']==f['edge'].get('hiddenEdge') or (index>0 and p['edge']==allmoves[index-1]['edge'].get('hiddenEdge')) for index,f in enumerate(allmoves) for p in f['edge']['paths']),
        'activeFrames':len(allmoves),'allFrames':len(frame),
        'poseMismatch':j['designed']!=j['observedPoses'],
        'missingPoses':sorted(set(j['designed'])-set(j['observedPoses'])),
        'actualCards':[{'name':k[0],**({'zone':k[1]} if len(k)>1 else {})} for k in x['inputs']],
        'observedContacts':len(c['contacts']),
        'rawBuild':j.get('build'),
    }
    for k in ('tipError','soleError','zoneError','pathError','soleSnap'):report[k]=round(report[k],8)
    report['genericTransition']=[p for p in x['motionCells'] if p.startswith(('hero-plant-','hero-turn-')) and s['pose'] not in p]
    report['textureCells']={}
    source_root=os.environ.get('MELEE_ROOT',Path.cwd())
    check_form=Path(source_root)/'assets/melee/turns/forms'
    fighter=x['fighter']
    transition=[p for p in x['motionCells'] if p.startswith(('hero-turn-','hero-plant-'))]
    report['formPixels']={'checked':0,'mismatches':[]}
    expected=read(check_form/(fighter+'.json'))[s['pose']]
    atlas=Image.open(check_form/(fighter+'.png')).convert('RGBA')
    atlas = Image.frombytes("RGBA", atlas.size, reference_bytes(fighter, atlas.tobytes()))
    assert len(transition)==len(expected)
    for pose in x['motionCells']:
        path=d/'cells'/(pose+'.png')
        if not path.is_file():continue
        assert checksum(path)==c['cells'][pose]['sha256']
        with Image.open(path) as cell:
            rgba=cell.convert('RGBA')
            assert rgba.width==rgba.height==160 and rgba.getbbox()
            lower=rgba.crop((0,100,160,150))
            if pose in transition:
                at=expected[transition.index(pose)]['at']
                tx,ty=at
                assert [c['cells'][pose]['x'],c['cells'][pose]['y']]==at
                window=atlas.crop((tx,ty,tx+160,ty+160))
                actual=rgba.tobytes()
                authored=window.tobytes()
                report['formPixels']['checked']+=1
                if actual!=authored:
                    report['formPixels']['mismatches'].append({'pose':pose,'mismatchedPixels':sum(actual[k:k+4]!=authored[k:k+4] for k in range(0,len(actual),4))})
            report['textureCells'][pose]={'rgba':hashlib.sha256(rgba.tobytes()).hexdigest(),
                'lower':hashlib.sha256(lower.tobytes()).hexdigest(),'bounds':rgba.getbbox(),'lowerBounds':lower.getbbox()}
    report['flags']=[k for k in ('poseMismatch','missingPoses','genericTransition','occludedStrokes') if report.get(k)]
    raised='hero-mastery-shieldHold-tempo-3'
    if raised in j['designed']:
        # Check the actual Pixi sprite scale, independent of the atlas size.
        track=[f['sprite'][3] for f in allmoves if f['pose']==raised]
        normal=allmoves[0]['sprite'][3]
        report['raisedShield']={'baseScaleX':normal,'drawnScaleX':track,
                                'ratios':[round(k/normal,6) for k in track]}
        # The new shield pose is authored at the same height as the rest of the sequence.
        if not track or any(abs(k/normal-1)>.001 for k in track):
            report['flags'].append('paintScale')
    if len(report['textureCells'])!=len(set(x['motionCells'])):report['flags'].append('missingCells')
    if report['formPixels']['mismatches']:report['flags'].append('formMismatch')
    report['flags'] += [k for k in ('tipError','soleError','zoneError','pathError') if report[k]>.001]
    if report['soleSnap']>.501:report['flags'].append('soleSnap')
    if not report['paths']:report['flags'].append('zeroPaths')
    assert all((d/art['file']).is_file() and (d/art['file']).stat().st_size==art['bytes'] and checksum(d/art['file'])==art['sha256'] for art in x['artifacts'].values())
    save(d/'geometry.json',report)
    datum={**s,'observed':{**x,'geometry':report}}
    print(key,x['skill'],len(allmoves),'active frames',report['paths'],'strokes',report['flags'] or 'OK',flush=True)
    return datum,combos
def main():
    selected=sys.argv[1:] or list(keys)
    items=[];unique=set()
    for key in selected:
        try:entry,combos=check(key)
        except Exception as ex:
            print(key,'audit failed',repr(ex));raise
        items.append(entry);unique.update(combos)
    measurements=[r['observed']['geometry'] for r in items]
    result={
        'runs':len(items),'fights':sum(i['observed']['wins'] for i in items),
        'turns':sum(i['observed']['turns'] for i in items),
        'masteryReservations':sum(len(i['observed']['nativeMasteries']) for i in items),
        'masteryTitles':len({i['mastery'] for i in items}),
        'focusSpends':sum(m['focusSpends'] for m in measurements),
        'mitigatedHits':sum(len(m['mitigatedHits']) for m in measurements),
        'chargeTransitions':sum(m['chargeTransitions'] for m in measurements),
        'resolvedVariants':len({k for m in measurements for k in m['resolvedVariants']}),
        'distinctNativePlans':len(unique),
        'distinctObservedHands':len({tuple(i['observed']['hand'])for i in items}),
        'distinctObservedCardSets':len({tuple(sorted(i['id'] for i in item['cards'])) for item in items}),
        'masteryFrames':sum(m['activeFrames'] for m in measurements),
        'playFrames':sum(m['allFrames'] for m in measurements),
        'contactResults':sum(m['observedContacts'] for m in measurements),
        'paths':sum(m['paths'] for m in measurements),
        'occludedFrames':sum(m['occludedFrames'] for m in measurements),
        'occludedStrokes':sum(m['occludedStrokes'] for m in measurements),
        'formCelsVerified':sum(m['formPixels']['checked'] for m in measurements),
        'formCelMismatches':sum(len(m['formPixels']['mismatches']) for m in measurements),
        'flagged':[item['key'] for item in items if item['observed']['geometry']['flags']],
        'maxima':{k:maximum(m[k] for m in measurements)for k in ('tipError','soleError','zoneError','pathError','soleSnap')},
    }
    lanes=['hero','liv','karna','sera','ines']
    groups={id:[r['observed']['motionCells'] for r in items if r['key'].startswith(id+'-')]for id in lanes}
    result['sharedTransitionNames']={id:sorted(set.intersection(*[set(p for p in row if p.startswith(('hero-turn-','hero-plant-'))) for row in rows]))for id,rows in groups.items() if rows}
    result['renderedTextures']={}
    for id in lanes:
        subset=[i for i in items if i['key'].startswith(id+'-')]
        if not subset:continue
        stats=result['renderedTextures'][id]={}
        for field in ('rgba','lower'):
            values=[[c[field] for pose,c in r['observed']['geometry']['textureCells'].items() if pose.startswith(('hero-turn-','hero-plant-'))] for r in subset]
            incidence=collections.Counter(k for seq in values for k in set(seq))
            stats[field]={'total':sum(len(seq) for seq in values),'unique':len(incidence),'sharedAcrossMoves':sum(v>1 for v in incidence.values())}
    suffix='' if len(items)==20 else '-partial'
    save(base/('index'+suffix+'.json'),dict(summary=result,rows=items))
    if len(items)==20:
        with zipfile.ZipFile(base/'logs.zip','w',compression=zipfile.ZIP_DEFLATED,compresslevel=6) as z:
            z.write(base/'index.json','index.json')
            for key in selected:
                z.write(routes/'best'/(key+'.json'),key+'/route.json')
                folder=base/key
                for file in folder.glob('*.json'):
                    if file.name!='error.json':z.write(file,key+'/'+file.name)
        with zipfile.ZipFile(base/'logs.zip') as z:assert not z.testzip()
    print(json.dumps(result,ensure_ascii=False))
    if result['flagged']:raise SystemExit('Review needed for '+str(result['flagged']))
if __name__=='__main__':main()

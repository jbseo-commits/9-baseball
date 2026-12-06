"""Build selected family batches from the original rigs and their per-enemy attack choreography."""
import argparse
import hashlib
import json
import math
from dataclasses import replace
from pathlib import Path

from PIL import Image

from build import CELL, PIVOT, clamp_palette
from draw import Cell
from rigs import Pose, paint

ROOT = Path(__file__).resolve().parents[1]
PROFILE_PATH = ROOT / 'source' / 'profiles.json'
FLOOR = {'stamp', 'ring', 'ridge', 'cross'}
AMMO = {'bow','needle','rail','spear','orb'}

# Authored tell, release and recovery key poses. Values represent local body
# weight, compression, hand extension, device angle and opening at each beat.
BEATS = {
    'draw':   ((5, 2,-4, .20,.35),(12, 1,-11,.09,1),(-8, 1,17,-.02,1),(4,4, 1,-.23,.35)),
    'hinge':  ((1,-5, 2,-.29,.32),(3,-2,9,.34,1),(-4, 4,13,-.05,1),(5,5,-2,-.45,.33)),
    'bank':   ((7,-6, 0, .27,.46),(11,-14,-5,-.43,.90),(-7,-8,16,.12,1),(4,5,-3,.48,.38)),
    'coil':   ((5, 5,-4,-.39,.41),(12, 7,-9,.62,.84),(-10, 2,20,-.01,1),(2,7,2,-.21,.49)),
    'stamp':  ((1,-4, 1, .45,.40),(5,-8,-3,1.10,.90),(-4,19,14,-1.30,1),(-3,12,8,-1.07,.50)),
    'heft':   ((4, 4,-4, .42,.26),(12,-10,-3,1.15,.94),(-8, 9,19,-.12,1),(1,12,5,-.79,.44)),
    'feint':  ((-6,-2, 8,-.43,.64),(9,-2,4,.45,.92),(-7, 5,14,-.07,1),(1,2,6,.15,.29)),
    'charge': ((4, 8,-4,-.16,.24),(8,13,-8,-.38,.85),(-13,-4,23,-.05,1),(-5,3,5,-.18,.39)),
    'peel':   ((2, 2, 2, .15,.27),(6,-2,9,.43,.96),(-6,4,15,-.14,1),(3,2,4,-.48,.64)),
    'lunge':  ((3, 8,-2,-.18,.29),(6,11,-4,-.31,.70),(-15,-2,24,.03,1),(-10,7,7,-.19,.49)),
    'fling':  ((3, 0, 1,-.36,.49),(10,-5,-6,.87,.99),(-9, 5,17,.11,1),(-5,8,1,-.64,.37)),
    'brace':  ((3, 8,-3, .31,.47),(4,12,4,.13,.91),(-2,7,11,-.21,1),(6,13,2,-.38,.41)),
    'recoil': ((3,-3, 6, .33,.41),(3,-7,12,.22,.92),(9, 5,7,.04,1),(12,9,-3,.51,.40)),
    'turn':   ((-4, 3, 1,-.46,.34),(9,1,5,.54,1),(-7,-3,16,.15,1),(6,7,3,-.46,.60)),
    'dip':    ((2, 4,-2,-.31,.27),(5,11,1,-.54,.84),(-7,9,13,-.21,1),(1,6,2,-.47,.42)),
    'crank':  ((4, 2,-4, .54,.37),(7, 4,3,-.28,1),(-6, 5,16,.11,1),(4,5,-3,.65,.35)),
}

SHOTS = {
    'shard': '#f0c79c', 'dart': '#e5dcab', 'ember': '#efac75', 'ball': '#c8ad8d',
    'hook': '#e3bf87', 'disc': '#c9c1a6', 'barb': '#cadb9c', 'spike': '#ddd0b7',
    'spark': '#f4d8ab', 'ribbon': '#d9bea7', 'water': '#b9d7d5', 'ink': '#b19ac2',
}


def pose(key, *, aim=0, fold=0, loaded=True, charged=False):
    x,y,reach,angle,opening=key
    return Pose(x,y,reach,angle+aim,opening,fold,loaded,charged)


def mid(a,b,t):
    return tuple(x+(y-x)*t for x,y in zip(a,b))


def round_ms(value):
    return max(60, round(value/10)*10)


def rhythm(count, weights):
    beats = [round_ms(count*v/sum(weights)) for v in weights]
    beats[-1] += count-sum(beats)
    return beats


def neutral(profile, change=0):
    # Width and stance keep silhouettes distinct even at rest.
    pose_index = profile['stance'][2] * .013
    return (change*.9, change*1.7, -2+change, pose_index+change*.07, .12+change*.025)


def aim_angle(zones):
    return .3 - sum(z//3 for z in zones)/len(zones)*.31


def derive(profile):
    sequence = []
    contracts = []

    def add(name, body, frames, loop=False):
        sequence.append((name,body,frames,loop))

    add('idle',profile,[(190,pose(neutral(profile,0))),(130,pose(neutral(profile,1))),
                        (150,pose(neutral(profile,-1)))],loop=True)
    phase2 = {**profile, **profile['phase2']} if 'phase2' in profile else None
    active_phase = 1
    script = []
    for i, p in enumerate(profile['patterns']):
        phase = p.get('phase', 2 if phase2 and i == len(profile['patterns'])-1 else 1)
        if len(p['zones'])>1 and p['travel'] not in FLOOR | {'return'}:
            for j, zone in enumerate(p['zones']):
                script.append({**p, 'phase':phase, 'zones':[zone],
                               'tellMs':max(420,p['tellMs']-j*140), 'beat':j})
        else:
            script.append({**p, 'phase':phase})
    for i,p in enumerate(script):
        phase = p['phase']
        body = phase2 if phase==2 else profile
        if phase==2 and active_phase==1:
            add('transition',profile,[(130,pose(neutral(profile,1),fold=.08)),
                (130,pose((8,12,-5,-.25,.36),fold=.18)),
                (140,pose((3,15,2,-.62,.7),fold=.27))])
            add('transition',body,[(130,pose((3,16,1,-.77,.71),fold=.32)),
                                   (150,pose((0,10,2,-.25,.41),fold=.17))])
            add('phase2Idle',body,[(150,pose(neutral(body,.3),fold=.14)),
                                   (140,pose(neutral(body,1.15),fold=.16))],loop=True)
        active_phase = phase
        suffix = str(i+1) if i else ''
        names = dict(tell='tell'+suffix, release='release'+suffix, recovery='recover'+suffix)
        pre,lock,send,recover = BEATS[p.get('pose',body['pose'])]
        aim = -0.10 if p['travel'] in FLOOR else aim_angle(p['zones'])
        anticipation = rhythm(p['tellMs'],(2,2,2,3))
        base=neutral(body,.3)
        tel=[base,mid(base,pre,.78),pre,lock]
        add(names['tell'],body,[(dur,pose(key,aim=aim,charged=j>=2))
                              for j,(dur,key) in enumerate(zip(anticipation,tel,strict=True))])
        launch = p['flightMs']
        returning=p['travel']=='return'
        detachable=returning or body['device'] in AMMO
        burst=p.get('burstCount',1)
        release=[]
        for j in range(burst):
            key=mid(send,lock,min(.32,j*.13))
            release.append((90,pose(key,aim=aim,loaded=not detachable,charged=True)))
            release.append((100 if burst==1 else 80,
                pose(mid(key,recover,.38),aim=aim,loaded=not detachable or j<burst-1)))
        follow = max(420, launch+130)
        if returning:
            follow=max(530,round_ms(launch*1.78))
        add(names['release'],body,release)
        rests=rhythm(follow,(2,2,2,2))
        reattach=sum(dur for dur,_ in release)+sum(rests[:3])
        if returning and reattach<=launch+80:
            raise ValueError(f'Invalid return time for {p!r}')
        add(names['recovery'],body,[(rests[0],pose(recover,aim=aim,loaded=not detachable)),
            (rests[1],pose(mid(recover,base,.42),aim=aim*.34,loaded=not detachable)),
            (rests[2],pose(mid(recover,base,.74),aim=aim*.12,loaded=not detachable)),
            (rests[3],pose(neutral(body,0)))])
        contract = {**names, **p, 'phase':phase, 'ink':SHOTS[p['shot']],
                    'response':'avoid' if p['travel'] in FLOOR else 'intercept'}
        if returning:
            contract['reattachMs']=reattach
            if len(p['zones'])>=2:
                contract['secondContactMs']=round_ms((launch+reattach)*.5)
        elif len(p['zones'])>1 and p['travel'] not in FLOOR:
            contract['intervalMs']=max(100,min(150,(sum(rests)+190-launch-100)//(len(p['zones'])-1)))
        contracts.append(contract)

    residual = phase2 or profile
    h=profile['stature']
    hurt = [(90,pose((11,4,-4,-.16,.52),fold=.08)),
            (130,pose((9,10,0,-.63,.71),fold=.24)),
            (140,pose((5,8,-2,-.35,.54),fold=.13))]
    fallen = [(110,pose((8,12,1,-.52,.40),fold=.35)),
              (120,pose((4,20,4,-.91,.34),fold=.55)),
              (150,pose((1,24,7,-1.15,.25),fold=.76)),
              (190,pose((-7,27,12,-1.42,.16),fold=.92)),
              (230,pose((-9,29,11,-1.47,.10),fold=1))]
    if h>=118:
        # Larger machinery and tall silhouettes carry their landing weight longer.
        fallen[-1]=(350,fallen[-1][1])
    add('hurt',residual,hurt)
    add('defeat',residual,fallen)
    return sequence,contracts


def source_hashes():
    names=('series.py','rigs.py','devices.py','draw.py')
    return {name:hashlib.sha256((ROOT/'source'/name).read_bytes()).hexdigest() for name in names}


def pack(enemy, profile, folder):
    enemy_id=enemy['id']
    sequence,contracts=derive(profile)
    count=sum(len(poses) for _,_,poses,_ in sequence)
    columns=6
    sheet=Image.new('RGBA',(CELL*columns,CELL*math.ceil(count/columns)))
    animations={}
    loops={}
    index=0
    release_rows={c['release']:c.get('burstCount',1) for c in contracts}
    for action,body,poses,loop in sequence:
        frames=animations.setdefault(action,[])
        loops[action]=loop
        for duration, key in poses:
            cell=Cell()
            points=paint(cell,body,key)
            x=index%columns*CELL
            y=index//columns*CELL
            box=cell.image.getbbox()
            if not box or not (5<=box[0]<box[2]<=155 and 5<=box[1]<box[3]<=146):
                raise ValueError(f'{enemy_id} {action}[{len(frames)}] unsafe cell bounds {box}')
            sheet.paste(cell.image,(x,y))
            frame=dict(index=index,rect=[x,y,CELL,CELL],ms=duration,foot=PIVOT,bbox=box,
                       contact=points['contact'],tether=points['tether'])
            if action in release_rows and len(frames)%2==0 and len(frames)//2<release_rows[action]:
                frame['release']=points['release']
            frames.append(frame)
            index+=1
    sheet, palette = clamp_palette(sheet)
    directory=folder/enemy_id
    directory.mkdir(parents=True,exist_ok=True)
    atlas=directory/'atlas.png'
    sheet.save(atlas,optimize=True)
    manifest=dict(id=enemy_id,status='review-candidate',atlas='atlas.png',gif='playback.gif',cell=[CELL,CELL],
        atlasSize=sheet.size,pivot=PIVOT,facing='left',opaquePaletteSize=palette,
        footMeaning='ground shadow (airborne at idle)' if profile['rig']=='wing' else 'fixed ground contact',
        source=dict(type='original',path='../../source/profiles.json',entry=enemy_id,
                    sha256=source_hashes(),
                    profileSha256=hashlib.sha256(json.dumps(profile,sort_keys=True,separators=(',',':')).encode()).hexdigest(),
                    externalArtFiles=[]),
        loop=loops,animations=animations,patterns=contracts,
        combat=dict(closeClearance=max(0,round((80-min(f['bbox'][0] for f in animations['tell']))*1.25-53)),
                    setback=profile.get('setback',0)),
        atlasSha256=hashlib.sha256(atlas.read_bytes()).hexdigest())
    (directory/'manifest.json').write_text(json.dumps(manifest,ensure_ascii=False,separators=(',',':'))+'\n')


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('family')
    args=parser.parse_args()
    roster=json.loads((ROOT/'roster.json').read_text())
    profiles=json.loads(PROFILE_PATH.read_text())
    families=[family['id'] for family in roster['families']]
    folder=ROOT/f'batch-{families.index(args.family)+2:02d}-{args.family}'
    for enemy in roster['enemies']:
        if enemy['family']==args.family and enemy['batch']!=1:
            profile=profiles[enemy['id']]
            actual=set(zone for pattern in profile['patterns'] for zone in pattern['zones'])
            if set(enemy['targetZones'])!=actual:
                raise ValueError(f'{enemy["id"]} attack sockets differ from roster: {actual}')
            pack(enemy,profile,folder)
            print(enemy['id'], flush=True)


if __name__=='__main__':
    main()

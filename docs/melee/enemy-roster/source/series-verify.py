"""Validate full pack coverage, source hashes, contact states, output sizes, and silhouette evidence."""
import argparse
import hashlib
import json
from collections import Counter
from pathlib import Path

from PIL import Image, ImageChops, ImageDraw

from series import FLOOR, PROFILE_PATH, ROOT, source_hashes
from verify import BOSS, REQUIRED, check, pack as verify_representative, read

RANGED_TRAVEL = {
    'projectile': {'straight', 'arc', 'skip', 'slide', 'bell', 'kite', 'bead', 'glass'},
    'tetheredProjectile': {'return', 'reel'},
    'projectedWave': {'beam', 'cone'},
    'remoteZone': FLOOR,
}


def verify_ranged(enemy, manifest):
    sectors = {travel: mode for mode, modes in RANGED_TRAVEL.items() for travel in modes}
    travels = {pattern['travel'] for pattern in manifest['patterns']}
    name = enemy['id']
    check(enemy['combatRole'] == 'ranged' and travels and travels <= sectors.keys(),
          name + ': only ranged damage delivery is allowed')
    check({sectors[travel] for travel in travels} == set(enemy['damageDelivery']),
          name + ': ranged delivery does not match the roster')


def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def frame_alpha(sheet, frame):
    x,y,w,h=frame['rect']
    return sheet.crop((x,y,x+w,y+h)).getchannel('A')


def verify_series(enemy, path, profile, evidence):
    name=enemy['id']
    m=read(path)
    files=path.parent
    check(m['id']==name and m['facing']=='left' and m['pivot']==[80,144] and m['cell']==[160,160],
          name+': invalid actor contract')
    check(m['source']['entry']==name and m['source']['sha256']==source_hashes(),
          name+': source revision mismatch')
    check(m['source']['profileSha256']==hashlib.sha256(json.dumps(profile,sort_keys=True,separators=(',',':')).encode()).hexdigest(),
          name+': author profile changed without a rebuild')
    check(m['status']=='review-candidate' and (files/m['source']['path']).is_file(),
          name+': missing source')
    check(m['atlasSha256']==sha(files/'atlas.png'),name+': atlas checksum mismatch')
    check(evidence['manifestSha256']==sha(path),name+': stale mobile evidence')
    check({clip['state'] for clip in evidence['samples']}==set(m['animations']),name+': browser omitted action')
    check(REQUIRED<=set(m['animations']),name+': absent required action')
    check(set(m['loop'])==set(m['animations']) and {s for s,loop in m['loop'].items() if loop}
          ==({'idle','phase2Idle'} if enemy['tier']=='boss' else {'idle'}),name+': loop contract')
    verify_ranged(enemy, m)
    check(set(z for pat in m['patterns'] for z in pat['zones'])==set(enemy['targetZones']),
          name+': wrong attack sockets')
    check(len(evidence['patterns'])==len(m['patterns']),name+': missing browser contact')
    if enemy['tier']=='boss':
        check(BOSS<=set(m['animations']) and {p['phase'] for p in m['patterns']}=={1,2},
              name+': missing boss transition or phase')
        check('phase2' in profile and (profile['device']!=profile['phase2']['device'] or
              profile['rig']!=profile['phase2'].get('rig',profile['rig'])),name+': phase gear does not change')
    if enemy['tier']=='normal':
        check(len(m['patterns'])==1,name+': expected one normal pattern')
    for i, pattern in enumerate(m['patterns']):
        row=m['animations'][pattern['release']]
        check(sum('release' in frame for frame in row)==pattern.get('burstCount',1),name+': missing event origin')
        check(pattern['response']==('avoid' if pattern['travel'] in FLOOR else 'intercept'),name+': response')
        check(evidence['outcomes']['hit'][i]=='hit' and evidence['outcomes']['guard'][i]
              ==('avoid' if pattern['travel'] in FLOOR else 'guard'),name+': guard/hit evidence')
        proof=evidence['patterns'][i]
        check(len(proof['shots'])==pattern.get('burstCount',1),name+': burst evidence')
        check(all(s['contact']<proof['finish'] for s in proof['shots']),name+': late contact')
        if pattern.get('burstCount',1)>1:
            check(all(b['launch']-a['launch']==170 for a,b in zip(proof['shots'],proof['shots'][1:])),
                  name+': burst cadence')
        if pattern['travel']=='return':
            check(pattern['flightMs']<pattern['reattachMs'],name+': invalid tether reattach')
    with Image.open(files/'atlas.png') as atlas:
        check(atlas.mode=='RGBA' and list(atlas.size)==m['atlasSize'],name+': invalid atlas')
        colors={rgba for _,rgba in atlas.getcolors(atlas.width*atlas.height) if rgba[3]}
        check(len(colors)==m['opaquePaletteSize']<=48,name+': palette budget')
        remaining=atlas.getchannel('A').copy()
        seen=set()
        for action,frames in m['animations'].items():
            distinct=set()
            for frame in frames:
                x,y,w,h=frame['rect']
                index=frame['index']
                check(w==h==160 and x%160==y%160==0 and x==index%6*160 and y==index//6*160 and
                      x+w<=atlas.width and y+h<=atlas.height and index not in seen,name+': invalid frame rectangle')
                check(frame['foot']==[80,144] and frame['ms']>=60 and frame['ms']%10==0,name+': foot or timing')
                check(all(4<=round(x)<=155 and 4<=round(y)<=146 for x,y in
                          [frame['contact'],frame['tether'],frame.get('release',frame['contact'])]),name+': invalid socket')
                alpha=frame_alpha(atlas,frame)
                bbox=alpha.getbbox()
                alpha_counts=alpha.histogram()
                check(bbox and list(bbox)==frame['bbox'] and 5<=bbox[0]<bbox[2]<=155 and
                      5<=bbox[1]<bbox[3]<=146 and not sum(alpha_counts[1:255]),name+': bad cell edge or alpha')
                remaining.paste(0,(x,y,x+w,y+h))
                distinct.add(hashlib.sha256(atlas.crop((x,y,x+w,y+h)).tobytes()).digest())
                seen.add(index)
            check(len(distinct)>=2,name+': static action '+action)
        check(seen==set(range(len(seen))) and remaining.getbbox() is None,name+': extra or missing frames')
    with Image.open(files/'playback.gif') as gif:
        check(gif.size==(200,160) and gif.info['loop']==0 and gif.n_frames>=len(m['animations'])*2,
              name+': incomplete GIF')
    atlas_bytes=(files/'atlas.png').stat().st_size
    gif_bytes=(files/'playback.gif').stat().st_size
    check(atlas_bytes<384*1024 and gif_bytes<300*1024 and gif_bytes==evidence['gifBytes'], name+': size budget')
    return {'frames':len(seen),'atlasBytes':atlas_bytes,'gifBytes':gif_bytes}


def lineup(entries, paths, write):
    reports={}
    out=ROOT/'series'
    for action in ('idle','tell'):
        silhouettes={}
        sheet=Image.new('RGB',(8*160,10*157),'#253130')
        face=ImageDraw.Draw(sheet)
        for i,entry in enumerate(entries):
            path=paths[entry['id']]
            m=read(path)
            frame=m['animations'][action][-1]
            with Image.open(path.parent/'atlas.png') as atlas:
                alpha=frame_alpha(atlas,frame)
            silhouettes[entry['id']]=alpha
            row,col=divmod(i,8)
            flat=Image.new('RGB',alpha.size,'#e4d6bb')
            sheet.paste(flat,(col*160,row*157),alpha)
            face.text((col*160+8,row*157+145),entry['id'],fill='#e4d6bb')
        near=[]
        ids=list(silhouettes)
        for i,name in enumerate(ids):
            first=silhouettes[name]
            for other in ids[i+1:]:
                mask=silhouettes[other]
                intersection=ImageChops.darker(first,mask).histogram()[255]
                union=ImageChops.lighter(first,mask).histogram()[255]
                if union and intersection/union>=.83:
                    near.append([name,other,round(intersection/union,3)])
        reports[action]=sorted(near,key=lambda pair:-pair[2])
        if write:
            out.mkdir(exist_ok=True)
            sheet.save(out/('silhouettes-'+action+'.png'),optimize=True)
    return reports


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--family',help='Check one staged family while it is produced')
    parser.add_argument('--write',action='store_true',help='Write the completed 80-actor proof sheets and report')
    args=parser.parse_args()
    roster=read(ROOT/'roster.json')
    profiles=read(PROFILE_PATH)
    entries=roster['enemies']
    check(len(entries)==80 and Counter(e['tier'] for e in entries)=={'boss':10,'elite':30,'normal':40},'roster counts')
    paths={p.parent.name:p for p in ROOT.glob('batch-*/*/manifest.json')}
    new=[e for e in entries if e['batch']!=1]
    check({e['id'] for e in new}==set(profiles),'incorrect original profile coverage')
    if args.family:
        new=[e for e in new if e['family']==args.family]
        check(bool(new),'unknown family')
    else:
        check(set(paths)=={e['id'] for e in entries},'all 80 packs required')
    reports={}
    batch_reports={}
    for e in new:
        p=paths[e['id']]
        directory=p.parents[1]
        if directory not in batch_reports:
            batch=read(directory/'browser-checks.json')
            check(batch['viewport']==[844,390],directory.name+': mobile resolution')
            check(0<(directory/'mobile-keyposes.webp').stat().st_size<2*1024*1024,directory.name+': mobile sheet size')
            batch_reports[directory]=batch['ids']
        reports[e['id']]=verify_series(e,p,profiles[e['id']],batch_reports[directory][e['id']])
    if not args.family:
        check(all(e['status']['spriteProduced'] for e in entries),'asset registry not up to date')
        reference=read(ROOT/'batch-01'/'browser-checks.json')
        for e in entries:
            if e['batch']==1:
                verify_ranged(e, read(paths[e['id']]))
                frames, atlas_bytes, gif_bytes = verify_representative(e,reference[e['id']])
                reports[e['id']]={'frames':frames,'atlasBytes':atlas_bytes,'gifBytes':gif_bytes}
    result={'actors':len(reports),'frames':sum(item['frames'] for item in reports.values()),'packs':reports}
    if not args.family:
        result['nearSilhouettes']=lineup(entries,paths,args.write)
        if args.write:
            (ROOT/'series'/'verification.json').write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n')
    print(json.dumps(result,ensure_ascii=False))


if __name__=='__main__':
    main()

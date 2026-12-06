"""Encode native-scale playback GIFs for one family and label-free mobile evidence."""
import argparse
import json
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

from series import FLOOR, ROOT


def playback(manifest, directory):
    # The pose GIFs stay small by cropping the transparent 160×160 slot onto its
    # native logical size. Mobile captures are separate from these GIFs.
    backdrop = '#212a2a'
    frames, durations = [], []
    attack_effect = {p['release']:p for p in manifest['patterns']}
    atlas = Image.open(directory / 'atlas.png').convert('RGBA')
    actions=['idle']
    phase=1
    for pattern in manifest['patterns']:
        if pattern['phase']==2 and phase==1:
            actions.extend(['transition','phase2Idle'])
            phase=2
        actions.extend([pattern['tell'],pattern['release'],pattern['recovery']])
    actions.extend(['hurt','defeat'])
    if len(actions)!=len(set(actions)):
        raise ValueError(f'{manifest["id"]}: action skipped or duplicated')
    for action in actions:
        clips=manifest['animations'][action]
        for i, frame in enumerate(clips):
            x,y,w,h=frame['rect']
            cell=atlas.crop((x,y,x+w,y+h))
            background=Image.new('RGB',(200,160),backdrop)
            d=ImageDraw.Draw(background)
            d.line((0,144,199,144),fill='#59605a')
            d.ellipse((89,141,111,146),fill='#191e20')
            background.paste(cell,(20,0),cell.getchannel('A'))
            if action in attack_effect and 'release' in frame:
                media=attack_effect[action]
                ax,ay=frame['release']
                ax+=20
                ink=media['ink']
                if media['travel'] in FLOOR:
                    d.line([(ax-2,144),(ax-9,142),(ax-15,144),(ax-22,141)],fill=ink,width=2)
                    d.line([(ax-18,141),(ax-24,135),(ax-25,135),(ax-25,143)],fill=ink,width=1)
                elif media['travel']=='swipe':
                    d.arc((ax-20,ay-10,ax+15,ay+17),100,255,fill=ink,width=2)
                else:
                    d.polygon([(ax-9,ay),(ax-3,ay-2),(ax+2,ay),(ax-3,ay+2)],fill=ink)
            frames.append(background)
            durations.append(frame['ms'])
    durations[-1]+=400
    frames[0].save(directory / 'playback.gif', save_all=True, append_images=frames[1:],
                   duration=durations,loop=0,disposal=1,optimize=True)


def record(family, capture):
    folder=next(ROOT.glob(f'batch-*-{family}'))
    mobile=json.loads((capture/'mobile.json').read_text())
    summary={}
    for enemy_id, sample in mobile['ids'].items():
        directory=folder/enemy_id
        manifest=json.loads((directory/'manifest.json').read_text())
        playback(manifest,directory)
        summary[enemy_id]={**sample,'gifBytes':(directory/'playback.gif').stat().st_size}
    merged = Image.new('RGB',(422*3,195*len(summary)), '#101415')
    for i,enemy_id in enumerate(summary):
        for j,kind in enumerate(('tell-1','release-1','contact-1')):
            with Image.open(capture/enemy_id/(kind+'.png')) as full:
                image=full.resize((422,195),Image.Resampling.NEAREST)
                merged.paste(image,(j*422,i*195),image.getchannel('A'))
    merged.save(folder/'mobile-keyposes.webp',lossless=True,method=4)
    first=next(iter(summary))
    with Image.open(capture/first/'tell-1.png') as image:
        image.save(folder/'mobile-844x390.webp',lossless=True,method=4)
    (folder/'browser-checks.json').write_text(json.dumps({**mobile,'ids':summary},ensure_ascii=False,separators=(',',':'))+'\n')


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('family')
    parser.add_argument('capture',type=Path)
    args=parser.parse_args()
    record(args.family,args.capture)

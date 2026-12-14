from pathlib import Path
import sys,os,json,subprocess,hashlib,tempfile,shutil
from PIL import Image
here=Path(__file__).resolve().parent
base=Path(os.environ.get('OUT','artifacts/kinetic')).resolve()
ffmpeg=os.environ.get('FFMPEG') or shutil.which('ffmpeg')
read=lambda p:json.loads(p.read_text('utf8'))
save=lambda p,d:p.write_text(json.dumps(d,ensure_ascii=False,indent=2),'utf8')
checksum=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
def convert(samples,target,durations):
    # One palette per clip keeps stationary HUD and background colors stable.
    # Estimate it from a subsample. Encode every original frame at full size.
    w,h=192,108
    swatches=Image.new('RGB',(w,h*len(samples)))
    frames=[]
    for i,path in enumerate(samples):
        with Image.open(path) as source:
            rgb=source.convert('RGB')
            swatches.paste(rgb.resize((w,h),Image.Resampling.NEAREST),(0,h*i))
            frames.append(rgb)
    palette=swatches.quantize(colors=256,method=Image.Quantize.FASTOCTREE)
    for i,frame in enumerate(frames):
        frames[i]=frame.quantize(palette=palette,dither=Image.Dither.NONE)
    assert len(durations)==len(frames)>4
    frames[0].save(target,save_all=True,append_images=frames[1:],duration=durations,loop=0,disposal=1,optimize=False)
    with Image.open(target) as test:
        assert test.n_frames>4
        test.seek(test.n_frames-1)
        test.load()
        return {'file':target.name,'frames':test.n_frames,'width':test.width,'height':test.height,'duration':sum(durations),'bytes':target.stat().st_size,'sha256':checksum(target)}
def render(key):
    d=base/key
    j=read(d/'journal.json'); c=read(d/'capture.json')
    obs=j['observed'];fighter=j['fighter'];name=obs['name']; pose=obs['pose']
    n=obs['fight'];turn=obs['turn'];target=j['battles'][n-1]['turns'][turn-1]
    assert target['reserve']=='true' and name in target['mastery']
    raw=read(d/('fight-'+str(n)+'.json'))['log'][turn-1]
    assert raw['plan']['mastery']==name and raw['hp']==[target['after'],target['afterEnemy']]
    f=c['frames']
    actions=[i for i,x in enumerate(f) if x['pose'].startswith(('hero-turn-','hero-plant-','hero-mastery-'))]
    first=max(0,actions[0]-1); end=min(len(f),actions[-1]+4)
    strikes=[i for i in actions if (f[i].get('edge') or {}).get('phase')=='strike']
    assert strikes and all(len(x['dots'])==9 for x in f)
    contact=strikes[0]
    grounded=[abs(f[i]['foot']['x']-f[i]['foot']['target']) for i in actions if f[i].get('foot') and 'target' in f[i]['foot']]
    cells=[i for i in actions if not i or f[i]['pose']!=f[i-1]['pose']]
    # Keep cumulative scene time. Avoid browser-specific delays on 10 ms GIF frames.
    def timings(indices):
        elapsed=0
        result=[]
        for b in indices[1:]:
            due=round((f[b]['t']-f[indices[0]]['t'])*100)*10
            duration=max(20,due-elapsed)
            result.append(duration)
            elapsed+=duration
        return result+[380]
    paths=lambda indices:[d/'frames'/f'{i}.png' for i in indices]
    combat=list(range(first,end))
    share=sorted(set([first,*cells,end-1]))
    artifacts={}
    artifacts['action']=convert(paths(combat),d/'action.gif',timings(combat))
    artifacts['compact']=convert(paths(share),d/'share.gif',timings(share))
    if not os.environ.get('SKIP_VIDEO'):
        clock={i[1]:i[0] for i in j['steps'] if i[1] in ('draw','mastery','fired','complete')}
        a=max(0,clock.get('draw',clock['mastery']-300)-40)
        b=clock['fired']+100
        fps=12
        if not ffmpeg:raise ValueError('ffmpeg not found. Set FFMPEG to a valid path.')
        with tempfile.TemporaryDirectory(dir=d) as tmp:
            scratch=Path(tmp)
            run=[str(ffmpeg),'-loglevel','error','-nostdin','-ss',str(a/1000),'-i',str(d/'play.webm'),'-t',str((b-a)/1000),'-r',str(fps),'-s','576x324','-c:v','png','-compression_level','1',str(scratch/'%04d.png')]
            subprocess.run(run,check=True,creationflags=getattr(subprocess,'CREATE_NO_WINDOW',0))
            pathsVid=sorted(scratch.glob('*.png'))
            assert len(pathsVid)>15
            artifacts['live']=convert(pathsVid,d/'live.gif',[10*(round(100*(i+1)/fps)-round(100*i/fps)) for i in range(len(pathsVid))])
            artifacts['live']['startVideoMs']=a
            artifacts['live']['endVideoMs']=b
            for dst,ix in [('start',2),('mid',len(pathsVid)//2),('finish',-2)]:
                (d/('sample-'+dst+'.png')).write_bytes(pathsVid[ix].read_bytes())
        artifacts['video']={'file':'play.webm','sha256':checksum(d/'play.webm'),'bytes':(d/'play.webm').stat().st_size}
    mismatch=bool(j.get('designed')!=j.get('observedPoses'))
    rows={'key':key,'fighter':fighter,'seed':j['seed'],'doctrine':j['doctrine'],'lane':j['lane'],'enemy':j['battles'][n-1]['enemy'],'fight':n,'turn':turn,'skill':name,'pose':pose,'inputs':target['inputs'],'connect':target.get('connect'),'hand':target['hand'],'actual':raw,'hpBefore':[target['hp'],target['enemyHP']],'hpTimeline':[x for x in c['cues'] if x['type']=='hp'],'hpShown':c['hp'],'labels':c['labels'],'turns':sum(len(row['turns']) for row in j['battles']),'wins':len(j['battles']),'nativeMasteries':j.get('native'),'nativeShots':c['contacts'],'frames':len(f),'liveBodyCount':min(len(x['dots']) for x in f),'motionCells':[f[i]['pose'] for i in cells],'poseMismatch':mismatch,'maxFootError':round(max(grounded,default=-1),3),'startIndex':actions[0],'strikeIndex':contact,'strikeMs':round(1000*(f[contact]['t']-f[actions[0]]['t'])),'endIndex':actions[-1],'strikeImage':'frames/'+str(contact)+'.png','artifacts':artifacts,'errors':j['errors']}
    save(d/'summary.json',rows)
    print(key,name,'video+gif',round(sum(x['bytes']for x in artifacts.values())/1e6,1),'MB',len(cells),'unique cues','foot',rows['maxFootError'],'mis',mismatch,flush=True)
if __name__=='__main__':
    for key in sys.argv[1:]:
        render(key)

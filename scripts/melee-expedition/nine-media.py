"""Transcode unretimed Playwright WebM (25 fps) at half the frame rate and package the proofs."""
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import os,sys,subprocess,tempfile
from zipfile import ZipFile,ZIP_STORED,ZIP_DEFLATED
from PIL import Image
sys.path.append(str(Path(os.environ.get('MELEE_ROOT','.'))/'scripts/melee-expedition'))
from clips import convert,read,save,checksum,ffmpeg

base=Path(os.environ.get('OUT','artifacts/practice'))
names={'karna':'카르나','sera':'세라','ines':'이네스','liv':'리브','hero':'검은 검사'}

def render(row):
    folder=base/row['name']
    vid=folder/'play.webm'
    assert checksum(vid)==row['videoSHA256']
    data=read(folder/'record.json')
    ms=max(0,data['startTurnMs']-1750)
    with tempfile.TemporaryDirectory(dir=folder) as temp:
        out=Path(temp)
        cmd=[ffmpeg,'-loglevel','error','-nostdin','-ss',str(ms/1000),'-i',str(vid),
             '-r','12.5','-s','576x324','-c:v','png','-compression_level','1',str(out/'%04d.png')]
        subprocess.run(cmd,check=True,creationflags=getattr(subprocess,'CREATE_NO_WINDOW',0))
        frames=sorted(out.glob('*.png'))
        assert len(frames)*80>data['endTurnMs']-ms-400
        info=convert(frames,folder/'live.gif',[80]*len(frames))
    with Image.open(folder/'live.gif') as gif:
        total=0
        for i in range(gif.n_frames):
            gif.seek(i)
            gif.load()
            total+=gif.info['duration']
        assert total==info['duration']
    print(row['name'],info['frames'],info['duration'],info['bytes'],flush=True)
    return {'name':row['name'],'startMs':ms,'videoBytes':vid.stat().st_size,**info}

def main():
    index=read(base/'nine-results.json')
    rows=index['runs']
    assert not index['review'],index['review']
    assert ffmpeg,'Set FFMPEG path'
    with ThreadPoolExecutor(max_workers=int(os.environ.get('GIF_JOBS','2'))) as pool:
        metrics=list(pool.map(render,rows))
    save(base/'nine-media.json',metrics)
    for title,src in [('nine-live','live.gif'),('nine-videos','play.webm'),('nine-logs',None)]:
        zip_path=base/(title+'.zip')
        with ZipFile(zip_path,'w',compression=ZIP_STORED) as z:
            z.write(base/'nine-media.json','nine-media.json',compress_type=ZIP_DEFLATED)
            z.write(base/'nine-results.json','nine-results.json',compress_type=ZIP_DEFLATED)
            text=['완성 덱에서 9연타 도전을 골라 1턴을 자동 조작한 기록입니다.',
                  '세 장은 추천 배치입니다. 두 장은 연결을 끊어 가드, 패링, 피격을 한 턴에서 비교합니다.',
                  '피격이 있으면 9존 연속 방어 문구가 뜨지 않습니다. 완성기 조건은 별도로 판정합니다.',
                  '원정 녹화는 별도 파일로 제공합니다.','']
            for i,row in enumerate(rows,1):
                k=row['name']
                d=base/k
                label=f"{i:02} {names[k.split('-')[0]]} · "+('2장' if row['control'] else '3장')
                text.extend([label,' → '.join(f"{card}({zone})" for card,zone in row['cards']),
                             ' · '.join(o['result'] for o in read(d/'record.json')['outcomes']),
                             '남은 체력 '+str(row['hp'][0]),''])
                if src:
                    z.write(d/src,label+Path(src).suffix)
                else:
                    for filename in ['record.json','audit.json','draw.png','plan.png','after.png']:
                        z.write(d/filename,k+'/'+filename,compress_type=ZIP_DEFLATED)
                    for f in (d/'textures').glob('*.png'):
                        z.write(f,k+'/textures/'+f.name)
            z.writestr('안내.txt','\r\n'.join(text).encode('utf-8-sig'),compress_type=ZIP_DEFLATED)
        with ZipFile(zip_path) as z:assert z.testzip() is None
        print(zip_path.name,zip_path.stat().st_size)

if __name__=='__main__':main()

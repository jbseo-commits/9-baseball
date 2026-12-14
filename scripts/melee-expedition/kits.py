from clips import base,read
from zipfile import ZipFile,ZIP_STORED,ZIP_DEFLATED
from pathlib import Path
index=read(base/'index.json')
assert len(index['rows'])==20
assert not index['summary']['flagged']
assert index['summary']['formCelsVerified']==140
for title,src,description in [
 ('live-20','live.gif','해당 턴에서 카드를 놓기 시작한 시점부터 결과까지 브라우저 영상을 변환한 GIF입니다. 손패와 체력, 연계 발동 여부를 실제 UI에서 볼 수 있습니다.'),
 ('videos-20','play.webm','각 인물로 새 원정을 시작해 10전 완주까지 플레이한 전체 영상입니다. 해당 완성기의 검수 턴은 1배속으로 보고 다른 턴은 게임의 넘기기 버튼을 사용했습니다.'),
 ('actions-20','action.gif','원정에서 발동한 20종 완성기의 자세와 움직임만 뽑은 GIF입니다. 경기 화면의 캔버스 원본 해상도에 맞춰 게임 내부 시간으로 재생합니다. 브라우저 영상에 포함된 외곽 UI는 표시되지 않습니다.')
]:
    target=base/(title+'.zip')
    detail=['원딜밖에 없는 세계에 근딜로 환생했다','',description,'','플레이 기록은 완주 가능한 20개 시드를 선별해 Chromium 브라우저에서 입력했습니다. 손패와 보상은 실제 원정에서 얻었습니다. 승률 추정에는 사용하지 마세요.','']
    with ZipFile(target,'w',ZIP_STORED) as z:
        for i,row in enumerate(index['rows'],1):
            name=f"{i:02d} {row['fighter']} - {row['mastery']}"
            cards=' → '.join(c['name']+(f"({c['location']})" if c.get('location') else '')for c in row['cards'])
            detail+=[name,f"시드 {row['seed']} · {row['deck']} · {row['fight']}전 {row['turn']}턴",cards,'']
            z.write(base/row['key']/src,name+Path(src).suffix)
        z.write(base/'index.json','index.json',compress_type=ZIP_DEFLATED)
        z.writestr('플레이 기록.txt','\r\n'.join(detail).encode('utf-8-sig'),compress_type=ZIP_DEFLATED)
    with ZipFile(target) as z:assert z.testzip() is None
    print(target.name,target.stat().st_size)

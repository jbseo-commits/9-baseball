# 신규 적 80종 로스터

보스 10 · 엘리트 30 · 일반 40. 기존 검사·궁수·석궁수·마법사 4종은 제외했다.
[상세 설계와 상태](roster.json) · [전 계열 모션과 모바일 검수](SERIES.ko.md)
[재작화와 전투 화면 검수](production/README.ko.md)

신규 적은 80종 모두 원거리 딜러다. 주인공 검사만 근접 공격으로 피해를 준다. 적의 피해는 사격, 줄에 매여 날아가는 추, 방출된 파동, 미리 표시된 원격 지면 공격으로 들어온다. 밀착 후엔 적의 장전·재조준·후퇴·짧은 사격과 이미 고정된 지면 표식을 읽는다.

표는 위에서부터 보스 1종, 엘리트 3종, 일반 4종이다. 키는 160도트 셀 안의 계획 체고다. 폐허 관문을 제외한 등장 구역은 가안이다.
표식 회피는 계획 단계에서 표시된 거리 띠를 비우는 설계다. 가드와 패링은 기존 아홉 부위 체계를 따른다.

키포즈·분리 레이어 작업에는 아래 실루엣과 예고를 기준으로 쓰고, 방출 포즈와 공격 부위는 각 재작화 명세에서 확인한다. 로스터 80종의 겨냥 부위는 재작화 명세의 패턴별 겨냥 부위 합집합과 일치한다.

로스터 JSON의 `playableApplied`는 플레이판 적용 기록이다. 재작화 명세의 `art-review-candidate`는 해당 원화 파일의 상태다. 새 키포즈·분리 레이어 납품 현황은 개체별 납품 README에 기록한다.

## 종루 잔해단 · 폐허 관문

신호 종과 순찰 장비가 폐쇄된 관문의 방어 병기가 됐다.

| 적 | 키 | 실루엣 | 예고와 겨냥점 |
| --- | ---: | --- | --- |
| `BELL-B01` 쌍종의 관문지기 · 보스 · [재작화 GIF](production/BELL-B01/playback.gif) · [기존 GIF](batch-01/BELL-B01/playback.gif) · [아틀라스](batch-01/BELL-B01/atlas.png) · [명세](batch-01/BELL-B01/manifest.json) | 128 | 종수레의 앞 망치와 뒤 덧문에 매달린 두 종의 측면 실루엣 | 1상 망치가 뒤로 들어 올려지고 윗종의 입이 가슴선으로 흔들린다. 2상 하부 덧문이 열려 차체가 내려앉고 두 발 앞에 겹고리 바깥선이 잡힌다. **가슴, 왼 다리, 오른 다리** |
| `BELL-E01` 깨어난 종추 · 엘리트 · [재작화 GIF](production/BELL-E01/playback.gif) · [기존 GIF](batch-02-BELL/BELL-E01/playback.gif) · [아틀라스](batch-02-BELL/BELL-E01/atlas.png) · [명세](batch-02-BELL/BELL-E01/manifest.json) | 120 | 종 하나와 긴 체인추, 한쪽으로 기운 높은 몸체 | 원거리에서는 두 번째 체인 당김 뒤, 가까운 거리에서는 첫 당김 뒤 종추가 고정쇠에서 풀린다. 체인이 곧게 펴지는 높이가 오른 어깨(2)를 가리킨다. **오른 어깨** |
| `BELL-E02` 종문 걸쇠꾼 · 엘리트 · [재작화 GIF](production/BELL-E02/playback.gif) · [기존 GIF](batch-02-BELL/BELL-E02/playback.gif) · [아틀라스](batch-02-BELL/BELL-E02/atlas.png) · [명세](batch-02-BELL/BELL-E02/manifest.json) | 116 | 사각 청동 문짝 두 장을 방패처럼 단 넓은 보병 | 덧문 위 걸쇠가 닫힌 뒤 틈이 왼 어깨(0)에 맞춰 정렬된다. 문못은 걸쇠가 다시 열리며 분리된다. **왼 어깨** |
| `BELL-E03` 잔향 운반자 · 엘리트 · [재작화 GIF](production/BELL-E03/playback.gif) · [기존 GIF](batch-02-BELL/BELL-E03/playback.gif) · [아틀라스](batch-02-BELL/BELL-E03/atlas.png) · [명세](batch-02-BELL/BELL-E03/manifest.json) | 125 | 머리 위 작은 종과 허리 방울, 가는 팔다리 | 허리 종을 세 번 흔들되 마지막 떨림 뒤 종구가 머리(1) 선으로 벌어지고 음파가 분리된다. **머리** |
| `BELL-N01` 깨진 종꼬마 · 일반 · [재작화 GIF](production/BELL-N01/playback.gif) · [기존 GIF](batch-02-BELL/BELL-N01/playback.gif) · [아틀라스](batch-02-BELL/BELL-N01/atlas.png) · [명세](batch-02-BELL/BELL-N01/manifest.json) | 74 | 짧은 다리와 기울어진 반쪽 종 | 종 입구가 오른팔(5)을 향하면 해당 팔로 편을 튕긴다. **오른팔** |
| `BELL-N02` 종줄 기어병 · 일반 · [재작화 GIF](production/BELL-N02/playback.gif) · [기존 GIF](batch-02-BELL/BELL-N02/playback.gif) · [아틀라스](batch-02-BELL/BELL-N02/atlas.png) · [명세](batch-02-BELL/BELL-N02/manifest.json) | 68 | 앞이 낮고 등쪽이 긴 네 다리 기어, 목줄과 슬라이드 받침 | 목줄을 당긴 뒤 종편이 받침에서 떨어져 왼 다리(6) 바닥을 향해 정렬된다. **왼 다리** |
| `BELL-N03` 놋쇠 입막이 · 일반 · [재작화 GIF](production/BELL-N03/playback.gif) · [기존 GIF](batch-02-BELL/BELL-N03/playback.gif) · [아틀라스](batch-02-BELL/BELL-N03/atlas.png) · [명세](batch-02-BELL/BELL-N03/manifest.json) | 82 | 둥근 놋쇠 가면, 짧은 망토 | 입막이가 아래로 열리고 복부(7) 방향에 빛이 모인다. **복부** |
| `BELL-N04` 종받침 굴림이 · 일반 · [재작화 GIF](production/BELL-N04/playback.gif) · [기존 GIF](batch-02-BELL/BELL-N04/playback.gif) · [아틀라스](batch-02-BELL/BELL-N04/atlas.png) · [명세](batch-02-BELL/BELL-N04/manifest.json) | 70 | 대형 바퀴 하나와 양쪽 짧은 조절발, 편심 종받침 | 지지대가 들리고 편심 받침이 본체에서 분리될 준비를 한다. 받침은 오른 다리(8) 바닥선에 맞춰진 뒤 튄다. **오른 다리** |

## 비탈 연수단 · 바람깎이 벼랑

건너편 바위까지 닿는 추침과 옆바람을 견디는 천익이 생존 기술이다.

| 적 | 키 | 실루엣 | 예고와 겨냥점 |
| --- | ---: | --- | --- |
| `KITE-B01` 절벽 연수사장 · 보스 · [재작화 GIF](production/KITE-B01/playback.gif) · [기존 GIF](batch-03-KITE/KITE-B01/playback.gif) · [아틀라스](batch-03-KITE/KITE-B01/atlas.png) · [명세](batch-03-KITE/KITE-B01/manifest.json) | 136 | 반달형 쌍조종익과 매달린 거꾸로 된 보조돛, 관절 긴 선회 다리 | 1상 수평 날개를 접으면 드러나는 오른 고리와 왼 고리 순으로 각각 어깨가 고정된다. 2상 중앙 돛살을 장창처럼 내리고 수직 돛으로 하강한다. **왼 어깨, 오른 어깨, 가슴** |
| `KITE-E01` 비탈 연수사 · 엘리트 · [재작화 GIF](production/KITE-E01/playback.gif) · [기존 GIF](batch-01/KITE-E01/playback.gif) · [아틀라스](batch-01/KITE-E01/atlas.png) · [명세](batch-01/KITE-E01/manifest.json) | 60 | 넓은 쓸림 천날개와 어깨에 매단 반대편 추침 | 후퇴 선회로 시작한다. 매달린 반대쪽 어깨의 추침이 분리되어 오른 어깨(2)로 오기 전 가드한다. 이후 기존 전진 경로로 추격해 밀착을 유지한다. 고정된 오른쪽 측면을 읽을 수 있다. **오른 어깨** |
| `KITE-E02` 비단돛 사냥꾼 · 엘리트 · [재작화 GIF](production/KITE-E02/playback.gif) · [기존 GIF](batch-03-KITE/KITE-E02/playback.gif) · [아틀라스](batch-03-KITE/KITE-E02/atlas.png) · [명세](batch-03-KITE/KITE-E02/manifest.json) | 110 | 비대칭 세로 천익, 길쭉한 하체 | 멀리서는 한쪽 돛을 길게 펼친 뒤 가시촉을 맞춘다. 가까우면 돛을 낮게 접어 짧은 박자로 같은 오른팔(5) 선의 촉을 발사한다. **오른팔** |
| `KITE-E03` 낙하산 짐꾼 · 엘리트 · [재작화 GIF](production/KITE-E03/playback.gif) · [기존 GIF](batch-03-KITE/KITE-E03/playback.gif) · [아틀라스](batch-03-KITE/KITE-E03/atlas.png) · [명세](batch-03-KITE/KITE-E03/manifest.json) | 114 | 둥근 보조익, 무거운 배낭과 가는 줄 | 버클이 열리고 추의 그림자가 복부(7)에 고정된다. 줄 끝에서 추가 분리되어 중력 방향으로 내려간다. **복부** |
| `KITE-N01` 솔개바람 유충 · 일반 · [재작화 GIF](production/KITE-N01/playback.gif) · [기존 GIF](batch-03-KITE/KITE-N01/playback.gif) · [아틀라스](batch-03-KITE/KITE-N01/atlas.png) · [명세](batch-03-KITE/KITE-N01/manifest.json) | 72 | 낮은 몸, 짧고 넓은 천막 날개 | 날개가 접히고 꼬리가 들린 뒤 왼쪽 깃 하나가 몸에서 떨어져 왼 다리(6)선으로 향한다. **왼 다리** |
| `KITE-N02` 실매듭 정찰자 · 일반 · [재작화 GIF](production/KITE-N02/playback.gif) · [기존 GIF](batch-03-KITE/KITE-N02/playback.gif) · [아틀라스](batch-03-KITE/KITE-N02/atlas.png) · [명세](batch-03-KITE/KITE-N02/manifest.json) | 78 | 작은 후드, 한쪽 접이식 날개 | 후드 매듭이 풀리고 깃촉이 머리(1) 쪽으로 향한다. **머리** |
| `KITE-N03` 바람털 채집꾼 · 일반 · [재작화 GIF](production/KITE-N03/playback.gif) · [기존 GIF](batch-03-KITE/KITE-N03/playback.gif) · [아틀라스](batch-03-KITE/KITE-N03/atlas.png) · [명세](batch-03-KITE/KITE-N03/manifest.json) | 86 | 짧은 다리, 양팔에 단 깃천 | 왼 깃천이 부풀어 왼팔(3) 바깥으로 길게 선 뒤, 천 끝이 풀려 바람 리본으로 분리된다. **왼팔** |
| `KITE-N04` 절벽 실낱이 · 일반 · [재작화 GIF](production/KITE-N04/playback.gif) · [기존 GIF](batch-03-KITE/KITE-N04/playback.gif) · [아틀라스](batch-03-KITE/KITE-N04/atlas.png) · [명세](batch-03-KITE/KITE-N04/manifest.json) | 64 | 작은 몸에 실 같은 날개 | 줄이 팽팽해지고 실촉이 오른 다리(8) 위에 고정된다. 실촉은 줄에서 빠져나와 아래로 날아간다. **오른 다리** |

## 회수 공방 · 가라앉은 주물터

침수된 공방에서 자재를 건지던 스풀과 추를 공방 입구로 돌렸다.

| 적 | 키 | 실루엣 | 예고와 겨냥점 |
| --- | ---: | --- | --- |
| `REEL-B01` 쌍실 감개 군주 · 보스 · [재작화 GIF](production/REEL-B01/playback.gif) · [기존 GIF](batch-04-REEL/REEL-B01/playback.gif) · [아틀라스](batch-04-REEL/REEL-B01/atlas.png) · [명세](batch-04-REEL/REEL-B01/manifest.json) | 136 | 서로 맞물린 큰 이중 스풀 사이를 전후진하는 네 다리 몸체 | 1상 왼 케이블을 위로 끌면 왼 어깨, 오른쪽 스풀이 역회전하면 오른 어깨 고정. 2상 스풀을 세로로 눕혀 바닥에 X자를 미리 긋는다. **왼 어깨, 오른 어깨, 왼 다리, 오른 다리** |
| `REEL-E01` 무게추 회수관 · 엘리트 · [재작화 GIF](production/REEL-E01/playback.gif) · [기존 GIF](batch-01/REEL-E01/playback.gif) · [아틀라스](batch-01/REEL-E01/atlas.png) · [명세](batch-01/REEL-E01/manifest.json) | 112 | 키 크고 비튼 좁은 인간, 노출 스풀, 긴 케이블추 | 왼팔을 길게 뻗어 케이블이 팽팽해지는 순간 목표가 고정된다. 추의 출발과 귀환 각각에 가드 또는 정밀 패링이 가능하며 중간 위험. 멀리 뻗은 추를 막은 뒤에도 오른팔 회수 예고를 확인한다. **왼팔, 오른팔** |
| `REEL-E02` 앵커 회수꾼 · 엘리트 · [재작화 GIF](production/REEL-E02/playback.gif) · [기존 GIF](batch-04-REEL/REEL-E02/playback.gif) · [아틀라스](batch-04-REEL/REEL-E02/atlas.png) · [명세](batch-04-REEL/REEL-E02/manifest.json) | 114 | 넓은 허리와 쇠닻, 짧은 쇠사슬 | 멀리서는 닻을 받침에 길게 밀고 잠근 뒤 닻촉을 보낸다. 가까우면 닻을 짧게 세워 빈쪽 손으로 빠르게 방아쇠를 당긴다. **왼 다리** |
| `REEL-E03` 옆구리 실패공 · 엘리트 · [재작화 GIF](production/REEL-E03/playback.gif) · [기존 GIF](batch-04-REEL/REEL-E03/playback.gif) · [아틀라스](batch-04-REEL/REEL-E03/atlas.png) · [명세](batch-04-REEL/REEL-E03/manifest.json) | 80 | 짧은 한쪽 실패와 허리추 | 한쪽 작은 실패가 허리에서 들리면 복부에 줄을 정렬한다. 먼 거리에선 두 번 속도를 늦춰 실을 더 뽑고, 가까이에서는 실패와 추가 함께 내려온다. **복부** |
| `REEL-N01` 손목 고리꾼 · 일반 · [재작화 GIF](production/REEL-N01/playback.gif) · [기존 GIF](batch-04-REEL/REEL-N01/playback.gif) · [아틀라스](batch-04-REEL/REEL-N01/atlas.png) · [명세](batch-04-REEL/REEL-N01/manifest.json) | 75 | 맨손 한쪽과 두꺼운 고리 팔 | 오른손 고리가 빠지고 머리(1) 밑을 향해 회전한다. **머리** |
| `REEL-N02` 줄끝 빚쟁이 · 일반 · [재작화 GIF](production/REEL-N02/playback.gif) · [기존 GIF](batch-04-REEL/REEL-N02/playback.gif) · [아틀라스](batch-04-REEL/REEL-N02/atlas.png) · [명세](batch-04-REEL/REEL-N02/manifest.json) | 89 | 길게 늘어진 소매와 금속 고리 | 소매 고리가 열리고 줄끝 촉이 왼 어깨(0)선에 곧게 고정된다. 촉이 분리된 뒤 빈 줄을 당긴다. **왼 어깨** |
| `REEL-N03` 접이식 수거꾼 · 일반 · [재작화 GIF](production/REEL-N03/playback.gif) · [기존 GIF](batch-04-REEL/REEL-N03/playback.gif) · [아틀라스](batch-04-REEL/REEL-N03/atlas.png) · [명세](batch-04-REEL/REEL-N03/manifest.json) | 68 | 네 다리, 몸통 위 접이식 자석팔 | 접이식 팔의 잠금쇠가 풀리고 자석추가 오른 다리(8) 앞의 낮은 선에 정렬된 뒤 분리된다. **오른 다리** |
| `REEL-N04` 빈 스풀 도망꾼 · 일반 · [재작화 GIF](production/REEL-N04/playback.gif) · [기존 GIF](batch-04-REEL/REEL-N04/playback.gif) · [아틀라스](batch-04-REEL/REEL-N04/atlas.png) · [명세](batch-04-REEL/REEL-N04/manifest.json) | 84 | 빈 나무 실패와 가벼운 신체 | 실패 테가 풀려 머리(1) 쪽으로 굴러간다. **머리** |

## 가마등 생물 · 잿가마 길

식어 버린 가마에서 태어난 생물은 도기 껍질을 갈아 방어구와 원거리 탄으로 쓴다.

| 적 | 키 | 실루엣 | 예고와 겨냥점 |
| --- | ---: | --- | --- |
| `KILN-B01` 가마 어미 · 보스 · [재작화 GIF](production/KILN-B01/playback.gif) · [기존 GIF](batch-05-KILN/KILN-B01/playback.gif) · [아틀라스](batch-05-KILN/KILN-B01/atlas.png) · [명세](batch-05-KILN/KILN-B01/manifest.json) | 136 | 배를 땅에 끌고 두 마디 등가마를 드는 갑각 짐승 | 1상 가마 목을 수직으로 세워 머리 방향을 개방하고 어깨 쪽으로 두 번째 문이 기운다. 2상 등을 접고 그릇 입을 바닥에 눕혀 왼·오른 발끝을 노린다. **머리, 오른 어깨, 왼 다리, 오른 다리** |
| `KILN-E01` 유약갑옷 파수 · 엘리트 · [재작화 GIF](production/KILN-E01/playback.gif) · [기존 GIF](batch-05-KILN/KILN-E01/playback.gif) · [아틀라스](batch-05-KILN/KILN-E01/atlas.png) · [명세](batch-05-KILN/KILN-E01/manifest.json) | 122 | 유약 어깨판이 한쪽으로 솟은 보병 | 어깨판 홈이 오른팔(5) 쪽으로 기울고 조각이 판에서 분리된다. **오른팔** |
| `KILN-E02` 가마문 망치꾼 · 엘리트 · [재작화 GIF](production/KILN-E02/playback.gif) · [기존 GIF](batch-05-KILN/KILN-E02/playback.gif) · [아틀라스](batch-05-KILN/KILN-E02/atlas.png) · [명세](batch-05-KILN/KILN-E02/manifest.json) | 118 | 커다란 흙망치와 둥근 앞치마 | 망치끝의 도기못이 머리(1)선과 맞춰진 뒤 홈에서 분리된다. **머리** |
| `KILN-E03` 재받이 달팽이 · 엘리트 · [재작화 GIF](production/KILN-E03/playback.gif) · [기존 GIF](batch-05-KILN/KILN-E03/playback.gif) · [아틀라스](batch-05-KILN/KILN-E03/atlas.png) · [명세](batch-05-KILN/KILN-E03/manifest.json) | 120 | 낮은 둥근 껍질, 짧은 더듬이 | 등껍질 홈이 오른쪽으로 돌고 탄환이 홈에서 떨어져 오른 다리(8)선으로 간다. **오른 다리** |
| `KILN-N01` 옹기등 도약수 · 일반 · [재작화 GIF](production/KILN-N01/playback.gif) · [기존 GIF](batch-01/KILN-N01/playback.gif) · [아틀라스](batch-01/KILN-N01/atlas.png) · [명세](batch-01/KILN-N01/manifest.json) | 60 | 낮은 네 발과 작은 도기 등딱지, 둥근 턱 | 턱이 낮아진 뒤 뒷다리가 압축된다. 구슬이 몸 오른쪽 다리(8)에서 분리되어 낮게 미끄러진다. **오른 다리** |
| `KILN-N02` 재꽃 도마뱀 · 일반 · [재작화 GIF](production/KILN-N02/playback.gif) · [기존 GIF](batch-05-KILN/KILN-N02/playback.gif) · [아틀라스](batch-05-KILN/KILN-N02/atlas.png) · [명세](batch-05-KILN/KILN-N02/manifest.json) | 62 | 꽃잎형 도기 목판, 낮은 사족 | 목 조각의 꽃잎 홈이 벌어지고 작은 파편이 분리되어 머리(1) 아래의 궤도로 향한다. **머리** |
| `KILN-N03` 가마재 발굽이 · 일반 · [재작화 GIF](production/KILN-N03/playback.gif) · [기존 GIF](batch-05-KILN/KILN-N03/playback.gif) · [아틀라스](batch-05-KILN/KILN-N03/atlas.png) · [명세](batch-05-KILN/KILN-N03/manifest.json) | 65 | 짧은 네 발과 굽 모양 도기 발 | 왼 앞발이 들리며 흙이 둥글게 뭉친다. 발굽이 지면을 향할 때 흙구슬이 분리되어 굴러간다. **왼 다리** |
| `KILN-N04` 옹기귀 고블린 · 일반 · [재작화 GIF](production/KILN-N04/playback.gif) · [기존 GIF](batch-05-KILN/KILN-N04/playback.gif) · [아틀라스](batch-05-KILN/KILN-N04/atlas.png) · [명세](batch-05-KILN/KILN-N04/manifest.json) | 77 | 큰 옹기 귀 장식, 짧은 팔다리 | 단지 입이 아래로 기울고 복부(7)에 작은 파편이 보인다. **복부** |

## 접지 필경대 · 이음돌 둑길

공식 문서의 봉인과 측량 표시를 지면 경계와 먹편 사격에 사용한다.

| 적 | 키 | 실루엣 | 예고와 겨냥점 |
| --- | ---: | --- | --- |
| `SCRIPT-B01` 접지 대서기 · 보스 · [재작화 GIF](production/SCRIPT-B01/playback.gif) · [기존 GIF](batch-06-SCRIPT/SCRIPT-B01/playback.gif) · [아틀라스](batch-06-SCRIPT/SCRIPT-B01/atlas.png) · [명세](batch-06-SCRIPT/SCRIPT-B01/manifest.json) | 134 | 한쪽에 긴 등잔 걸이바퀴, 반대편에 접히는 세 장의 서판을 단 무릎 꿇은 서기 | 1상 왼쪽 서판을 세로로 열어 왼 어깨에 정렬하고 왼팔 높이로 둘째 판을 잠근다. 2상 서판을 접어 바닥 누름쇠로 바닥에 두 귀퉁이를 찍는다. **왼 어깨, 왼팔, 왼 다리** |
| `SCRIPT-E01` 잉크측량관 · 엘리트 · [재작화 GIF](production/SCRIPT-E01/playback.gif) · [기존 GIF](batch-06-SCRIPT/SCRIPT-E01/playback.gif) · [아틀라스](batch-06-SCRIPT/SCRIPT-E01/atlas.png) · [명세](batch-06-SCRIPT/SCRIPT-E01/manifest.json) | 118 | 네모난 서판과 짧은 눈금봉 | 서판을 들어 오른 어깨와 같은 방향을 만들면서 사선 밟힘 띠를 땅에 표시한다. 중거리에서는 한번 더 밀며 띠의 먼 쪽을 표식 안에 넣는다. **오른 어깨** |
| `SCRIPT-E02` 각주 낭독자 · 엘리트 · [재작화 GIF](production/SCRIPT-E02/playback.gif) · [기존 GIF](batch-06-SCRIPT/SCRIPT-E02/playback.gif) · [아틀라스](batch-06-SCRIPT/SCRIPT-E02/atlas.png) · [명세](batch-06-SCRIPT/SCRIPT-E02/manifest.json) | 126 | 작은 책등과 촛불 두 개 | 책장을 세워 잉크 선을 머리(1) 방향에 맞춘 뒤 화살 모양 잉크가 페이지에서 분리된다. **머리** |
| `SCRIPT-E03` 도장 집행자 · 엘리트 · [재작화 GIF](production/SCRIPT-E03/playback.gif) · [기존 GIF](batch-06-SCRIPT/SCRIPT-E03/playback.gif) · [아틀라스](batch-06-SCRIPT/SCRIPT-E03/atlas.png) · [명세](batch-06-SCRIPT/SCRIPT-E03/manifest.json) | 114 | 큰 정사각 도장과 긴 손잡이 | 도장 밑면을 복부(7) 앞 지면에 겨누고 사각 표식의 네 변이 완성되면 손을 들어 접지파를 방출한다. **복부** |
| `SCRIPT-N01` 접지 서기 · 일반 · [재작화 GIF](production/SCRIPT-N01/playback.gif) · [기존 GIF](batch-01/SCRIPT-N01/playback.gif) · [아틀라스](batch-01/SCRIPT-N01/atlas.png) · [명세](batch-01/SCRIPT-N01/manifest.json) | 90 | 작은 굽은 서기, 긴 등불과 큰 찍는 손 | 등불이 곧게 서고 손이 바닥을 찍는다. 왼 다리(6) 앞에 직사각형 선이 미리 새겨지며 burst 전에 띠를 벗어날 수 있다. **왼 다리** |
| `SCRIPT-N02` 밀랍 봉인병 · 일반 · [재작화 GIF](production/SCRIPT-N02/playback.gif) · [기존 GIF](batch-06-SCRIPT/SCRIPT-N02/playback.gif) · [아틀라스](batch-06-SCRIPT/SCRIPT-N02/atlas.png) · [명세](batch-06-SCRIPT/SCRIPT-N02/manifest.json) | 84 | 둥근 붉은 봉랍판과 짧은 갑옷 | 무릎을 낮추고 봉랍판을 비스듬히 세운다. 빈손이 판 위쪽으로 올라가 손가락이 펴지는 순간 파편이 날아간다. **오른팔** |
| `SCRIPT-N03` 먹물 지우개 · 일반 · [재작화 GIF](production/SCRIPT-N03/playback.gif) · [기존 GIF](batch-06-SCRIPT/SCRIPT-N03/playback.gif) · [아틀라스](batch-06-SCRIPT/SCRIPT-N03/atlas.png) · [명세](batch-06-SCRIPT/SCRIPT-N03/manifest.json) | 82 | 사각 지우개 등짐과 긴 소매 | 왼 소매가 부풀고 끝이 벌어진다. 잉크먼지 덩이가 분리될 때 왼팔(3) 방향으로 조준선이 고정된다. **왼팔** |
| `SCRIPT-N04` 책갈피 쥐 · 일반 · [재작화 GIF](production/SCRIPT-N04/playback.gif) · [기존 GIF](batch-06-SCRIPT/SCRIPT-N04/playback.gif) · [아틀라스](batch-06-SCRIPT/SCRIPT-N04/atlas.png) · [명세](batch-06-SCRIPT/SCRIPT-N04/manifest.json) | 56 | 작은 쥐와 바닥을 끄는 긴 책갈피 | 책갈피 금속 끝을 책에서 분리해 복부(7) 높이에 정렬하고 손가락을 놓는다. **복부** |

## 굴절 채굴조 · 각광 채석장

반사경으로 먼 채굴면을 겨누던 작업자가 시가지에서 볼 수 없는 반사 사각을 읽는다.

| 적 | 키 | 실루엣 | 예고와 겨냥점 |
| --- | ---: | --- | --- |
| `GLASS-B01` 격자광 채집장 · 보스 · [재작화 GIF](production/GLASS-B01/playback.gif) · [기존 GIF](batch-07-GLASS/GLASS-B01/playback.gif) · [아틀라스](batch-07-GLASS/GLASS-B01/atlas.png) · [명세](batch-07-GLASS/GLASS-B01/manifest.json) | 132 | 어깨와 골반에 다른 크기의 직사각 프리즘을 끼운 매단 삼발이 굴착기 | 1상 앞 프리즘이 머리까지 기울고 두 번째 셔터가 오른 어깨 높이로 완전히 닫힌다. 2상 프리즘을 눕히고 등 반사판을 왼쪽에 돌려 가슴에서 오른팔로 향하는 꺾인 투사선을 잠근다. **머리, 오른 어깨, 가슴, 오른팔** |
| `GLASS-E01` 격자광 견습장 · 엘리트 · [재작화 GIF](production/GLASS-E01/playback.gif) · [기존 GIF](batch-07-GLASS/GLASS-E01/playback.gif) · [아틀라스](batch-07-GLASS/GLASS-E01/atlas.png) · [명세](batch-07-GLASS/GLASS-E01/manifest.json) | 126 | 톱니 외벽이 사다리처럼 솟은 세로 프리즘 틀, 한쪽 허리만 좁은 채굴복 | 긴 앞판을 머리 높이에 세운 뒤 두 톱니로 셔터를 민다. 먼 거리에서는 두 톱니 사이 쉼이 길고 밀착에선 둘째 톱니가 먼저 보인다. **머리** |
| `GLASS-E02` 굴절창 광부 · 엘리트 · [재작화 GIF](production/GLASS-E02/playback.gif) · [기존 GIF](batch-07-GLASS/GLASS-E02/playback.gif) · [아틀라스](batch-07-GLASS/GLASS-E02/atlas.png) · [명세](batch-07-GLASS/GLASS-E02/manifest.json) | 116 | 긴 굴절봉, 큰 안경, 가는 작업복 | 굴절봉의 작은 거울면을 왼 어깨(0)에 정렬한다. 반사면이 고정되면 빛편이 분리된다. **왼 어깨** |
| `GLASS-E03` 편광 방패병 · 엘리트 · [재작화 GIF](production/GLASS-E03/playback.gif) · [기존 GIF](batch-07-GLASS/GLASS-E03/playback.gif) · [아틀라스](batch-07-GLASS/GLASS-E03/atlas.png) · [명세](batch-07-GLASS/GLASS-E03/manifest.json) | 119 | 겹친 사각 투명 방패와 무거운 팔 | 방패 두 홈이 겹쳐 오른팔(5) 방향에 반사선이 생긴다. 유리편이 홈에서 떨어져 발사된다. **오른팔** |
| `GLASS-N01` 격자광 채집꾼 · 일반 · [재작화 GIF](production/GLASS-N01/playback.gif) · [기존 GIF](batch-01/GLASS-N01/playback.gif) · [아틀라스](batch-01/GLASS-N01/atlas.png) · [명세](batch-01/GLASS-N01/manifest.json) | 90 | 컴팩트한 직립 채굴꾼과 비대칭 사각 어깨 프리즘 장치 | 비대칭 사각 프리즘 장치를 어깨로 돌리고 기계식 셔터를 맞춘다. 반사판의 정렬선이 머리(1)에 고정된 뒤 삼각 파편 하나가 날아간다. **머리** |
| `GLASS-N02` 유리톱니 벌레 · 일반 · [재작화 GIF](production/GLASS-N02/playback.gif) · [기존 GIF](batch-07-GLASS/GLASS-N02/playback.gif) · [아틀라스](batch-07-GLASS/GLASS-N02/atlas.png) · [명세](batch-07-GLASS/GLASS-N02/manifest.json) | 62 | 작은 사족과 한쪽 톱니 등껍질 | 왼쪽 톱니가 등에서 들려 바닥과 같은 높이에 맞춰진 뒤 분리된다. **왼 다리** |
| `GLASS-N03` 반사판 수습꾼 · 일반 · [재작화 GIF](production/GLASS-N03/playback.gif) · [기존 GIF](batch-07-GLASS/GLASS-N03/playback.gif) · [아틀라스](batch-07-GLASS/GLASS-N03/atlas.png) · [명세](batch-07-GLASS/GLASS-N03/manifest.json) | 86 | 등짐 거울과 얇은 보호모 | 작은 거울이 복부(7) 높이로 정렬된다. **복부** |
| `GLASS-N04` 광맥 두더지 · 일반 · [재작화 GIF](production/GLASS-N04/playback.gif) · [기존 GIF](batch-07-GLASS/GLASS-N04/playback.gif) · [아틀라스](batch-07-GLASS/GLASS-N04/atlas.png) · [명세](batch-07-GLASS/GLASS-N04/manifest.json) | 71 | 낮은 두더지 몸과 각진 광석 코 | 사각 광석 면이 오른쪽으로 돌아 밝아지고 작은 구슬이 코에서 분리된다. **오른 다리** |

## 검은뿌리 군락 · 검은뿌리 둔덕

뿌리의 지면 균열과 씨앗을 날리는 성장 방식이 구역 방어와 맞물린다.

| 적 | 키 | 실루엣 | 예고와 겨냥점 |
| --- | ---: | --- | --- |
| `ROOT-B01` 뿌리 문턱지기 · 보스 · [재작화 GIF](production/ROOT-B01/playback.gif) · [기존 GIF](batch-08-ROOT/ROOT-B01/playback.gif) · [아틀라스](batch-08-ROOT/ROOT-B01/atlas.png) · [명세](batch-08-ROOT/ROOT-B01/manifest.json) | 136 | 몸통을 세운 늙은 나무 수문장. 왼팔은 갈래뿌리 활, 오른팔은 굵은 지면 고정근으로 분리돼 원거리와 지면 무기 모드가 실루엣만으로 구분된다. | P1 오른쪽 뿌리 가지가 뒤로 젖고 씨앗촉이 가슴(4) 중앙선에 고정된다. 발사 전 한 번 멈춘다. P2 무기를 수직으로 땅에 꽂은 뒤 왼·오른 다리(6,8) 바닥 소켓에서 갈라진 뿌리선이 빛나고, 접지 띠가 닿기 전에 표식 구역을 벗어나야 한다. **가슴, 왼 다리, 오른 다리** |
| `ROOT-E01` 가시뿌리 길잡이 · 엘리트 · [재작화 GIF](production/ROOT-E01/playback.gif) · [기존 GIF](batch-08-ROOT/ROOT-E01/playback.gif) · [아틀라스](batch-08-ROOT/ROOT-E01/atlas.png) · [명세](batch-08-ROOT/ROOT-E01/manifest.json) | 120 | 좁은 두 다리 사이에 팽팽한 가시 줄기를 가로 걸친 후퇴 궁수. 이동할 때 뿌리망토의 끝이 반대쪽으로 길게 쓸린다. | 뿌리망토가 옆으로 팽팽히 당겨지고 씨앗 열매가 가슴(4) 중앙선에 고정되면 release 직전이다. **가슴** |
| `ROOT-E02` 씨앗 방패수 · 엘리트 · [재작화 GIF](production/ROOT-E02/playback.gif) · [기존 GIF](batch-08-ROOT/ROOT-E02/playback.gif) · [아틀라스](batch-08-ROOT/ROOT-E02/atlas.png) · [명세](batch-08-ROOT/ROOT-E02/manifest.json) | 116 | 옆으로 넓은 씨앗 꼬투리 방패를 세워 얼굴을 완전히 가리는 낮은 보병. 다른 엘리트와 달리 몸 전체가 앞뒤로 열렸다 닫힌다. | 세 씨앗이 머리(1) 높이 틈에 하나씩 드러나고 세 번째가 걸리는 순간 같은 선으로 발사한다. **머리** |
| `ROOT-E03` 굴근 파수 · 엘리트 · [재작화 GIF](production/ROOT-E03/playback.gif) · [기존 GIF](batch-08-ROOT/ROOT-E03/playback.gif) · [아틀라스](batch-08-ROOT/ROOT-E03/atlas.png) · [명세](batch-08-ROOT/ROOT-E03/manifest.json) | 112 | 짧고 두꺼운 상체 옆으로 긴 감김뿌리와 한 발씩 걸리는 씨앗 받침이 드러난다. | 긴 뿌리를 어깨 뒤로 길게 풀어 장전하는 시간이 길다. 끝의 씨앗촉이 가슴(4)에 맞춰지면 분리 발사한다. **가슴** |
| `ROOT-N01` 새뿌리 도약자 · 일반 · [재작화 GIF](production/ROOT-N01/playback.gif) · [기존 GIF](batch-08-ROOT/ROOT-N01/playback.gif) · [아틀라스](batch-08-ROOT/ROOT-N01/atlas.png) · [명세](batch-08-ROOT/ROOT-N01/manifest.json) | 88 | 길고 가는 뒷다리와 머리 위로 솟은 새순 두 장을 가진 소형 도약 생물. 꼬리는 바닥을 끌지 않는다. | 새순이 뒤로 접히고 뒷다리가 압축된 뒤 가시씨가 새순에서 분리되어 복부(7)선으로 날아간다. **복부** |
| `ROOT-N02` 열매갑 껍질꾼 · 일반 · [재작화 GIF](production/ROOT-N02/playback.gif) · [기존 GIF](batch-08-ROOT/ROOT-N02/playback.gif) · [아틀라스](batch-08-ROOT/ROOT-N02/atlas.png) · [명세](batch-08-ROOT/ROOT-N02/manifest.json) | 84 | 둥근 열매 껍질을 한쪽 어깨에만 걸친 작은 네발 벌레. 껍질은 방패가 아니라 투척 가능한 단일 씨주머니다. | 왼쪽 껍질 홈이 열려 씨주머니가 분리되고 왼 어깨(0)로 향한다. **왼 어깨** |
| `ROOT-N03` 가시발 유충 · 일반 · [재작화 GIF](production/ROOT-N03/playback.gif) · [기존 GIF](batch-08-ROOT/ROOT-N03/playback.gif) · [아틀라스](batch-08-ROOT/ROOT-N03/atlas.png) · [명세](batch-08-ROOT/ROOT-N03/manifest.json) | 69 | 낮은 여섯 발과 가운데가 하얀 갈고리 가시 하나만 가진 납작한 유충. 꼬리나 투사 장비가 없어 바닥에 붙은 실루엣. | 왼쪽 앞발 둘이 벌어지고 가운데 가시촉이 몸에서 떨어져 왼 다리(6)선에 눕는다. **왼 다리** |
| `ROOT-N04` 뿌리혹 굴림이 · 일반 · [재작화 GIF](production/ROOT-N04/playback.gif) · [기존 GIF](batch-08-ROOT/ROOT-N04/playback.gif) · [아틀라스](batch-08-ROOT/ROOT-N04/atlas.png) · [명세](batch-08-ROOT/ROOT-N04/manifest.json) | 74 | 뿌리 고리 안에 둥근 혹 하나가 갇힌 네발 굴림 생물. 혹은 몸체와 분리돼 바닥을 굴러간다. | 등 고리 잠금뿌리가 풀리며 둥근 혹이 오른 다리(8) 바닥선에 놓인다. **오른 다리** |

## 재등 행렬 · 꺼진 재의 행렬로

잿빛 시야를 헤쳐 가던 등불과 표지깃이 조준과 경계 신호가 된다.

| 적 | 키 | 실루엣 | 예고와 겨냥점 |
| --- | ---: | --- | --- |
| `ASH-B01` 재등 행렬장 · 보스 · [재작화 GIF](production/ASH-B01/playback.gif) · [기존 GIF](batch-09-ASH/ASH-B01/playback.gif) · [아틀라스](batch-09-ASH/ASH-B01/atlas.png) · [명세](batch-09-ASH/ASH-B01/manifest.json) | 136 | 키 큰 행렬장이 등에 단 등잔틀을 무기 삼아 든다. P1은 등잔틀을 세워 손잡이 심지창을 들고, P2는 틀을 수평으로 돌려 낮은 재살포구를 쓴다. | P1 심지창 끝의 불빛이 머리(1)에 정렬되고 손목이 멎는다. P2 등잔틀이 수평으로 돌아가고 왼·오른 다리(6,8) 지면 소켓에 재가 점등되며, 띠가 몸에 닿기 전에 표식 범위 밖으로 이동한다. **머리, 왼 다리, 오른 다리** |
| `ASH-E01` 검댕 횃불수 · 엘리트 · [재작화 GIF](production/ASH-E01/playback.gif) · [기존 GIF](batch-09-ASH/ASH-E01/playback.gif) · [아틀라스](batch-09-ASH/ASH-E01/atlas.png) · [명세](batch-09-ASH/ASH-E01/manifest.json) | 120 | 기울어진 횃불을 길게 든 마른 후퇴자. 망토는 짧아 불길의 방향과 몸의 이동 방향을 따로 읽을 수 있다. | 불꽃이 오른팔(5) 방향으로 눕고 심지에서 불씨 한 점이 분리된다. **오른팔** |
| `ASH-E02` 향로 방패병 · 엘리트 · [재작화 GIF](production/ASH-E02/playback.gif) · [기존 GIF](batch-09-ASH/ASH-E02/playback.gif) · [아틀라스](batch-09-ASH/ASH-E02/atlas.png) · [명세](batch-09-ASH/ASH-E02/manifest.json) | 116 | 무릎까지 오는 넓은 원형 향로 방패를 앞에 두고, 방패 구멍이 복부 높이 한 줄에 있는 보병. | 세 구멍이 복부(7) 중앙선에 맞춰 차례로 붉어진 뒤 같은 선으로 세 발이 나간다. **복부** |
| `ASH-E03` 불씨 추적자 · 엘리트 · [재작화 GIF](production/ASH-E03/playback.gif) · [기존 GIF](batch-09-ASH/ASH-E03/playback.gif) · [아틀라스](batch-09-ASH/ASH-E03/atlas.png) · [명세](batch-09-ASH/ASH-E03/manifest.json) | 112 | 짧은 사슬 끝에 숯불 새장을 단 추적꾼. 가까운 거리에선 새장을 거두고, 멀어지면 사슬을 길게 풀어 무기를 던진다. | 원거리에서 새장이 머리(1) 높이에 고정된 뒤 사슬 끝에서 분리된다. 가까운 거리에서는 발사 대신 사슬을 자기 몸 쪽으로 감아 후퇴한다. **머리** |
| `ASH-N01` 재깃발 도련이 · 일반 · [재작화 GIF](production/ASH-N01/playback.gif) · [기존 GIF](batch-09-ASH/ASH-N01/playback.gif) · [아틀라스](batch-09-ASH/ASH-N01/atlas.png) · [명세](batch-09-ASH/ASH-N01/manifest.json) | 88 | 짧은 장대에 폭넓은 검은 재깃발 하나를 매단 작은 기수. 무기나 화염구 없이 천을 날리는 몸짓만 사용한다. | 깃천이 머리 옆에서 팽팽해지고 천 끝이 풀리면 재 리본이 분리된다. **머리** |
| `ASH-N02` 등심지 살포꾼 · 일반 · [재작화 GIF](production/ASH-N02/playback.gif) · [기존 GIF](batch-09-ASH/ASH-N02/playback.gif) · [아틀라스](batch-09-ASH/ASH-N02/atlas.png) · [명세](batch-09-ASH/ASH-N02/manifest.json) | 84 | 낮은 통형 등잔에 긴 심지 하나를 끌고 다니는 사족 운반자. 몸통 뒤에 붙은 바닥 배출구가 실루엣 핵심. | 심지 불꽃이 낮아져 후면 배출구에서 왼 다리(6) 바닥선을 향한다. **왼 다리** |
| `ASH-N03` 그을음 발굽이 · 일반 · [재작화 GIF](production/ASH-N03/playback.gif) · [기존 GIF](batch-09-ASH/ASH-N03/playback.gif) · [아틀라스](batch-09-ASH/ASH-N03/atlas.png) · [명세](batch-09-ASH/ASH-N03/manifest.json) | 69 | 작은 두 발굽과 머리 위 검댕 뿔 하나를 가진 사족 생물. 투사 장비 없이 짧은 전진 발구르기만 한다. | 검댕 뿔이 오른쪽 아래로 향하고 발굽이 지면의 불씨 표식을 누르면 불씨탄이 원격 점화되어 오른 다리(8)선으로 발사된다. **오른 다리** |
| `ASH-N04` 재받이 쥐 · 일반 · [재작화 GIF](production/ASH-N04/playback.gif) · [기존 GIF](batch-09-ASH/ASH-N04/playback.gif) · [아틀라스](batch-09-ASH/ASH-N04/atlas.png) · [명세](batch-09-ASH/ASH-N04/manifest.json) | 74 | 작은 쥐가 얇은 반달 모양 재받이 판을 등에 얹어 꼬리와 함께 끌고 다닌다. 장거리 투척 없이 판의 모서리를 직접 튕긴다. | 등판 고리가 풀리며 반달 판의 오른 모서리가 오른팔(5) 선에 선다. **오른팔** |

## 염조 경비 · 염풍 갯벌

밀물·썰물 사이에서 생겨난 압축 염수와 부유 탄이 지면 조준과 이어진다.

| 적 | 키 | 실루엣 | 예고와 겨냥점 |
| --- | ---: | --- | --- |
| `TIDE-B01` 염수 조수장 · 보스 · [재작화 GIF](production/TIDE-B01/playback.gif) · [기존 GIF](batch-10-TIDE/TIDE-B01/playback.gif) · [아틀라스](batch-10-TIDE/TIDE-B01/atlas.png) · [명세](batch-10-TIDE/TIDE-B01/manifest.json) | 136 | 낮은 네 발 수문 위에 쌍조개와 길게 벌어진 집게식 물받이 | 1상 쌍조개가 세로로 모여 가슴을 조준하고 입구가 마른다. 2상 껍질을 좌우로 접고 몸을 바닥에 붙여 두 갈래 흰 거품 경계를 고정한다. **가슴, 왼 다리, 오른 다리** |
| `TIDE-E01` 소금껍질 포수 · 엘리트 · [재작화 GIF](production/TIDE-E01/playback.gif) · [기존 GIF](batch-10-TIDE/TIDE-E01/playback.gif) · [아틀라스](batch-10-TIDE/TIDE-E01/atlas.png) · [명세](batch-10-TIDE/TIDE-E01/manifest.json) | 120 | 등에 소금 껍질 원반과 끊어진 한쪽 돛을 단 웅크린 포수 | 원거리에서 원반의 위턱을 열고 턱밑이 들리면 머리, 밀착에서는 무릎을 꿇고 아래턱을 배선으로 향한다. **머리, 복부** |
| `TIDE-E02` 조개판 물띠꾼 · 엘리트 · [재작화 GIF](production/TIDE-E02/playback.gif) · [기존 GIF](batch-10-TIDE/TIDE-E02/playback.gif) · [아틀라스](batch-10-TIDE/TIDE-E02/atlas.png) · [명세](batch-10-TIDE/TIDE-E02/manifest.json) | 116 | 마주 고정된 타원 조개판과 짧은 옆걸음 게 다리 | 첫 판 아래 물띠 경계가 표시된 뒤, 옆걸음으로 위치를 바꿔 두 번째 판 아래 다음 경계를 고정한다. **왼 다리, 오른 다리** |
| `TIDE-E03` 물주머니 잠수병 · 엘리트 · [재작화 GIF](production/TIDE-E03/playback.gif) · [기존 GIF](batch-10-TIDE/TIDE-E03/playback.gif) · [아틀라스](batch-10-TIDE/TIDE-E03/atlas.png) · [명세](batch-10-TIDE/TIDE-E03/manifest.json) | 112 | 허리까지 물주머니 두 개가 늘어진 가는 잠수복, 어깨의 갈고리 관 | 왼 어깨 높이 관을 당길 때 첫 목표, 후퇴하며 아래 관을 오른팔 높이로 옮길 때 두 번째 목표. **왼 어깨, 오른팔** |
| `TIDE-N01` 염방울 튕김이 · 일반 · [재작화 GIF](production/TIDE-N01/playback.gif) · [기존 GIF](batch-10-TIDE/TIDE-N01/playback.gif) · [아틀라스](batch-10-TIDE/TIDE-N01/atlas.png) · [명세](batch-10-TIDE/TIDE-N01/manifest.json) | 88 | 목 없는 주머니 생물, 복부선에 닿는 뾰족한 주둥이 | 배가 부풀며 주둥이만 수평으로 펴진다. **복부** |
| `TIDE-N02` 소라창 수습꾼 · 일반 · [재작화 GIF](production/TIDE-N02/playback.gif) · [기존 GIF](batch-10-TIDE/TIDE-N02/playback.gif) · [아틀라스](batch-10-TIDE/TIDE-N02/atlas.png) · [명세](batch-10-TIDE/TIDE-N02/manifest.json) | 84 | 역삼각 소라를 창자루 끝에 단 가벼운 수습꾼 | 소라의 비틀린 입술을 왼 어깨 높이에 한 번 돌려 맞춘다. **왼 어깨** |
| `TIDE-N03` 소금발 게 · 일반 · [재작화 GIF](production/TIDE-N03/playback.gif) · [기존 GIF](batch-10-TIDE/TIDE-N03/playback.gif) · [아틀라스](batch-10-TIDE/TIDE-N03/atlas.png) · [명세](batch-10-TIDE/TIDE-N03/manifest.json) | 69 | 몸 아래 모래주머니와 부채꼴 집게 한 짝이 달린 넓은 게 | 왼쪽 모래를 집어 올린 뒤 바닥에 부채 경계가 남는다. **왼 다리** |
| `TIDE-N04` 물결씨 유충 · 일반 · [재작화 GIF](production/TIDE-N04/playback.gif) · [기존 GIF](batch-10-TIDE/TIDE-N04/playback.gif) · [아틀라스](batch-10-TIDE/TIDE-N04/atlas.png) · [명세](batch-10-TIDE/TIDE-N04/manifest.json) | 74 | 꼬리가 평평하고 머리만 둥근 짧은 유충 | 꼬리를 발밑에 말고 머리의 둥근 껍질을 오른 다리에 겨눈다. **오른 다리** |

## 못장수 연맹 · 철침목 길

길을 잇던 침목과 못 장비를 접이 무기나 지면 덫으로 돌렸다.

| 적 | 키 | 실루엣 | 예고와 겨냥점 |
| --- | ---: | --- | --- |
| `NAIL-B01` 철길 쐐기장 · 보스 · [재작화 GIF](production/NAIL-B01/playback.gif) · [기존 GIF](batch-11-NAIL/NAIL-B01/playback.gif) · [아틀라스](batch-11-NAIL/NAIL-B01/atlas.png) · [명세](batch-11-NAIL/NAIL-B01/manifest.json) | 136 | 두꺼운 철도 궤조를 등에 업은 역삼각 시공틀, 접힌 대각선 교량 다리 | 1상 세워 든 쌍 레일의 끝이 머리부터 가슴으로 분명히 내려온다. 2상 레일을 반으로 꺾어 무릎으로 내려앉으면 두 침목 경계가 드러난다. **머리, 가슴, 왼 다리, 오른 다리** |
| `NAIL-E01` 장대못 사수 · 엘리트 · [재작화 GIF](production/NAIL-E01/playback.gif) · [기존 GIF](batch-11-NAIL/NAIL-E01/playback.gif) · [아틀라스](batch-11-NAIL/NAIL-E01/atlas.png) · [명세](batch-11-NAIL/NAIL-E01/manifest.json) | 120 | 세로빗 모양 장대못 네 개를 등에 세운 높은 보행 사수 | 장대를 머리 위로 세워 위 홈을 맞춘다. 거리가 줄면 발을 뒤로 딛고 아래 복부 높이의 홈을 잠근다. **머리, 복부** |
| `NAIL-E02` 접이창 경비 · 엘리트 · [재작화 GIF](production/NAIL-E02/playback.gif) · [기존 GIF](batch-11-NAIL/NAIL-E02/playback.gif) · [아틀라스](batch-11-NAIL/NAIL-E02/atlas.png) · [명세](batch-11-NAIL/NAIL-E02/manifest.json) | 116 | 삼절 창이 양 손목 사이에 ㄴ자로 접히는 긴 팔 경비 | 먼저 왼 팔꿈치를 내밀면 왼팔, 이내 오른 어깨를 돌려 잠금 핀을 드러내면 오른팔. **왼팔, 오른팔** |
| `NAIL-E03` 망치쐐기꾼 · 엘리트 · [재작화 GIF](production/NAIL-E03/playback.gif) · [기존 GIF](batch-11-NAIL/NAIL-E03/playback.gif) · [아틀라스](batch-11-NAIL/NAIL-E03/atlas.png) · [명세](batch-11-NAIL/NAIL-E03/manifest.json) | 112 | 한 손 쇠망치보다 반대편 지지각이 긴 비대칭 못공병 | 왼쪽과 먼 쪽의 사각 지면 표식을 각각 먼저 그린다. 망치가 자기 지면 표식을 점화할 때마다 원격 쐐기 하나가 솟는다. **왼 다리, 오른 다리** |
| `NAIL-N01` 못주머니 도련이 · 일반 · [재작화 GIF](production/NAIL-N01/playback.gif) · [기존 GIF](batch-11-NAIL/NAIL-N01/playback.gif) · [아틀라스](batch-11-NAIL/NAIL-N01/atlas.png) · [명세](batch-11-NAIL/NAIL-N01/manifest.json) | 88 | 비스듬한 반달 못주머니를 배에 감고 앉은 작은 도련이 | 주머니 아가리가 열리고 넓은 못머리가 복부 높이의 엄지에 걸린다. **복부** |
| `NAIL-N02` 장대끝 견습 · 일반 · [재작화 GIF](production/NAIL-N02/playback.gif) · [기존 GIF](batch-11-NAIL/NAIL-N02/playback.gif) · [아틀라스](batch-11-NAIL/NAIL-N02/atlas.png) · [명세](batch-11-NAIL/NAIL-N02/manifest.json) | 84 | 팔을 넘을 만큼 긴 끝막대와 목덜미의 짧은 꼬리천 | 막대 끝 고리를 왼 어깨선으로 들어 올리고 뒤발로 버틴다. **왼 어깨** |
| `NAIL-N03` 쐐기발 기어꾼 · 일반 · [재작화 GIF](production/NAIL-N03/playback.gif) · [기존 GIF](batch-11-NAIL/NAIL-N03/playback.gif) · [아틀라스](batch-11-NAIL/NAIL-N03/atlas.png) · [명세](batch-11-NAIL/NAIL-N03/manifest.json) | 69 | 길쭉한 뾰족 앞발 하나와 작은 돌굽 세 개의 낮은 기계 | 뾰족 발을 들고 몸 앞 왼쪽에 한 줄의 이음새가 드러난다. **왼 다리** |
| `NAIL-N04` 철편 줍이 · 일반 · [재작화 GIF](production/NAIL-N04/playback.gif) · [기존 GIF](batch-11-NAIL/NAIL-N04/playback.gif) · [아틀라스](batch-11-NAIL/NAIL-N04/atlas.png) · [명세](batch-11-NAIL/NAIL-N04/manifest.json) | 74 | 철편을 주워 붙인 새부리 원통, 앞으로 튀어나온 사각 밑턱 | 밑턱의 철편이 무릎 아래로 떨어져 오른 다리를 향해 엇비슷하게 선다. **오른 다리** |

공격 매체, 거리별 위협, 상대법과 회복, 대표 포즈, 원본 출처와 제작 상태는 각 ID의 [로스터 데이터](roster.json)에 있다.

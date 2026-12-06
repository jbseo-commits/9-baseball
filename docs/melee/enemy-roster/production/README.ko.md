# 원거리 적 재작화

| 설계 | 기존 스프라이트 후보 | 재작화 제작 | 전투 화면 검수 통과 | 플레이판 적용 |
| ---: | ---: | ---: | ---: | ---: |
| 80 | 80 | 80 | 80 | 80 |

[잿빛 국경 원정에 적용한 경로, 기믹 및 빌드](../../EXPEDITION.ko.md)

[80종 대기·예고 실루엣](silhouettes-80.png) · [80종 로스터](../ROSTER.ko.md) · [대표 6종 비교](representative-strip.png) · [밀랍 봉인병 기준 샘플](../style-study/README.ko.md)

신규 적은 모두 원거리 딜러다. 투사체, 방출된 파동, 지면 표식이 피해를 주며 주인공 검사만 근접 공격을 한다. 기존 검사·궁수·석궁수·마법사 외형과 밀랍 봉인병 샘플의 도트 밀도, 명암, 외곽선을 비교 기준으로 삼았다.

80종의 1,182포즈를 저장했다. 844×390 브라우저 전투 화면에서 999개 거리·대응 장면을 확인했다. 연사는 탄별로, 회수 공격은 출발과 귀환 접촉을 각각 확인했다. 실기기 검증은 대기 상태다.

## 대표 배치

| 적 | 실제 전투 화면에서 확인한 동작 | 자료 |
| --- | --- | --- |
| 쌍종의 관문지기 `BELL-B01` | 망치가 윗종을 때려 가슴 높이로 파편을 방출한다. 덧문이 열린 뒤 하부 종구가 내려가 두 지면 고리를 예고한다. | [GIF](BELL-B01/playback.gif) · [화면](BELL-B01/mobile.webp) · [명세](BELL-B01/manifest.json) |
| 비탈 연수사 `KITE-E01` | 후퇴하면서 어깨의 발사대를 든다. 은색 추침이 빠지면 빈 발사대와 꺾인 날개가 남는다. 공중 높이가 패배에서 지면까지 낮아진다. | [GIF](KITE-E01/playback.gif) · [화면](KITE-E01/mobile.webp) · [명세](KITE-E01/manifest.json) |
| 무게추 회수관 `REEL-E01` | 편 손에서 갈고리가 떨어져 양 팔 높이를 오간다. 케이블이 돌아오는 동안 손은 비어 있고 재결합 시점에 갈고리를 잡는다. | [GIF](REEL-E01/playback.gif) · [화면](REEL-E01/mobile.webp) · [명세](REEL-E01/manifest.json) |
| 옹기등 도약수 `KILN-N01` | 뒷다리를 압축하며 낮춘 턱에 도기 구슬을 드러낸다. 구슬은 턱에서 분리되어 낮게 튄다. | [GIF](KILN-N01/playback.gif) · [화면](KILN-N01/mobile.webp) · [명세](KILN-N01/manifest.json) |
| 접지 서기 `SCRIPT-N01` | 등불과 네모 도장을 쥔 손을 유지한다. 무릎을 낮춰 도장을 바닥에 내리면 이미 표시된 원격 띠가 터진다. | [GIF](SCRIPT-N01/playback.gif) · [화면](SCRIPT-N01/mobile.webp) · [명세](SCRIPT-N01/manifest.json) |
| 격자광 채집꾼 `GLASS-N01` | 프리즘 셔터가 열리고 장전된 삼각 파편이 보인다. 머리 높이로 파편을 보낸 뒤 빈 발사구가 닫힌다. | [GIF](GLASS-N01/playback.gif) · [화면](GLASS-N01/mobile.webp) · [명세](GLASS-N01/manifest.json) |

대기·예고·방출·회복·피격·패배를 844×390 브라우저의 기존 검사 옆에서 재생했다. 관문지기는 25포즈, 나머지 다섯 적은 12–13포즈다. 세 거리에서 총 63개 대응 장면을 확인했다. 지면 효과는 거리 표식으로, 패링 대상은 발사구를 떠나는 투사체로 읽힌다. 모바일 실기기 검증은 대기 상태다.

연수사의 장전·방출, 회수관의 빈손·재결합, 접지 서기의 등불 방향은 각각 한 차례 재작화했다. 판정은 브라우저 장면에서 다시 확인했다. 같은 문제의 수정이 다섯 번 이어지면 해당 동작과 실패 GIF를 남기고 다른 적을 계속 제작한다.

## 종루 잔해단

[같은 배율의 종루 잔해단 8종](bell-lineup.png)

| 적 | 실제 전투 화면에서 확인한 동작 | 자료 |
| --- | --- | --- |
| 깨진 종꼬마 `BELL-N01` | 가슴의 깨진 종에서 오른팔 높이로 종편을 발사한다. 방출 후 가슴 종은 몸에 붙어 있고 입구만 빈다. | [GIF](BELL-N01/playback.gif) · [화면](BELL-N01/mobile.webp) · [명세](BELL-N01/manifest.json) |
| 종문 걸쇠꾼 `BELL-E02` | 덧문 사이로 나온 긴 문못이 왼 어깨를 겨눈다. 분리 발사 후 덧문 반동과 재장전이 이어진다. | [GIF](BELL-E02/playback.gif) · [화면](BELL-E02/mobile.webp) · [명세](BELL-E02/manifest.json) |
| 깨어난 종추 `BELL-E01` | 지지발로 바퀴 축을 버틴 채 오른 어깨 높이로 케이블 종추를 발사한다. 추를 되감은 뒤 받침에 다시 건다. | [GIF](BELL-E01/playback.gif) · [화면](BELL-E01/mobile.webp) · [명세](BELL-E01/manifest.json) |
| 잔향 운반자 `BELL-E03` | 허리 종을 위로 돌려 종구를 머리 높이에 맞춘다. 음파를 내보낸 뒤 종을 허리로 낮춘다. | [GIF](BELL-E03/playback.gif) · [화면](BELL-E03/mobile.webp) · [명세](BELL-E03/manifest.json) |
| 종줄 기어병 `BELL-N02` | 네 발로 버티며 목줄을 당겨 낮은 레일을 내린다. 왼 다리 앞으로 납작한 종편이 미끄러진 뒤 레일을 거둔다. | [GIF](BELL-N02/playback.gif) · [화면](BELL-N02/mobile.webp) · [명세](BELL-N02/manifest.json) |
| 놋쇠 입막이 `BELL-N03` | 둥근 입막이의 아래턱이 열리면서 복부 높이로 공명탄 한 발을 쏜다. 빈 입막이를 다시 닫는 동안 반격할 수 있다. | [GIF](BELL-N03/playback.gif) · [화면](BELL-N03/mobile.webp) · [명세](BELL-N03/manifest.json) |
| 종받침 굴림이 `BELL-N04` | 편심 받침을 걸쇠에서 놓으면 본체 앞이 비고, 받침만 낮은 호를 그린다. 바퀴와 지지발은 본체에 남아 충격을 받아낸다. | [GIF](BELL-N04/playback.gif) · [화면](BELL-N04/mobile.webp) · [명세](BELL-N04/manifest.json) |

## 비탈 연수단

[같은 배율의 비탈 연수단 8종](kite-lineup.png)

| 적 | 실제 전투 화면에서 확인한 동작 | 자료 |
| --- | --- | --- |
| 절벽 연수사장 `KITE-B01` | 넓게 펼친 돛으로 두 어깨를 차례로 겨눈다. 돛을 세워 접고 낮아지면 중앙 돛살을 가슴 높이로 보낸다. | [GIF](KITE-B01/playback.gif) · [화면](KITE-B01/mobile.webp) · [명세](KITE-B01/manifest.json) |
| 비단돛 사냥꾼 `KITE-E02` | 한쪽 비단돛을 들어 가시촉을 오른팔에 맞춰 뻗는다. 가시촉은 직선으로 떠나고 빈 돛 끝을 접는다. | [GIF](KITE-E02/playback.gif) · [화면](KITE-E02/mobile.webp) · [명세](KITE-E02/manifest.json) |
| 낙하산 짐꾼 `KITE-E03` | 가슴 앞으로 늘인 둥근 배낭추가 줄에서 빠져 복부로 떨어진다. 빈 줄과 받침은 손에 남는다. | [GIF](KITE-E03/playback.gif) · [화면](KITE-E03/mobile.webp) · [명세](KITE-E03/manifest.json) |
| 솔개바람 유충 `KITE-N01` | 천막을 낮추고 꼬리를 든 뒤 깃 하나를 바닥으로 보낸다. 발사 후 네 발을 버틴 채 천막을 편다. | [GIF](KITE-N01/playback.gif) · [화면](KITE-N01/mobile.webp) · [명세](KITE-N01/manifest.json) |
| 실매듭 정찰자 `KITE-N02` | 이마에 손을 대고 매듭을 풀어 머리 높이 바늘깃을 드러낸다. 바늘깃을 던지고 빈 실을 다시 감는다. | [GIF](KITE-N02/playback.gif) · [화면](KITE-N02/mobile.webp) · [명세](KITE-N02/manifest.json) |
| 바람털 채집꾼 `KITE-N03` | 왼 소매를 팽팽히 펴고 입구의 리본을 풀어 놓는다. 리본이 날아가는 동안 소매는 제자리에 내려앉는다. | [GIF](KITE-N03/playback.gif) · [화면](KITE-N03/mobile.webp) · [명세](KITE-N03/manifest.json) |
| 절벽 실낱이 `KITE-N04` | 길쭉한 날개 끝의 포크가 낮아지며 바늘촉을 오른 다리로 내보낸다. 바늘촉이 떠난 뒤 양쪽 갈래가 드러난다. | [GIF](KITE-N04/playback.gif) · [화면](KITE-N04/mobile.webp) · [명세](KITE-N04/manifest.json) |

## 회수 공방

[같은 배율의 회수 공방 8종](reel-lineup.png)

| 적 | 실제 전투 화면에서 확인한 동작 | 자료 |
| --- | --- | --- |
| 쌍실 감개 군주 `REEL-B01` | 위쪽 감개에서 빠진 갈고리가 두 어깨 쪽을 오간 뒤 관구로 돌아온다. 2페이즈에는 쌍실을 눕혀 낮아진 몸 앞에서 교차 가이드를 내리고 바닥에 X자가 뜬다. | [GIF](REEL-B01/playback.gif) · [화면](REEL-B01/mobile.webp) · [명세](REEL-B01/manifest.json) |
| 앵커 회수꾼 `REEL-E02` | 받침에 닻촉을 맞추고 다른 손으로 줄을 당긴다. 촉이 왼 다리로 날아가고 빈 관구가 남는다. | [GIF](REEL-E02/playback.gif) · [화면](REEL-E02/mobile.webp) · [명세](REEL-E02/manifest.json) |
| 옆구리 실패공 `REEL-E03` | 허리 실패에서 나온 줄을 받침에 걸어 복부 쪽으로 둥근 추를 내보낸다. 반동 중 빈 갈래와 실패가 함께 보인다. | [GIF](REEL-E03/playback.gif) · [화면](REEL-E03/mobile.webp) · [명세](REEL-E03/manifest.json) |
| 손목 고리꾼 `REEL-N01` | 손목 위로 든 놋쇠 고리가 머리로 날아간다. 빈손을 거둔 뒤 손목에 다시 걸고 피격과 패배까지 고리를 유지한다. | [GIF](REEL-N01/playback.gif) · [화면](REEL-N01/mobile.webp) · [명세](REEL-N01/manifest.json) |
| 줄끝 빚쟁이 `REEL-N02` | 긴 소매를 어깨 높이까지 펼쳐 원형 고리에서 촉을 쏜다. 빈 고리를 내리며 다시 장전한다. | [GIF](REEL-N02/playback.gif) · [화면](REEL-N02/mobile.webp) · [명세](REEL-N02/manifest.json) |
| 접이식 수거꾼 `REEL-N03` | 네 다리로 버티며 접이식 팔을 낮게 펴 네모난 추를 쏜다. 빈 집게를 접고 다시 추를 문다. | [GIF](REEL-N03/playback.gif) · [화면](REEL-N03/mobile.webp) · [명세](REEL-N03/manifest.json) |
| 빈 스풀 도망꾼 `REEL-N04` | 두 갈래 집게를 들고 머리 높이로 나무 실패를 보낸다. 양쪽 갈래가 드러나며 몸을 뒤로 뺀다. | [GIF](REEL-N04/playback.gif) · [화면](REEL-N04/mobile.webp) · [명세](REEL-N04/manifest.json) |

## 가마등 생물

[같은 배율의 가마등 생물 8종](kiln-lineup.png)

| 적 | 실제 전투 화면에서 확인한 동작 | 자료 |
| --- | --- | --- |
| 가마 어미 `KILN-B01` | 위쪽 문과 옆문에서 파편을 차례로 내보낸다. 두 문을 닫고 몸을 낮춘 뒤 밑의 레일에서 구슬을 굴려 양쪽 다리를 노린다. | [GIF](KILN-B01/playback.gif) · [화면](KILN-B01/mobile.webp) · [명세](KILN-B01/manifest.json) |
| 유약갑옷 파수 `KILN-E01` | 어깨판을 기울여 오른팔 높이로 도기 파편을 쏜다. 판이 젖혀지면 어두운 빈 발사구가 드러난다. | [GIF](KILN-E01/playback.gif) · [화면](KILN-E01/mobile.webp) · [명세](KILN-E01/manifest.json) |
| 가마문 망치꾼 `KILN-E02` | 무릎을 대고 망치형 발사대를 들어 밝은 도기 못을 드러낸다. 못이 머리 높이로 날아간 뒤 빈 관을 낮춘다. | [GIF](KILN-E02/playback.gif) · [화면](KILN-E02/mobile.webp) · [명세](KILN-E02/manifest.json) |
| 재받이 달팽이 `KILN-E03` | 껍질 옆 덮개가 수직으로 들리며 둥근 도기 탄이 드러난다. 탄이 오른 다리로 빠진 뒤 열린 빈 홈이 이어진다. | [GIF](KILN-E03/playback.gif) · [화면](KILN-E03/mobile.webp) · [명세](KILN-E03/manifest.json) |
| 재꽃 도마뱀 `KILN-N02` | 목깃을 펼치고 고개를 들어 입 속 파편을 머리 높이로 쏜다. 방출 원화 두 장을 다시 그려 빈 입이 이어지게 했다. | [GIF](KILN-N02/playback.gif) · [화면](KILN-N02/mobile.webp) · [명세](KILN-N02/manifest.json) |
| 가마재 발굽이 `KILN-N03` | 세 발을 바닥에 두고 들어 올린 갈래굽에서 점토 덩이를 왼 다리 쪽으로 보낸다. 빈 굽을 내리며 중심을 되찾는다. | [GIF](KILN-N03/playback.gif) · [화면](KILN-N03/mobile.webp) · [명세](KILN-N03/manifest.json) |
| 옹기귀 고블린 `KILN-N04` | 어깨에 붙은 옹기 입구를 복부에 맞춰 구슬을 밀어낸다. 옹기를 양손에 지탱한 채 열린 입구가 뒤로 젖혀진다. | [GIF](KILN-N04/playback.gif) · [화면](KILN-N04/mobile.webp) · [명세](KILN-N04/manifest.json) |

## 접지 필경대

[같은 배율의 접지 필경대 8종](script-lineup.png)

| 적 | 실제 전투 화면에서 확인한 동작 | 자료 |
| --- | --- | --- |
| 접지 대서기 `SCRIPT-B01` | 높은 서판과 낮은 서판에서 잉크촉을 차례로 쏜다. 서판 세 장을 바닥 누름쇠로 접으면 검사 발 앞 사각형을 먼저 표시하고 접지파를 보낸다. | [GIF](SCRIPT-B01/playback.gif) · [화면](SCRIPT-B01/mobile.webp) · [명세](SCRIPT-B01/manifest.json) |
| 잉크측량관 `SCRIPT-E01` | 한쪽 무릎을 대고 측량 막대를 기울인다. 검사 발밑에 사선 띠가 먼저 표시되고 압력이 올라온다. | [GIF](SCRIPT-E01/playback.gif) · [화면](SCRIPT-E01/mobile.webp) · [명세](SCRIPT-E01/manifest.json) |
| 각주 낭독자 `SCRIPT-E02` | 머리 높이에서 책장을 펴고 가장자리의 잉크촉을 날린다. 빈 가장자리를 내려 책장을 넘긴다. | [GIF](SCRIPT-E02/playback.gif) · [화면](SCRIPT-E02/mobile.webp) · [명세](SCRIPT-E02/manifest.json) |
| 도장 집행자 `SCRIPT-E03` | 도장을 지면 쪽으로 기울여 먼 곳에 사각형을 고정한다. 손바닥을 펴면 그 사각형 안에서 접지파가 터진다. | [GIF](SCRIPT-E03/playback.gif) · [화면](SCRIPT-E03/mobile.webp) · [명세](SCRIPT-E03/manifest.json) |
| 밀랍 봉인병 `SCRIPT-N02` | 원형 봉랍판을 고정하고 빈손을 펴 파편을 오른팔로 보낸다. 기준 샘플의 12포즈를 가져와 로스터의 원래 포물선과 발사 시점으로 재생했다. | [GIF](SCRIPT-N02/playback.gif) · [화면](SCRIPT-N02/mobile.webp) · [명세](SCRIPT-N02/manifest.json) |
| 먹물 지우개 `SCRIPT-N03` | 먹물이 차오르며 왼 소매가 부푼다. 먹물 덩어리를 왼팔로 내보내고 비어 늘어진 소매를 턴다. | [GIF](SCRIPT-N03/playback.gif) · [화면](SCRIPT-N03/mobile.webp) · [명세](SCRIPT-N03/manifest.json) |
| 책갈피 쥐 `SCRIPT-N04` | 긴 책갈피를 세워 끝의 금속촉을 복부 방향으로 튕긴다. 책갈피는 책에 붙어 있고 빈 끝을 다시 끌어당긴다. | [GIF](SCRIPT-N04/playback.gif) · [화면](SCRIPT-N04/mobile.webp) · [명세](SCRIPT-N04/manifest.json) |

## 굴절 채굴조

[같은 배율의 굴절 채굴조 8종](glass-lineup.png)

| 적 | 실제 전투 화면에서 확인한 동작 | 자료 |
| --- | --- | --- |
| 격자광 채집장 `GLASS-B01` | 위쪽 프리즘과 옆쪽 셔터에서 광편을 차례로 쏜다. 세 다리를 낮추고 뒤 반사판을 돌리면 꺾이는 점선이 먼저 생기고 광편이 가슴과 오른팔로 날아간다. | [GIF](GLASS-B01/playback.gif) · [화면](GLASS-B01/mobile.webp) · [명세](GLASS-B01/manifest.json) |
| 격자광 견습장 `GLASS-E01` | 톱니틀을 기울여 높이 든 삼각 광편을 머리 쪽으로 쏜다. 빈 원형 걸쇠를 세우며 다시 장전한다. | [GIF](GLASS-E01/playback.gif) · [화면](GLASS-E01/mobile.webp) · [명세](GLASS-E01/manifest.json) |
| 굴절창 광부 `GLASS-E02` | 긴 막대 끝 거울을 돌려 왼 어깨에 꺾이는 점선을 띄운다. 광점이 거울을 떠나 점선의 꺾임을 따라간다. | [GIF](GLASS-E02/playback.gif) · [화면](GLASS-E02/mobile.webp) · [명세](GLASS-E02/manifest.json) |
| 편광 방패병 `GLASS-E03` | 두 겹 유리판의 홈이 오른팔에 맞는다. 광편이 떠난 뒤 두 판과 빈 홈이 함께 보인다. | [GIF](GLASS-E03/playback.gif) · [화면](GLASS-E03/mobile.webp) · [명세](GLASS-E03/manifest.json) |
| 유리톱니 벌레 `GLASS-N02` | 등 톱니 하나를 앞으로 내려 왼 다리 높이로 흘려보낸다. 등에는 빠진 홈이 보이고 옆판의 유리 조각은 붙어 있다. | [GIF](GLASS-N02/playback.gif) · [화면](GLASS-N02/mobile.webp) · [명세](GLASS-N02/manifest.json) |
| 반사판 수습꾼 `GLASS-N03` | 등에서 당겨온 반사판의 가장자리를 복부에 맞춘다. 사각형 광편이 빠지고 빈 판은 등으로 돌아간다. | [GIF](GLASS-N03/playback.gif) · [화면](GLASS-N03/mobile.webp) · [명세](GLASS-N03/manifest.json) |
| 광맥 두더지 `GLASS-N04` | 콧등의 네모난 관구를 발 높이로 낮추고 오른 다리 쪽으로 광석탄을 보낸다. 빈 관구를 닫을 때에도 두 엄니가 보인다. | [GIF](GLASS-N04/playback.gif) · [화면](GLASS-N04/mobile.webp) · [명세](GLASS-N04/manifest.json) |

## 검은뿌리 군락

[같은 배율의 검은뿌리 군락 8종](root-lineup.png)

| 적 | 실제 전투 화면에서 확인한 동작 | 자료 |
| --- | --- | --- |
| 뿌리 문턱지기 `ROOT-B01` | 갈래 활의 시위를 귀까지 당겨 가슴으로 가시를 쏜다. 활을 돌려 두 갈래를 땅에 고정하면 양쪽 다리 앞에 표시된 뿌리 띠가 솟는다. | [GIF](ROOT-B01/playback.gif) · [화면](ROOT-B01/mobile.webp) · [명세](ROOT-B01/manifest.json) |
| 가시뿌리 길잡이 `ROOT-E01` | 뒤로 발을 빼며 짧은 갈래 사이의 줄을 당긴다. 가시가 가슴 높이로 떠나면 줄이 늘어지고 망토 뿌리가 따라온다. | [GIF](ROOT-E01/playback.gif) · [화면](ROOT-E01/mobile.webp) · [명세](ROOT-E01/manifest.json) |
| 씨앗 방패수 `ROOT-E02` | 열매갑 관구 세 개에서 씨앗을 한 발씩 머리 높이로 보낸다. 관구는 방출 순서대로 비고 마지막 탄 뒤 방패를 내린다. 세 거리에서 각 탄을 확인했다. | [GIF](ROOT-E02/playback.gif) · [화면](ROOT-E02/mobile.webp) · [명세](ROOT-E02/manifest.json) |
| 굴근 파수 `ROOT-E03` | 몸 뒤의 긴 뿌리 고리를 펴 가슴 쪽으로 가시를 던진다. 길게 펼친 빈 뿌리 끝이 먼저 흔들리고 몸 쪽으로 되감긴다. | [GIF](ROOT-E03/playback.gif) · [화면](ROOT-E03/mobile.webp) · [명세](ROOT-E03/manifest.json) |
| 새뿌리 도약자 `ROOT-N01` | 두 잎싹이 눕고 긴 뒷다리가 접힌다. 제자리에서 뛰며 몸통 앞의 가시씨를 복부 높이로 발사한다. | [GIF](ROOT-N01/playback.gif) · [화면](ROOT-N01/mobile.webp) · [명세](ROOT-N01/manifest.json) |
| 열매갑 껍질꾼 `ROOT-N02` | 한쪽 어깨 열매갑의 가장자리에 씨앗 주머니가 고정된다. 왼 어깨로 씨앗이 날아가고 빈 껍질이 남는다. | [GIF](ROOT-N02/playback.gif) · [화면](ROOT-N02/mobile.webp) · [명세](ROOT-N02/manifest.json) |
| 가시발 유충 `ROOT-N03` | 앞다리를 벌리고 발밑의 흰 갈고리 가시를 왼 다리로 미끄러뜨린다. 빈 홈을 들고 중심을 되찾는다. | [GIF](ROOT-N03/playback.gif) · [화면](ROOT-N03/mobile.webp) · [명세](ROOT-N03/manifest.json) |
| 뿌리혹 굴림이 `ROOT-N04` | 둥근 고리를 낮춰 그 안의 나무 혹 한 개를 오른 다리 쪽으로 굴린다. 나무 혹을 뺀 고리는 몸에 붙어 계속 보인다. | [GIF](ROOT-N04/playback.gif) · [화면](ROOT-N04/mobile.webp) · [명세](ROOT-N04/manifest.json) |

## 재등 행렬

[같은 배율의 재등 행렬 8종](ash-lineup.png)

| 적 | 실제 전투 화면에서 확인한 동작 | 자료 |
| --- | --- | --- |
| 재등 행렬장 `ASH-B01` | 등걸이를 세워 심지관에서 머리 쪽으로 불씨를 쏜다. 등걸이가 눕고 두 아래쪽 배출구가 열리면 양쪽 다리 앞에 재의 띠가 예고된다. | [GIF](ASH-B01/playback.gif) · [화면](ASH-B01/mobile.webp) · [명세](ASH-B01/manifest.json) |
| 검댕 횃불수 `ASH-E01` | 한 발 물러서서 오른팔로 불씨를 보낸 뒤 불씨가 빠진 심지관을 내린다. | [GIF](ASH-E01/playback.gif) · [화면](ASH-E01/mobile.webp) · [명세](ASH-E01/manifest.json) |
| 향로 방패병 `ASH-E02` | 원형 향로의 관구 세 개에서 불씨가 차례로 복부를 향해 나간다. 세 번째 관구까지 비면 향로를 내린다. | [GIF](ASH-E02/playback.gif) · [화면](ASH-E02/mobile.webp) · [명세](ASH-E02/manifest.json) |
| 불씨 추적자 `ASH-E03` | 사슬 끝의 불씨통을 머리 높이로 놓는다. 빈 갈고리와 사슬이 손에 남고 불씨통이 따로 날아간다. | [GIF](ASH-E03/playback.gif) · [화면](ASH-E03/mobile.webp) · [명세](ASH-E03/manifest.json) |
| 재깃발 도련이 `ASH-N01` | 검은 깃발을 펼쳐 밝은 재띠를 머리 높이로 놓는다. 남은 깃발은 폴에 감긴다. | [GIF](ASH-N01/playback.gif) · [화면](ASH-N01/mobile.webp) · [명세](ASH-N01/manifest.json) |
| 등심지 살포꾼 `ASH-N02` | 등통에서 뻗은 관을 배 밑으로 낮춘다. 불씨가 왼 다리로 굴러가면 빈 관을 접는다. | [GIF](ASH-N02/playback.gif) · [화면](ASH-N02/mobile.webp) · [명세](ASH-N02/manifest.json) |
| 그을음 발굽이 `ASH-N03` | 앞굽으로 점화기를 눌러 오른 다리 쪽으로 불씨를 보낸다. 점화기는 발굽이 떠도 제자리에 남는다. | [GIF](ASH-N03/playback.gif) · [화면](ASH-N03/mobile.webp) · [명세](ASH-N03/manifest.json) |
| 재받이 쥐 `ASH-N04` | 등받이의 재받이를 앞에 들어 올린 뒤 오른팔 쪽으로 튕긴다. 빈 등받이와 꼬리가 계속 보인다. | [GIF](ASH-N04/playback.gif) · [화면](ASH-N04/mobile.webp) · [명세](ASH-N04/manifest.json) |

## 염조 경비

[같은 배율의 염조 경비 8종](tide-lineup.png)

| 적 | 실제 전투 화면에서 확인한 동작 | 자료 |
| --- | --- | --- |
| 염수 조수장 `TIDE-B01` | 위아래 집게에서 소금 결정을 가슴 높이로 차례로 쏜다. 집게가 안쪽으로 접히고 조개 덮개가 닫힌 뒤에는 양쪽 다리 쪽에 거품 띠가 먼저 나타난다. | [GIF](TIDE-B01/playback.gif) · [화면](TIDE-B01/mobile.webp) · [명세](TIDE-B01/manifest.json) |
| 소금껍질 포수 `TIDE-E01` | 서서 위턱으로 머리를 겨누고, 무릎을 굽힌 자세에서는 아래턱으로 복부를 겨눈다. 두 높이 모두 방출 뒤 빈 집게를 확인했다. | [GIF](TIDE-E01/playback.gif) · [화면](TIDE-E01/mobile.webp) · [명세](TIDE-E01/manifest.json) |
| 조개판 물띠꾼 `TIDE-E02` | 타원형 판 두 개를 서로 다른 박자로 내린다. 양쪽 다리 앞의 원형 경계가 먼저 보이고 판이 내려가는 동안 물띠가 올라온다. | [GIF](TIDE-E02/playback.gif) · [화면](TIDE-E02/mobile.webp) · [명세](TIDE-E02/manifest.json) |
| 물주머니 잠수병 `TIDE-E03` | 높은 관으로 왼 어깨를 겨냥한 뒤 물러서며 허리 관을 오른팔에 맞춘다. 두 주머니와 관은 사격 뒤에도 몸에 남는다. | [GIF](TIDE-E03/playback.gif) · [화면](TIDE-E03/mobile.webp) · [명세](TIDE-E03/manifest.json) |
| 염방울 튕김이 `TIDE-N01` | 주머니가 부풀며 배의 관구에 염방울이 맺힌다. 염방울이 복부를 향해 떠나면 주머니가 납작해진다. | [GIF](TIDE-N01/playback.gif) · [화면](TIDE-N01/mobile.webp) · [명세](TIDE-N01/manifest.json) |
| 소라창 수습꾼 `TIDE-N02` | 소라 입술을 왼 어깨에 맞춘 뒤 나선촉을 내보낸다. 빈 소라와 자루는 양손에 붙어 있다. | [GIF](TIDE-N02/playback.gif) · [화면](TIDE-N02/mobile.webp) · [명세](TIDE-N02/manifest.json) |
| 소금발 게 `TIDE-N03` | 부채 집게를 들면 왼 다리 앞에 부채꼴 경계가 먼저 그려진다. 집게가 내려가는 박자에 그 경계 안에서 소금 기둥이 솟는다. | [GIF](TIDE-N03/playback.gif) · [화면](TIDE-N03/mobile.webp) · [명세](TIDE-N03/manifest.json) |
| 물결씨 유충 `TIDE-N04` | 넓적한 꼬리를 말고 조개 껍질 아래에 소금씨를 물어 오른 다리로 쏜다. 빈 입을 열고 몸을 옆으로 기울인다. | [GIF](TIDE-N04/playback.gif) · [화면](TIDE-N04/mobile.webp) · [명세](TIDE-N04/manifest.json) |

## 못장수 연맹

[같은 배율의 못장수 연맹 8종](nail-lineup.png)

| 적 | 실제 전투 화면에서 확인한 동작 | 자료 |
| --- | --- | --- |
| 철길 쐐기장 `NAIL-B01` | 위턱과 아래턱에서 머리와 가슴으로 쐐기를 차례로 쏜다. 철길 두 줄을 접으면 낮아진 받침이 양쪽 다리 앞의 침목 표식을 작동시킨다. | [GIF](NAIL-B01/playback.gif) · [화면](NAIL-B01/mobile.webp) · [명세](NAIL-B01/manifest.json) |
| 장대못 사수 `NAIL-E01` | 머리와 복부 높이의 관구를 번갈아 쓴다. 느린 두 발 뒤에는 발을 깊이 딛고 무릎을 낮춰 같은 두 높이로 더 빠르게 쏜다. | [GIF](NAIL-E01/playback.gif) · [화면](NAIL-E01/mobile.webp) · [명세](NAIL-E01/manifest.json) |
| 접이창 경비 `NAIL-E02` | 굽힌 자루의 앞 관구에서 긴 핀을 왼팔로 쏜다. 어깨를 돌리고 짧은 핀을 오른팔로 보낸 뒤 빈 관구와 자루를 접는다. | [GIF](NAIL-E02/playback.gif) · [화면](NAIL-E02/mobile.webp) · [명세](NAIL-E02/manifest.json) |
| 망치쐐기꾼 `NAIL-E03` | 망치를 자신의 받침에 대 첫 지면 쐐기를 깨우고, 반대쪽 지지대를 올려 두 번째 표식을 작동시킨다. | [GIF](NAIL-E03/playback.gif) · [화면](NAIL-E03/mobile.webp) · [명세](NAIL-E03/manifest.json) |
| 못주머니 도련이 `NAIL-N01` | 배 앞 주머니에서 꺼낸 넓은 머리 못을 엄지로 놓는다. 복부 높이로 못이 분리되고 손과 주머니가 비어 보인다. | [GIF](NAIL-N01/playback.gif) · [화면](NAIL-N01/mobile.webp) · [명세](NAIL-N01/manifest.json) |
| 장대끝 견습 `NAIL-N02` | 자루 끝 고리를 왼 어깨 높이로 들고 짧은 촉을 보낸다. 빈 고리와 자루가 함께 내려온다. | [GIF](NAIL-N02/playback.gif) · [화면](NAIL-N02/mobile.webp) · [명세](NAIL-N02/manifest.json) |
| 쐐기발 기어꾼 `NAIL-N03` | 뾰족한 발을 들어 왼 다리 쪽 바닥 이음새를 예고한다. 몸 가까이에 발을 내려 찍으면 떨어진 표식에서 쐐기가 솟는다. | [GIF](NAIL-N03/playback.gif) · [화면](NAIL-N03/mobile.webp) · [명세](NAIL-N03/manifest.json) |
| 철편 줍이 `NAIL-N04` | 낮춘 부리에서 철편을 내보낸다. 철편이 도착할 오른 다리 앞의 고리가 먼저 표시되고, 철편이 떨어지면 그 자리가 솟는다. | [GIF](NAIL-N04/playback.gif) · [화면](NAIL-N04/mobile.webp) · [명세](NAIL-N04/manifest.json) |

## 출처와 재생

각 폴더의 `art.json`에 원화 파일명, SHA-256, 공통 격자 간격, 원화마다 찍은 피벗과 방출·접촉 위치가 있다. 원화 시트 115장의 해시를 확인했다. `manifest.json`에는 포즈 재생 시간과 반복 여부 및 기준 명세의 해시가 있다. 직접 반입한 외부 그래픽 파일은 0개다. 포즈 추출은 [sprite-gen 4.4.0](https://github.com/aldegad/sprite-gen/tree/42a5a497358b1647b2ac6d5b1a80d3dffdcaacf4)의 Apache-2.0 코드를 썼다. 패링·가드·피격은 레포의 MIT pixelfx를 호출한다. [출처 목록](../SOURCES.ko.md)

`style=production`에서 개체별 재작화 후보를 선택한다. 원래 상태와 발사 시점·대상·궤적을 유지한다. 기준 파일은 앞선 계열 배치에 있다. 원화 시트 115장 중 113장은 작업 공간의 `/workspace/generated_images`에 있고, 밀랍 봉인병의 나머지 두 장은 [화풍 비교 자료](../style-study/README.ko.md)에 들어 있다. 브랜치에 포함된 최종 아틀라스는 바로 사용할 수 있으며, 원화부터 다시 패킹하려면 해당 원화 시트가 필요하다.

추가 투사체 모양은 `projectiles.json`에 있고, 브라우저 증거는 촬영에 사용한 개체별 모양 설정을 포함한다. 색인 PNG는 아틀라스의 픽셀과 투명도를 그대로 보존한다. 절벽 연수사장 32포즈 아틀라스는 128,267바이트다.

```sh
PYTHONPATH="$SPRITE_GEN_ROOT" python docs/melee/enemy-roster/production/pack.py --sources /workspace/generated_images BELL-B01
node docs/melee/enemy-roster/production/capture.cjs /tmp/melee-production-captures BELL-B01
python docs/melee/enemy-roster/production/record.py /tmp/melee-production-captures BELL-B01
python docs/melee/enemy-roster/production/verify.py BELL-B01
```

# 원정 적 80종의 픽셀과 명암 감사

[크로노 서울 분석 8-3 E](CHRONO-SEOUL-FRAME-ANALYSIS.ko.md)에서 제기한 관문 보스의 질감 차이를 조사했다. 기준은 `96769f5`의 원정 전투용 시트다. 아래 수치는 환경광과 카메라 적용 전의 그림에서 측정했다. 후보를 추리는 기준과 미술 제안은 가안이다.

## 먼저 볼 곳

**관문과 가마를 같이 검수하는 편이 좋다.** 관문 종의 황동 면은 명암이 천천히 바뀌고, 묘지 나뭇결은 좁은 폭에서 밝고 어두운 색이 교차한다. 가마도 밝기 차가 큰 이웃 픽셀의 비율이 관문만큼 낮다. 네 보스는 같은 크기의 셀에 같은 방식으로 그려지고, 원거리에서 같은 기본 배율을 쓴다. 관문 한 곳의 필터 문제로 단정할 근거는 없다.

| 분석 문서에서 본 보스 | 대기 첫 장 불투명 영역의 폭×높이 | 색 경계 % | 큰 밝기 차 % | 어두운 테두리 % | 주요 명암 칸 |
| --- | ---: | ---: | ---: | ---: | ---: |
| [관문 · 쌍종의 관문지기](enemy-roster/production/bell-lineup.png) | 122×113 | 62.5 | 19.6 | 77.7 | 9 |
| [고지 · 절벽 연수사장](enemy-roster/production/kite-lineup.png) | 133×125 | 71.6 | 25.6 | 28.5 | 10 |
| [가마 · 가마 어미](enemy-roster/production/kiln-lineup.png) | 133×116 | 62.0 | 17.7 | 61.1 | 7 |
| [묘지 · 뿌리 문턱지기](enemy-roster/production/root-lineup.png) | 118×131 | 73.1 | 34.9 | 93.3 | 8 |
| 원정 적 80종 중앙값 | — | 71.0 | 27.8 | 91.3 | 9 |
| 플레이어 5인 중앙값 | — | 66.9 | 39.6 | 82.1 | 10 |
| 기존 궁수 | 87×100 | 65.8 | 37.2 | 99.5 | 6 |

원정 적은 플레이어보다 색의 경계가 조금 더 많지만, 밝기가 크게 바뀌는 경계는 적다. **미술 판단**으로는 가까운 중간색을 더 늘리는 것보다 조준 신호와 몸체 사이에 명암 경계를 골라 넣는 편이 먼저다. 반투명 조명 아래 어느 쪽이 더 잘 읽히는지는 실전 화면에서 별도 판단해야 한다.

## 무엇을 셌나

- [원정 명부](enemy-roster/roster.json)의 10계열, 일반 40종·엘리트 30종·보스 10종을 [로더](../../src/melee/art/encounter-assets.js)와 같은 경로로 열었다. `docs/melee/enemy-roster/production/<ID>/`의 `atlas.webp`와 `manifest.json`이 기본이고, 향로 방패병만 [연발 전용 시트](../../assets/melee/ash-shield-burst/atlas.webp)와 같은 폴더의 명세를 썼다. 이 적은 보관본과 예고 2장, 발사 6장, 회복 2장의 픽셀이 다르다. 대기·피격·패배는 같다.
- 1,182개 등록 셀 전부 160×160, 왼쪽 방향, 기준점 (80, 144), 알파 0 또는 255였다. [원본 대조 도구](enemy-roster/production/runtime_atlases.py)를 `--check`로 실행한 결과 보관본 80쌍의 PNG와 WebP는 보이는 색과 알파가 모두 일치했다. 이 검사와 연발 교체본 검사는 별개다.
- 같은 적 안에서 RGBA가 완전히 일치하는 그림은 관문 보스의 `release[1]`과 `transition[0]` 한 쌍이었다. 서로 다른 동작의 접점에서 같은 자세를 쓴다는 사실만 확인했다.
- 기준 버전의 `manifestArt`는 폭과 높이에 1을 더했다. 1,182개 셀에서 명세의 오른쪽과 아래 좌표는 실제 마지막 불투명 픽셀보다 각각 1 큰 값이다. 표시용 크기는 오른쪽에서 왼쪽, 아래에서 위를 뺀 값이 맞다. 통합 브랜치의 `f19cd96`에서 [로더](../../src/melee/art/encounter-assets.js)의 1픽셀 오차를 고쳤다. [전투 무대](../../src/melee/stage/stage.js)는 이 크기로 작은 적의 배율과 접지 그림자를 계산한다.
- [전투 무대](../../src/melee/stage/stage.js)는 최근접 필터를 쓰고 [아트 설정](../../src/melee/art/assets.js)의 기본 크기는 1.25배다. 위 네 적 모두 높이가 90px 이상이라 작은 적 보정은 0이다. 예를 들어 원거리의 계획 카메라라면 호흡과 화면 맞춤 전 원화 1px이 약 1.20개의 논리 픽셀에 대응한다. 계산은 1.25 × (0.74 + 0.09) × 1.16이다. 기기별 실제 표시 배율은 달라진다.
- 대조군은 [플레이어 시트](../../assets/melee/repertoire)의 [대기 자세 4번 칸](../../src/melee/art/repertoire.js)과 [기존 궁수](../../assets/melee/v1/archer.webp)의 대기 첫 칸이다. 초상화, 카드 일러스트, 구형 제작 후보, 배경은 통계에서 제외했다.

## 미술 검수 순서 제안

전투에서 신호가 사라지거나 다른 신호처럼 보일 위험을 우선했다. 원화의 고유 소재가 분명하면 수치가 밖으로 나가도 유지한다. 아래에서 두 번째 열은 관찰, 세 번째 열은 작업 제안이다.

| 순서와 대상 | 관찰 | 먼저 확인할 부분 |
| --- | --- | --- |
| 1 · BELL-B01, KILN-B01 | 넓은 황동 종과 도기 몸통이 부드럽고, 가마의 입구 주변은 몸통과 같은 적갈색이다. | 종의 안쪽과 고리, 가마 문과 경첩의 맞닿는 곳에만 짙은 경계를 시험한다. 종의 기울기와 문이 열리는 예고가 실루엣으로 구별되는지 본다. |
| 2 · KITE-B01, E01, E02, E03, N04와 BELL-E01 | 돛·날개·종추의 얇은 가장자리가 밝다. 특히 KITE-B01은 대기와 예고·발사에서 어두운 테두리 비율의 중앙값이 24.9%다. | 고지의 밝은 하늘과 등불 앞에서 등진 쪽 외곽만 한 단계 어둡게 시험한다. 흰 돛의 광원 쪽은 유지한다. |
| 3 · ASH-N02, ASH-E01, ASH-E02 | 중간 명암이 좁다. ASH-N02는 주요 명암 칸 5개, ASH-E01은 6개다. | 재색 옷과 어깨가 배경에 묻히는지 본다. 등심지와 횃불, 방패의 세 점화를 따로 강조한다. ASH-E02는 실제 연발 시트로 순서가 읽히는지 본다. |
| 4 · ROOT-N04, TIDE-E02, TIDE-N02, NAIL-N02, TIDE-B01 | 넝쿨과 조개껍데기, 가는 옷 주름에 좁고 강한 반짝임이 많다. | 확대 중 떨려 보이는 몸 안쪽의 작은 반사점만 묶는다. TIDE-B01의 집게와 NAIL-N02의 고리 끝 등 공격 예고는 남긴다. |
| 5 · KILN-E03, KILN-N01, TIDE-N04, GLASS-N04, NAIL-E01 | 둥글고 고른 껍질 면이나 낮은 내부 대비가 눈에 띈다. | 등껍질 자체는 유지한다. GLASS-N04의 수정 끝과 NAIL-E01의 위아래 예고가 작은 화면에서 구별되는지 점검한다. |
| 비교 대상 · ROOT-B01, REEL-B01, SCRIPT-B01, GLASS-B01, ASH-B01, NAIL-B01 | 각기 나뭇결, 금속 덮개, 접힌 책장, 수정 면, 등불, 철제 틀이 읽힌다. | 소재가 가까운 적과 같은 거리·조명에서 비교할 때 기준으로 쓴다. |

**발밑 확인.** 명세상 공중형인 KITE 7종의 대기 첫 장에서 기준 바닥까지 실제 빈 공간은 B01 6px, E01 36px, E02 20px, E03 17px, N04 27px, N02·N03 0px이다. 계열 이름만으로 발에 접지광을 붙이면 떠 있는 적의 실루엣까지 바닥과 이어질 수 있다. 지면 투영 그림자와 발 접촉을 구분해 확인한다.

**재검수할 장면.** 915×412와 568×320에서 계획 → 예고 → 발사 → 피격 → 복귀를 본다. 화면을 멈춰 대기와 예고가 색 변화 없이도 구분되는지, 발사 위치와 궤적의 출발점이 만나는지, 기술색 점멸이 끝난 뒤 재질색과 원래 테두리가 돌아오는지 확인한다. 이 문서는 원화 감사이며 80종의 실기기 통과 결과는 포함하지 않는다.

## 측정법과 전체 목록

- 색 경계는 가로·세로로 이웃한 불투명 픽셀 쌍 중 RGB가 다른 비율이다. 각 쌍을 한 번만 센다. 같은 배율에서 내부 색 변화가 얼마나 촘촘한지 비교하는 대용값이다.
- 밝기는 8비트 RGB에 0.2126R + 0.7152G + 0.0722B를 적용했다. 큰 밝기 차는 같은 이웃 쌍 중 밝기 차의 절댓값이 24 이상인 비율이다.
- 어두운 테두리는 상하좌우 중 하나가 투명한 불투명 픽셀에서 밝기 48 이하의 비율이다. 안쪽 구멍도 포함한다. 수치는 선 두께와 다르다.
- 주요 명암 칸은 밝기 0~255를 폭 16으로 나눴을 때 각 셀의 불투명 면적 중 2% 이상이 들어 있는 칸 수다. 밝기 폭은 불투명 픽셀의 90백분위에서 10백분위를 뺀 값이다.
- 아래 표에는 이름이 `idle`, `tell`, `release`로 시작하는 동작 588셀을 사용했다. 각 셀을 측정한 다음 적별 중앙값을 구했다. 시간 가중치를 두지 않았고, 짝수 개의 중앙값은 가운데 두 값의 평균이다. 첫 표와 달리 2상 예고와 발사도 포함된다.
- **우선 검수 21종**은 색 경계 56% 미만, 큰 밝기 차 20% 미만 또는 39% 이상, 어두운 테두리 40% 미만, 주요 명암 칸 6 이하 또는 12 이상 중 하나에 해당한다. 표의 별표는 반올림하기 전 값을 기준으로 매겼다. 이는 이번 자료의 양 끝을 검토하기 위해 고른 가안이다.

<details>
<summary>80종의 측정값과 계열별 원화 보기</summary>

| 적 | 이름 | 색 경계 % | 큰 밝기 차 % | 어두운 테두리 % | 주요 명암 칸 | 밝기 폭 |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| 80종 | 중앙값 | 70.8 | 27.7 | 91.5 | 9 | 95.7 |
| [BELL-B01](enemy-roster/production/bell-lineup.png) ★ | 쌍종의 관문지기 | 61.8 | 19.5 | 76.5 | 9.0 | 82.2 |
| [BELL-E01](enemy-roster/production/bell-lineup.png) ★ | 깨어난 종추 | 78.7 | 35.2 | 36.5 | 10.0 | 93.5 |
| [BELL-E02](enemy-roster/production/bell-lineup.png) | 종문 걸쇠꾼 | 68.1 | 21.1 | 86.8 | 8.0 | 71.0 |
| [BELL-E03](enemy-roster/production/bell-lineup.png) | 잔향 운반자 | 73.6 | 31.9 | 72.2 | 11.0 | 124.0 |
| [BELL-N01](enemy-roster/production/bell-lineup.png) | 깨진 종꼬마 | 66.7 | 26.8 | 79.0 | 8.0 | 93.5 |
| [BELL-N02](enemy-roster/production/bell-lineup.png) | 종줄 기어병 | 68.3 | 25.2 | 67.8 | 7.5 | 82.2 |
| [BELL-N03](enemy-roster/production/bell-lineup.png) | 놋쇠 입막이 | 69.3 | 24.5 | 85.3 | 7.0 | 82.2 |
| [BELL-N04](enemy-roster/production/bell-lineup.png) | 종받침 굴림이 | 64.0 | 29.5 | 76.4 | 9.5 | 108.0 |
| [KITE-B01](enemy-roster/production/kite-lineup.png) ★ | 절벽 연수사장 | 72.6 | 25.8 | 24.9 | 10.0 | 130.4 |
| [KITE-E01](enemy-roster/production/kite-lineup.png) ★ | 비탈 연수사 | 70.5 | 24.7 | 30.7 | 10.0 | 115.5 |
| [KITE-E02](enemy-roster/production/kite-lineup.png) ★ | 비단돛 사냥꾼 | 76.2 | 32.8 | 25.3 | 10.0 | 96.1 |
| [KITE-E03](enemy-roster/production/kite-lineup.png) ★ | 낙하산 짐꾼 | 74.2 | 31.8 | 32.8 | 11.0 | 137.9 |
| [KITE-N01](enemy-roster/production/kite-lineup.png) | 솔개바람 유충 | 78.6 | 35.8 | 51.0 | 11.0 | 137.9 |
| [KITE-N02](enemy-roster/production/kite-lineup.png) | 실매듭 정찰자 | 75.9 | 34.7 | 83.7 | 11.0 | 124.0 |
| [KITE-N03](enemy-roster/production/kite-lineup.png) | 바람털 채집꾼 | 72.7 | 27.7 | 67.1 | 11.0 | 124.0 |
| [KITE-N04](enemy-roster/production/kite-lineup.png) ★ | 절벽 실낱이 | 74.3 | 38.8 | 28.8 | 13.0 | 162.9 |
| [REEL-B01](enemy-roster/production/reel-lineup.png) | 쌍실 감개 군주 | 61.0 | 25.0 | 97.2 | 9.0 | 99.8 |
| [REEL-E01](enemy-roster/production/reel-lineup.png) | 무게추 회수관 | 65.7 | 22.2 | 95.7 | 7.0 | 71.0 |
| [REEL-E02](enemy-roster/production/reel-lineup.png) | 앵커 회수꾼 | 65.0 | 21.0 | 89.4 | 10.0 | 87.3 |
| [REEL-E03](enemy-roster/production/reel-lineup.png) | 옆구리 실패공 | 77.4 | 29.3 | 63.1 | 8.0 | 75.9 |
| [REEL-N01](enemy-roster/production/reel-lineup.png) | 손목 고리꾼 | 77.6 | 33.9 | 63.5 | 9.5 | 104.6 |
| [REEL-N02](enemy-roster/production/reel-lineup.png) | 줄끝 빚쟁이 | 74.5 | 27.6 | 82.5 | 7.0 | 71.0 |
| [REEL-N03](enemy-roster/production/reel-lineup.png) | 접이식 수거꾼 | 78.5 | 34.0 | 75.1 | 9.0 | 89.9 |
| [REEL-N04](enemy-roster/production/reel-lineup.png) | 빈 스풀 도망꾼 | 66.2 | 26.9 | 96.2 | 7.0 | 71.0 |
| [KILN-B01](enemy-roster/production/kiln-lineup.png) ★ | 가마 어미 | 62.7 | 18.8 | 63.9 | 8.0 | 73.9 |
| [KILN-E01](enemy-roster/production/kiln-lineup.png) | 유약갑옷 파수 | 63.1 | 21.5 | 97.5 | 11.0 | 116.3 |
| [KILN-E02](enemy-roster/production/kiln-lineup.png) | 가마문 망치꾼 | 64.5 | 24.6 | 99.2 | 8.5 | 104.6 |
| [KILN-E03](enemy-roster/production/kiln-lineup.png) ★ | 재받이 달팽이 | 49.3 | 17.5 | 100.0 | 9.0 | 100.0 |
| [KILN-N01](enemy-roster/production/kiln-lineup.png) ★ | 옹기등 도약수 | 55.2 | 21.5 | 94.2 | 10.0 | 107.4 |
| [KILN-N02](enemy-roster/production/kiln-lineup.png) | 재꽃 도마뱀 | 73.4 | 32.5 | 72.6 | 8.5 | 103.5 |
| [KILN-N03](enemy-roster/production/kiln-lineup.png) | 가마재 발굽이 | 73.9 | 38.4 | 79.1 | 10.0 | 114.7 |
| [KILN-N04](enemy-roster/production/kiln-lineup.png) | 옹기귀 고블린 | 71.9 | 33.7 | 86.4 | 10.0 | 114.7 |
| [SCRIPT-B01](enemy-roster/production/script-lineup.png) | 접지 대서기 | 75.8 | 24.5 | 91.7 | 8.0 | 88.0 |
| [SCRIPT-E01](enemy-roster/production/script-lineup.png) | 잉크측량관 | 71.1 | 25.1 | 95.9 | 10.0 | 109.7 |
| [SCRIPT-E02](enemy-roster/production/script-lineup.png) | 각주 낭독자 | 71.8 | 26.6 | 95.6 | 9.0 | 126.1 |
| [SCRIPT-E03](enemy-roster/production/script-lineup.png) | 도장 집행자 | 70.3 | 25.2 | 96.9 | 7.5 | 88.0 |
| [SCRIPT-N01](enemy-roster/production/script-lineup.png) | 접지 서기 | 77.9 | 36.3 | 76.3 | 11.5 | 128.6 |
| [SCRIPT-N02](enemy-roster/production/script-lineup.png) | 밀랍 봉인병 | 70.6 | 31.3 | 89.6 | 9.0 | 110.7 |
| [SCRIPT-N03](enemy-roster/production/script-lineup.png) | 먹물 지우개 | 69.2 | 24.4 | 97.8 | 9.0 | 95.3 |
| [SCRIPT-N04](enemy-roster/production/script-lineup.png) | 책갈피 쥐 | 72.3 | 32.5 | 93.9 | 10.0 | 110.7 |
| [GLASS-B01](enemy-roster/production/glass-lineup.png) | 격자광 채집장 | 69.4 | 25.2 | 90.9 | 8.0 | 92.6 |
| [GLASS-E01](enemy-roster/production/glass-lineup.png) | 격자광 견습장 | 69.9 | 38.1 | 91.5 | 10.0 | 124.0 |
| [GLASS-E02](enemy-roster/production/glass-lineup.png) | 굴절창 광부 | 72.5 | 32.9 | 92.3 | 10.0 | 110.5 |
| [GLASS-E03](enemy-roster/production/glass-lineup.png) | 편광 방패병 | 61.8 | 25.9 | 98.2 | 9.5 | 96.2 |
| [GLASS-N01](enemy-roster/production/glass-lineup.png) | 격자광 채집꾼 | 67.3 | 28.0 | 98.1 | 8.0 | 82.2 |
| [GLASS-N02](enemy-roster/production/glass-lineup.png) | 유리톱니 벌레 | 64.7 | 24.8 | 99.0 | 7.0 | 87.3 |
| [GLASS-N03](enemy-roster/production/glass-lineup.png) | 반사판 수습꾼 | 69.9 | 29.1 | 94.5 | 7.0 | 71.8 |
| [GLASS-N04](enemy-roster/production/glass-lineup.png) ★ | 광맥 두더지 | 63.5 | 18.7 | 97.4 | 7.0 | 71.7 |
| [ROOT-B01](enemy-roster/production/root-lineup.png) | 뿌리 문턱지기 | 72.8 | 35.0 | 91.6 | 9.0 | 82.2 |
| [ROOT-E01](enemy-roster/production/root-lineup.png) | 가시뿌리 길잡이 | 62.6 | 30.8 | 98.3 | 7.0 | 82.2 |
| [ROOT-E02](enemy-roster/production/root-lineup.png) | 씨앗 방패수 | 69.0 | 26.4 | 87.8 | 7.0 | 71.0 |
| [ROOT-E03](enemy-roster/production/root-lineup.png) | 굴근 파수 | 72.9 | 25.2 | 95.0 | 8.0 | 77.3 |
| [ROOT-N01](enemy-roster/production/root-lineup.png) | 새뿌리 도약자 | 59.1 | 26.5 | 98.0 | 8.0 | 82.2 |
| [ROOT-N02](enemy-roster/production/root-lineup.png) | 열매갑 껍질꾼 | 67.3 | 28.6 | 96.9 | 8.0 | 82.2 |
| [ROOT-N03](enemy-roster/production/root-lineup.png) | 가시발 유충 | 61.4 | 26.2 | 98.2 | 9.0 | 99.8 |
| [ROOT-N04](enemy-roster/production/root-lineup.png) ★ | 뿌리혹 굴림이 | 76.9 | 46.7 | 95.3 | 11.5 | 146.4 |
| [ASH-B01](enemy-roster/production/ash-lineup.png) | 재등 행렬장 | 79.8 | 28.5 | 62.0 | 8.0 | 88.0 |
| [ASH-E01](enemy-roster/production/ash-lineup.png) ★ | 검댕 횃불수 | 69.6 | 21.6 | 89.3 | 6.0 | 61.7 |
| [ASH-E02](enemy-roster/production/ash-lineup.png) ★ | 향로 방패병 | 67.6 | 19.3 | 98.7 | 7.0 | 67.9 |
| [ASH-E03](enemy-roster/production/ash-lineup.png) | 불씨 추적자 | 72.8 | 31.5 | 91.2 | 8.0 | 88.0 |
| [ASH-N01](enemy-roster/production/ash-lineup.png) | 재깃발 도련이 | 65.8 | 24.5 | 99.0 | 6.5 | 71.3 |
| [ASH-N02](enemy-roster/production/ash-lineup.png) ★ | 등심지 살포꾼 | 64.8 | 18.3 | 96.2 | 5.0 | 54.3 |
| [ASH-N03](enemy-roster/production/ash-lineup.png) | 그을음 발굽이 | 74.1 | 25.3 | 91.9 | 7.0 | 67.4 |
| [ASH-N04](enemy-roster/production/ash-lineup.png) | 재받이 쥐 | 71.4 | 27.9 | 82.4 | 8.0 | 87.6 |
| [TIDE-B01](enemy-roster/production/tide-lineup.png) ★ | 염수 조수장 | 74.8 | 37.0 | 40.5 | 13.0 | 146.4 |
| [TIDE-E01](enemy-roster/production/tide-lineup.png) | 소금껍질 포수 | 76.6 | 36.2 | 80.7 | 11.0 | 124.0 |
| [TIDE-E02](enemy-roster/production/tide-lineup.png) ★ | 조개판 물띠꾼 | 80.3 | 42.8 | 84.0 | 12.0 | 146.4 |
| [TIDE-E03](enemy-roster/production/tide-lineup.png) | 물주머니 잠수병 | 74.7 | 38.4 | 92.2 | 10.0 | 104.6 |
| [TIDE-N01](enemy-roster/production/tide-lineup.png) | 염방울 튕김이 | 72.7 | 26.7 | 91.5 | 10.5 | 110.5 |
| [TIDE-N02](enemy-roster/production/tide-lineup.png) ★ | 소라창 수습꾼 | 79.2 | 42.2 | 68.4 | 13.0 | 146.4 |
| [TIDE-N03](enemy-roster/production/tide-lineup.png) | 소금발 게 | 75.0 | 33.5 | 76.4 | 11.0 | 146.4 |
| [TIDE-N04](enemy-roster/production/tide-lineup.png) ★ | 물결씨 유충 | 52.8 | 20.6 | 99.7 | 11.0 | 124.0 |
| [NAIL-B01](enemy-roster/production/nail-lineup.png) | 철길 쐐기장 | 77.5 | 28.0 | 84.9 | 8.0 | 87.6 |
| [NAIL-E01](enemy-roster/production/nail-lineup.png) ★ | 장대못 사수 | 73.1 | 19.9 | 92.8 | 7.0 | 65.5 |
| [NAIL-E02](enemy-roster/production/nail-lineup.png) | 접이창 경비 | 71.6 | 32.2 | 97.5 | 8.0 | 88.0 |
| [NAIL-E03](enemy-roster/production/nail-lineup.png) | 망치쐐기꾼 | 65.0 | 28.0 | 98.6 | 8.0 | 87.6 |
| [NAIL-N01](enemy-roster/production/nail-lineup.png) | 못주머니 도련이 | 57.0 | 26.5 | 99.2 | 11.0 | 127.0 |
| [NAIL-N02](enemy-roster/production/nail-lineup.png) ★ | 장대끝 견습 | 75.1 | 42.2 | 98.5 | 9.5 | 115.0 |
| [NAIL-N03](enemy-roster/production/nail-lineup.png) | 쐐기발 기어꾼 | 62.8 | 20.7 | 99.0 | 7.0 | 67.9 |
| [NAIL-N04](enemy-roster/production/nail-lineup.png) | 철편 줍이 | 65.9 | 28.6 | 99.2 | 9.0 | 109.7 |

</details>

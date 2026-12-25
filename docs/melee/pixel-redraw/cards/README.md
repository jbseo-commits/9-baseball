# 카드와 관문 장면 만드는 법

게임의 카드 90장과 관문의 「화살촉의 각인」, 「벽에 남은 글」을 만든 스크립트다. 결과는 `assets/melee` 아래에 있다.

| 파일 | 하는 일 |
| --- | --- |
| `scene.py` | 관문 두 장면, 촛불, 가시덩굴의 3D 밑그림 |
| `props.py` | 검, 갈고리 낫, 화살, 사슬, 밧줄처럼 여러 카드가 함께 쓰는 소품 |
| `shared1.py`, `shared2.py`, `hero.py`, `liv.py` | 카드별 밑그림. 함수 하나가 카드 한 장 |
| `dot.py`, `pixel.py` | 밑그림에서 빛의 세기와 부품 경계만 읽어 팔레트 색으로 다시 찍는다 |
| `recipes.py` | 카드별 색 테마, 불티, 원화에서 뽑는 인물의 자리 |
| `build.py` | 72장을 게임 폴더에 쓰고 목록을 갱신 |
| [`../film-cards`](../film-cards/README.md) | 기본 카드 18장. 전투 영상의 장을 한 칸도 바꾸지 않고 배경 위에 세운다 |
| `pack_gate.py` | 관문 두 장면과 횃불을 묶는다. 덱빌딩은 비 오는 밤, 에고는 노을 판을 쓴다 |

1. `pip install bpy numpy scipy pillow`
2. 이 폴더에서 `./render.sh 모듈 함수들`로 밑그림을 그린다. 예: `./render.sh liv livReap rootCross`. 촛불과 가시덩굴은 `python scene.py candle candle`, `python scene.py sprout sprout`.
3. 카드는 `python build.py`, 기본 카드는 `python ../film-cards/basics.py`, 관문은 `python scene.py arrows arrows`, `python scene.py marks marks`, `python dot.py arrows marks arrows:night marks:night`, `python pack_gate.py`.

밑그림 파일은 저장소에 넣지 않는다. `build.py`는 72장의 밑그림이 모두 있어야 돈다.

`manifest.json`과 `scenes.json`의 `look`은 가로 손패에서 보여 줄 높이다(0은 맨 위, 100은 맨 아래). 그림을 바꾸면 이 값도 눈으로 다시 정한다.

## 지킨 규칙

- 사람과 손을 3D로 만들지 않는다. 첫 시안의 리브가 마네킹처럼 보여 실패했다.
- 두 카드가 같은 구도를 쓰지 않는다. 주먹과 불꽃만 있는 그림은 없다.
- 두 사람이 함께 쓰는 카드에는 특정 인물의 무기나 얼굴을 넣지 않는다.

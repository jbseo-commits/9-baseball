# 큰 문의 수레와 가족

큰 문 장면(`src/melee/art/gate-passage.js`)의 수레, 할머니, 손주, 안뜰이다. 결과는 `assets/melee/prologue/gate-cart.png`와 `.json`.

| 파일 | 하는 일 |
| --- | --- |
| `people.py` | 손주. 연의 원화(`prologue/source/yeon-exit.png`)에서 미는 자세와 걷는 다리 여섯 자세를 가져와 털모자, 긴 망토, 붉은 목도리로 갈아입힌다 |
| `granny.py` | 할머니. 웃는 옆얼굴 원화에 흰 쪽머리, 숄, 주름을 입힌다. 문이 열리기 전엔 걱정스러운 얼굴이다 |
| `cart.py`, `yard.py` | 수레와 안뜰의 3D 밑그림. 빛과 부품 경계만 쓴다 |
| `pix.py` | 밑그림을 부품별 색 단계로 다시 찍는다 |
| `pack.py` | 한 장으로 묶는다 |

1. `pip install bpy numpy scipy pillow`
2. 이 폴더에서 `python cart.py back`, `python cart.py front`, `python cart.py wheel 0`부터 `wheel 5`까지, `python yard.py`
3. `python pack.py`

사람은 3D로 만들지 않는다. 뒤쪽과 앞쪽을 따로 그려 할머니가 그 사이에 앉는다. 수레가 한 바퀴의 1/48을 구를 때 바퀴가 7.5도 돌고, 손주는 발을 디딘 자세로 멈춘다.

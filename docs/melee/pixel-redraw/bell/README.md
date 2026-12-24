# 첫 종의 대답

세 번째 귀환에서 첫 종을 두드리는 장면이다. 이 폴더에서 `python arms.py`, `python bell.py`, `python bellpix.py`를 차례로 실행하면 `assets/melee/prologue/bell-answer.png`와 좌표 파일이 나온다. 필요한 것은 `bpy numpy scipy pillow`다.

- 손은 새로 그리지 않았다. 두 사람의 전신 초상(`portraits/hero.webp`, `portraits/liv.webp`)에서 무기를 쥔 팔을 떼어 정확히 90도 돌렸다. 그래서 도트가 뭉개지지 않고, 무기 끝이 종을 향한다.
- 몸에 가렸던 검은 검사의 뒤쪽 팔목은 보이는 갑옷 띠를 이어 채웠다. 리브의 긴 자루는 가운데를 줄였다.
- 종은 3D 밑그림에 도트를 정리했다. 흔들리는 그림이 다섯 장이다.
- 두드림은 0, 220, 850밀리초로 소리와 맞는다. 움직임은 `src/melee/art/first-touch.js`의 `knockAt`이다. 동작을 줄이면 세 번째로 닿은 순간에 멈춘다.

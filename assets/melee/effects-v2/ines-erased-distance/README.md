# 이네스 · 지워진 거리

[완성기 아틀라스](../../masteries/manifest.json)의 `shadowStep` 활성 셀에서 단검 끝 [130,104]을 기준으로 잡았다. 장판을 벗어난 이네스의 뒤로 청록 잔영이 짧게 풀리고 재가 흩어진다. 160×160 논리 픽셀 여섯 칸, 발 기준점 [80,144], 키색 #ff00ff를 사용한다.

1·2번 칸은 비어 있고 3번 칸에 잔영이 생긴다. 4번 칸에서 가장 선명하고 남은 두 칸에서 잦아든다. `erased-distance.json`은 직접 그린 픽셀 선분과 팔레트를 담는다. 전투에서 쓰는 효과와 검수용 PNG는 이 데이터로 그린다.

```sh
python3 assets/melee/effects-v2/ines-erased-distance/render.py
```

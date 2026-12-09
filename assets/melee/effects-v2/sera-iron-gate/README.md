# 세라 · 철문 돌파

기존 [세라 완성기 아틀라스 계약](../../masteries/manifest.json)의 `sera.moves.shieldRush`를 기준으로 했다. 철문 돌파가 발동할 때 방패의 접점 (125, 112)에서 파란 외곽과 밝은 겹선이 앞으로 밀려난다. 160×160 여섯 칸의 바탕은 #ff00ff다. 3번 셀은 준비, 4번은 접촉, 5·6번은 흩어지는 조각이다. 방패와 캐릭터는 기존 완성기 스프라이트에 있다.

Pillow에서 게임이 읽는 JSON 원본을 다시 그린다.

```sh
python3 assets/melee/effects-v2/sera-iron-gate/render.py
```

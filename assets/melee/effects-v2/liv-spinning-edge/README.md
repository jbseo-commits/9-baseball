# 리브 · 회전의 날끝

기존 [완성기 아틀라스](../../masteries/manifest.json)의 `liv.moves.hookReap` 활성 셀에 맞춰 그렸다. 리브의 장병기가 무릎 높이에서 그리는 낮은 호를 뒤에서부터 쌓고, 갈고리 끝 (154, 133)에서 가장 밝게 닿는다. 발 기준점은 (80, 144)이며 여섯 칸의 논리 크기는 각각 160×160이다. 키색은 #ff00ff이다.

3번 칸에서 낮은 호가 나타나고 4번에서 충돌한다. 뒤의 두 칸에서는 가시 모양 조각이 흩어진다. 기존 캐릭터 셀은 게임의 마스터리 아틀라스에 있다.

Pillow가 있는 환경에서 JSON 원본을 PNG로 재현한다.

```sh
python3 assets/melee/effects-v2/liv-spinning-edge/render.py
```

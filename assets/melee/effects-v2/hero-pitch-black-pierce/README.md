# 검은 검사 · 칠흑의 관통

기존 [완성기 아틀라스](../../masteries/manifest.json)의 `hero.moves.ironPoint` 활성 셀에 맞춰 그렸다. 청회색 직선이 좁은 칼끝 접점 (150, 95)에 집중되고, 앞뒤에서 닫히는 짧은 빛이 갈라진다. 발 기준점 (80, 144), 논리 크기 160×160, 여섯 칸, 키색 #ff00ff다.

3번 칸에서 칼길을 잡고 4번 셀에서 접촉한다. 뒤 두 칸에서 빛이 작아진다. JSON은 펜과 팔레트를 편집하는 원본이다. 게임 본체의 찌르기 자세는 기존 아틀라스를 사용한다.

```sh
python3 assets/melee/effects-v2/hero-pitch-black-pierce/render.py
```

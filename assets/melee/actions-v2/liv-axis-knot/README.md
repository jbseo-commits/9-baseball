# 리브 · 굳은 축의 매듭

갈고리의 축 왼쪽 완성기다. 승인된 준비, 낮은 하중, 접촉, 회복 네 칸 사이에 두 컷을 그렸다. 세 번째 컷에서는 낮아진 갈고리를 허리 높이로 채 올리고 다섯 번째 컷에서는 골반을 축으로 두 손을 거둔다. 기존 4번 접촉점 [136,52]과 시작 기준 260ms, 동작 길이 600ms를 사용한다.

- `axis-knot.png`는 160×160 여섯 칸, 발 기준 [80,144], 데모 키색 #ff00ff다. 48색 표기 통일을 위해 여섯 칸의 가장 어두운 외곽색을 #1a1218로 맞췄다.
- `liv-knot.webp`의 위 두 줄은 기존 640×320 아틀라스의 모든 픽셀을 그대로 담는다. 아래 줄의 왼쪽 두 칸에 새 컷이 들어간다. 다리, 장비, 얼굴은 현재 프로젝트의 승인 스프라이트를 기준으로 하며 두 팔과 자루를 논리 픽셀에서 연결해 그렸다. 합성 및 픽셀 선분은 `build.py`에 있다.
- 승인 원본은 프로젝트 파일 `assets/melee/masteries/liv.webp` 및 `assets/melee/masteries/manifest.json`의 리브 항목이다. 기준 커밋은 `e8d25734`, 원본 아틀라스 SHA-256은 `609bab79e7b0621b200c7e673001494ed657278a3b44b00c66f877ef5ce4a41b`다.

```sh
python3 assets/melee/actions-v2/liv-axis-knot/build.py assets/melee/masteries/liv.webp assets/melee/actions-v2/liv-axis-knot
```

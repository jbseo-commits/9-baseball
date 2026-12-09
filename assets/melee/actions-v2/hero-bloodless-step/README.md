# 검은 검사 · 무혈의 두 걸음

붉은 서약 오른쪽 완성기의 승인 자세 네 컷 사이에 두 컷을 그렸다. 세 번째 컷은 앞발을 눌러 몸통이 나오고 칼끝이 뒤따르는 순간이다. 다섯 번째 컷은 검을 거두며 낮은 착지 자세로 이어진다. 접점 [148,141]과 동작 시작 후 220ms 접촉·560ms 회복을 사용한다.

- `bloodless-step.png`는 160×160 여섯 칸, 발 기준 [80,144], 48색과 키색 #ff00ff다. 검수 원본의 외곽색은 #1a1218로 맞췄다.
- `hero-two-step.webp`의 위 두 줄은 승인 아틀라스의 모든 픽셀을 그대로 담는다. 아래 줄에 승인 복식의 분리 픽셀과 새로 그린 오른팔·검·착지 다리를 합쳐 두 컷을 넣었다.
- 승인 원본은 프로젝트의 `assets/melee/masteries/hero.webp`와 `assets/melee/masteries/manifest.json`에서 확인할 수 있다. 기준 커밋은 `e8d25734`, 원본 아틀라스 SHA-256은 `e82b823578c4c2c01d2ec140006b03851af869daa71f6443251f6e3f08140675`다.

```sh
python3 assets/melee/actions-v2/hero-bloodless-step/build.py assets/melee/masteries/hero.webp assets/melee/actions-v2/hero-bloodless-step
```

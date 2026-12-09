# 세라 · 납골문 봉인

납골의 성벽 왼쪽 완성기의 하중과 복귀에 한 컷씩을 그렸다. 낮게 방패를 고정하기 전에 앞무릎으로 무게를 옮기고, 고정 뒤에는 방패를 내민 채 몸을 끌어올린다. 방패 접점 [116,119], 동작 시작 후 240ms 접촉과 650ms 전체 길이를 유지한다.

- `ossuary-seal.png`는 160×160 여섯 칸에 48색과 키색 #ff00ff를 쓴다. 발 기준은 [80,144]이며 검수 이미지의 외곽색은 #1a1218로 통일했다.
- `sera-seal.webp`의 위 두 줄은 기존 아틀라스와 같은 픽셀이다. 아래 줄의 두 새 컷은 세라의 얼굴, 왼손 방패, 오른손 검과 양발의 원본 픽셀을 사용하고 무릎, 팔꿈치와 푸른 옷단을 이어 그렸다.
- 승인 원본은 프로젝트의 `assets/melee/masteries/sera.webp`와 `assets/melee/masteries/manifest.json`이다. 기준 커밋은 `e8d25734`, 아틀라스 SHA-256은 `0ac62f4f9e6f9f3c94d99d19ce0d5ac75a171118323fdadeeb5b7b01b5302b49`다.

```sh
python3 assets/melee/actions-v2/sera-ossuary-seal/build.py assets/melee/masteries/sera.webp assets/melee/actions-v2/sera-ossuary-seal
```

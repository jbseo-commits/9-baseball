# 세라 · 철문 돌파

철문 행진 왼쪽 완성기에 왼팔 방패를 가슴 가까이 붙이고 앞발에 체중을 싣는 컷과, 뒤발을 당기며 방패로 공간을 밀어내는 컷을 추가했다. 오른손은 짧은 검을 허리에 낮게 유지한다. 160×160 셀, 발 기준점 [80,144], 제4컷 접점 [125,112]다. 접촉 220ms, 접촉 자세 160ms, 전체 560ms와 기존 밀착 돌진을 유지한다.

원본은 이 프로젝트의 [세라 완성기 아틀라스](../../masteries/sera.webp)다. SHA-256 `0ac62f4f9e6f9f3c94d99d19ce0d5ac75a171118323fdadeeb5b7b01b5302b49`. 두 행의 승인 RGBA를 유지하고 세 번째 행에 새 두 셀을 담았다. 얼굴·장비는 승인 픽셀을 사용하고 관절과 중간 실루엣을 160픽셀 그리드에서 다시 그렸다. 40ms 준비 효과는 [기존 효과 자료](../../effects-v2/sera-iron-gate/README.md)를 참고할 수 있다. 외부 제작 에셋과 추가 라이선스 고지 의무는 없다.

```sh
python3 assets/melee/actions-v2/sera-iron-gate-breakthrough/build.py assets/melee/masteries/sera.webp /tmp/sera-iron-gate-drive
```

빌더는 Pillow로 투명 WebP 아틀라스와 키색 배경의 네이티브 6셀 편집본을 출력한다.

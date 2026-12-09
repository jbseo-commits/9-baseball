# 세라 · 열린 철문의 추격

‘철문 행진’ 오른쪽 완성기 `shieldRush/tempo`의 ACTION이다. 앞발을 딛고 왼팔 방패를 내미는 자세와, 뒷발을 당겨 제동하면서 오른손 검을 거두는 자세를 그렸다. 발 피벗 [80,144], 제4컷 접점 [125,112], 시작 후 220ms 접촉, 160ms 접촉 자세와 총 560ms 길이를 사용한다.

- 승인 원본은 이 저장소 `e8d257344683f658387d7890348520972c548d82`의 `assets/melee/masteries/sera.webp`다. SHA-256 `0ac62f4f9e6f9f3c94d99d19ce0d5ac75a171118323fdadeeb5b7b01b5302b49`, 원본 제작 자료 ID `exec-b1aa0911-b88a-4bf5-91cf-1dd9c4886dc8.png`.
- `build.py`가 승인 얼굴, 오른손 검과 왼팔 방패를 살리고 새 팔·갑옷·다리 이음새를 160×160 정수 좌표에서 조립한다. 제작 원본은 마젠타 키의 960×160 PNG, 런타임은 640×480 무손실 WebP다.
- 승인 여덟 셀의 RGBA는 동일하다. 왼쪽 ‘철문 돌파’와 모션 줄이기는 네 승인 자세를 재생한다. 이 완성기 뒤에 이어지는 기존 돌진은 별도 시퀀스로 재생된다.

```sh
python assets/melee/actions-v2/sera-open-gate-pursuit/build.py assets/melee/masteries/sera.webp /tmp/sera-open-gate-pursuit
```

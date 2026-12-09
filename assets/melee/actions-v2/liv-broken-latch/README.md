# 리브 · 끊긴 걸쇠

‘갈고리의 축’ 오른쪽 완성기 `hookBind/retreat`의 ACTION이다. 낮게 댄 자루를 끌어올리는 자세와, 갈고리를 풀면서 자루를 골반 쪽으로 당기는 자세를 그렸다. 발 피벗 [80,144], 제4컷 접점 [136,52], 시작 후 260ms 접촉, 150ms 접촉 자세와 총 600ms 길이를 사용한다.

- 승인 원본은 이 저장소 `e8d257344683f658387d7890348520972c548d82`의 `assets/melee/masteries/liv.webp`다. SHA-256 `609bab79e7b0621b200c7e673001494ed657278a3b44b00c66f877ef5ce4a41b`, 원본 제작 자료 ID `exec-5b1a5cc8-a7c3-4e80-911c-69749d68f3b6.png`.
- `build.py`가 승인 얼굴·땋은 머리·의상·갈고리날 픽셀을 사용하고 새 양팔과 자루를 160×160 정수 격자에 그린다. 원본은 마젠타 키의 960×160 PNG, 런타임은 640×480 무손실 WebP다.
- 승인 여덟 셀의 RGBA는 동일하다. 모션 줄이기는 네 승인 자세를 재생한다. 완성기 뒤의 기존 원거리 후퇴는 별도 시퀀스다.

```sh
python assets/melee/actions-v2/liv-broken-latch/build.py assets/melee/masteries/liv.webp /tmp/liv-broken-latch
```

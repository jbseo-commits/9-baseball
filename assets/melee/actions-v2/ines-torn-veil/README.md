# 이네스 · 찢어진 장막

‘장막 아래’ 왼쪽 완성기 `crossRiposte/rip`의 ACTION이다. 교차한 단검을 풀면서 어깨를 먼저 돌리는 컷과 앞발에 체중을 싣고 양팔을 여는 컷을 그렸다. 발 피벗 [80,144], 제4컷 접점 [135,81], 90ms 접촉 시작, 120ms 접촉 자세와 총 510ms 길이를 사용한다.

- 승인 원본은 이 저장소 `e8d257344683f658387d7890348520972c548d82`의 `assets/melee/masteries/ines.webp`다. SHA-256 `1fe389521c0dd011ab26e6e334d68fe56485a6b9a8d8ec7bcca8e6d2221cb6ee`, 원본 제작 자료 ID `exec-efab43a2-91f0-4a24-a1c1-8a5eef5145b7.png`.
- `build.py`가 얼굴·땋은 머리·의상과 두 승인 단검을 사용하고, 새 팔과 발 위치를 160×160 정수 격자에 그린다. 제작 원본은 마젠타 키의 960×160 PNG, 런타임은 640×480 무손실 WebP다.
- 승인 여덟 셀의 RGBA는 동일하다. 오른쪽 ‘쌍칼 잔흔’과 모션 줄이기는 네 승인 자세를 재생한다.

```sh
python assets/melee/actions-v2/ines-torn-veil/build.py assets/melee/masteries/ines.webp /tmp/ines-torn-veil
```

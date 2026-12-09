# 이네스 · 발자국의 막

사라진 발자국 오른쪽 완성기에 앞발을 놓고 골반을 뒤따라 넘기는 자세와, 단검을 앞뒤로 나눠 든 채 일어서는 자세를 한 컷씩 더했다. 승인 네 컷을 이어 접점 [130,104], 시작 뒤 210ms 접촉과 500ms 전체 길이를 유지한다.

- `footprint-veil.png`는 160×160 여섯 칸과 발 기준 [80,144], 47색과 키색 #ff00ff를 쓴다. 검수 이미지의 외곽색은 #1a1218로 통일했다.
- `ines-veil.webp`의 위 두 줄은 승인 아틀라스와 픽셀 단위로 동일하다. 아래 두 컷의 다리와 팔, 두 단검은 승인된 얼굴·땋은 머리·가죽 갑옷과 이어지도록 논리 픽셀에서 그렸다.
- 승인 원본은 `assets/melee/masteries/ines.webp`와 `assets/melee/masteries/manifest.json`이다. 기준 커밋 e8d25734, 아틀라스 SHA-256 `1fe389521c0dd011ab26e6e334d68fe56485a6b9a8d8ec7bcca8e6d2221cb6ee`.

```sh
python3 assets/melee/actions-v2/ines-footprint-veil/build.py assets/melee/masteries/ines.webp assets/melee/actions-v2/ines-footprint-veil
```

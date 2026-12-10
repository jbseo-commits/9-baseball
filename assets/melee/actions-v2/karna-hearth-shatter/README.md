# 카르나 · 화덕 파쇄

잿불의 심장 왼쪽 완성기의 준비, 들어 올리기, 땅과 만나는 순간, 낮은 안정 자세를 유지했다. 3번 컷에서는 발과 몸이 먼저 내려가고, 6번 컷에서는 낮게 앉았던 몸을 자루와 함께 일으킨다. 도끼 접점 [140,132], 시작 뒤 350ms 접촉과 730ms 전체 시간을 사용한다.

- `hearth-shatter.png`는 160×160 여섯 칸, 발 기준 [80,144], 48색과 키색 #ff00ff다. 검수 이미지의 외곽색은 #1a1218로 통일했다.
- `karna-hearth.webp`의 위 두 줄은 기존 아틀라스와 픽셀 단위로 동일하다. 아래 두 셀은 승인된 갑옷과 도끼 날을 바탕으로, 양손과 자루, 굽히고 펴는 두 팔을 논리 픽셀에서 이어 그렸다.
- 승인 원본은 `assets/melee/masteries/karna.webp`와 `assets/melee/masteries/manifest.json`이다. 기준 커밋 e8d25734, 아틀라스 SHA-256 `4c2af1d21f777ddd79bb08829fb90c848e0598d06f5282b7caf7f81fa489d49f`.

```sh
python3 assets/melee/actions-v2/karna-hearth-shatter/build.py assets/melee/masteries/karna.webp assets/melee/actions-v2/karna-hearth-shatter
```

전용 접촉 셀은 프로젝트 소유의 기존 완성기 실루엣(`f8cbfc19`)을 기준으로 생성한 원화에서 준비했다. 접촉 4번에만 `contact.png`를 사용한다. 발 기준점 (80, 144), 무기 접점 (127, 143), 투명 포함 40색. `contact.ora`의 인물과 날 레이어를 합쳐 동일하게 재현한다. 나머지 다섯 셀과 재생 시간은 원래 매니페스트를 따른다. 원화 SHA-256 `efb497bc2fe826660bf02ea65b87e59332dac6e1e93e01425e1fe71f449c9023`.

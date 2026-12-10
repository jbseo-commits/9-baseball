# 검은 검사 · 붉은 쐐기

붉은 서약 왼쪽 완성기의 160×160 도트 모션. 앞발로 바닥을 디디며 검을 내미는 자세와, 베고 나서 앞무릎을 낮추는 자세를 추가했다. 접촉은 제4컷 [148,141]에서 시작 후 220ms, 유지 160ms, 전체 560ms다. 기준점은 [80,144]다.

원본은 이 저장소 `e8d25734`의 [검은 검사 완성기 아틀라스](../../masteries/hero.webp)와 [제작 기록](../../masteries/source.json)이다. 아틀라스의 승인 여덟 셀을 그대로 쓰고, 새 두 셀은 그 인물·무기 픽셀과 네이티브 도트로 그렸다. 프로젝트 내부 원본을 사용했다.

저장소 루트에서 다음 명령으로 런타임 WebP와 960×160 키색 검수 PNG를 재현한다.

```sh
python3 assets/melee/actions-v2/hero-red-wedge/build.py assets/melee/masteries/hero.webp /tmp/hero-red-wedge
```

프리뷰 경로는 `melee.html?technique=scarfBreak&branch=left`다. 가슴에 정밀 받기를 배치하고 붉은 파문을 완성기로 예약해 재생한다.

전용 접촉 셀은 프로젝트 소유의 기존 완성기 실루엣(`f8cbfc19`)을 기준으로 생성한 원화에서 준비했다. 접촉 4번에만 `contact.png`를 사용한다. 발 기준점 (80, 144), 무기 접점 (155, 106), 투명 포함 47색. `contact.ora`의 인물과 날 레이어를 합쳐 동일하게 재현한다. 나머지 다섯 셀과 재생 시간은 원래 매니페스트를 따른다. 원화 SHA-256 `646022e9ae4e84366fcd6402b3c40ccd43c16371284023ba9ff2d296fc57d6f1`.

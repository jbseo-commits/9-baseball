# 리브 · 가시밭 쓸기

‘가시의 원무’의 왼쪽 완성기 `hookReap/crush`용 ACTION. 준비와 뒤로 감아 쥐는 자세 뒤에 체중 이동을, 바닥에 닿은 다음에는 장병기를 들어 올리는 동작을 끼웠다. 발 피벗은 [80, 144]. 네 승인 셀의 런타임 RGBA는 그대로다. 오른쪽 ‘회전의 날끝’과 모션 감소 설정에서는 네 승인 셀을 재생한다.

- 원본은 이 저장소 `e8d257344683f658387d7890348520972c548d82`의 `assets/melee/masteries/liv.webp`다. SHA-256 `609bab79e7b0621b200c7e673001494ed657278a3b44b00c66f877ef5ce4a41b`. 원본 생성 자료의 ID는 `exec-5b1a5cc8-a7c3-4e80-911c-69749d68f3b6.png`다. 기존 프로젝트 아트에서 얼굴, 망토, 장병기 날, 부츠를 가져왔다.
- `build.py`는 새 자세의 관절, 옷 주름, 손과 자루를 160×160 정수 좌표에 그린다. 제작 원본 PNG는 마젠타 매트의 960×160 시트다. 런타임 WebP는 640×480의 무손실 RGBA다.
- 네 번째 칸 접점 [154, 133]은 시작 후 260ms다. 동작은 총 620ms다. 투사체, 적 피격 이펙트와 전투 판정은 기존 구현을 사용한다.

Pillow 설치 후 아래 명령으로 아틀라스와 마젠타 원본을 다시 만들 수 있다.

```sh
python assets/melee/actions-v2/liv-thornfield-sweep/build.py assets/melee/masteries/liv.webp /tmp/liv-thornfield-sweep
```

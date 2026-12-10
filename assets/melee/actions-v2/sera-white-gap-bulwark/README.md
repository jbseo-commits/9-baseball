# 세라 · 흰 틈의 방벽

납골의 성벽 오른쪽 완성기에 하중을 낮추며 왼손 방패를 닫는 자세와, 오른손 검을 방패 옆으로 끌어올리는 자세를 추가했다. 제4컷 [116,119]에 시작 후 240ms에 닿는다. 접촉 자세는 200ms, 전체는 650ms다. 160×160 도트 셀과 발 기준점 [80,144]를 따른다.

이 저장소 `e8d25734`의 [세라 승인 아틀라스](../../masteries/sera.webp)와 [제작 기록](../../masteries/source.json)을 사용했다. 승인 여덟 셀의 RGBA를 보존했다. 새 자세는 승인 팔레트·장비의 픽셀을 사용해 정수 격자에 그렸다.

```sh
python3 assets/melee/actions-v2/sera-white-gap-bulwark/build.py assets/melee/masteries/sera.webp /tmp/sera-white-gap-bulwark
```

게임용 WebP와 960×160 검수 PNG를 같은 명령으로 재현한다. `melee.html?technique=shieldHold&branch=right` 훈련에서 가슴 높이에 넓은 가드를 두고 완성기를 예약해 재생한다.

### 재등 그늘 접촉 원화

일어서며 방패 위 모서리로 탄을 들어 올린다. 이 프로젝트의 세라 원화를 참조해 생성한 전용 포즈를 기존 세라 팔레트와 발 기준에 맞춰 정리했다. 편집 원본은 투명한 160×160 `contact.png`다. 공용 방어의 기본 동작과 원본 시트는 보존한다. 완성기 패킹 시 네 번째 칸에 이 포즈를 넣으며 방패 접점은 [124, 75]이다. 저장소 루트에서 `python3 assets/melee/actions-v2/masteries/build.py`로 재생성한다.

`contact.ora`에는 보이는 방패와 인물·검 픽셀을 별도 레이어로 담았다. 레이어를 합치면 패커가 읽는 `contact.png`와 RGBA 전체가 일치한다.

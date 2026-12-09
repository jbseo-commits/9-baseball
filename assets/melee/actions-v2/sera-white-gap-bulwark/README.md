# 세라 · 흰 틈의 방벽

납골의 성벽 오른쪽 완성기에 하중을 낮추며 왼손 방패를 닫는 자세와, 오른손 검을 방패 옆으로 끌어올리는 자세를 추가했다. 제4컷 [116,119]에 시작 후 240ms에 닿는다. 접촉 자세는 200ms, 전체는 650ms다. 160×160 도트 셀과 발 기준점 [80,144]를 따른다.

이 저장소 `e8d25734`의 [세라 승인 아틀라스](../../masteries/sera.webp)와 [제작 기록](../../masteries/source.json)을 사용했다. 승인 여덟 셀의 RGBA를 보존했다. 새 자세는 승인 팔레트·장비의 픽셀을 사용해 정수 격자에 그렸다.

```sh
python3 assets/melee/actions-v2/sera-white-gap-bulwark/build.py assets/melee/masteries/sera.webp /tmp/sera-white-gap-bulwark
```

게임용 WebP와 960×160 검수 PNG를 같은 명령으로 재현한다. `melee.html?technique=shieldHold&branch=right` 훈련에서 가슴 높이에 넓은 가드를 두고 완성기를 예약해 재생한다.

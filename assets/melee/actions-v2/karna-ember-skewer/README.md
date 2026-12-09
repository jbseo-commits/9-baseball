# 카르나 · 재불 꿰기

잿불의 심장 오른쪽 완성기에 도끼가 머리 위에서 앞으로 넘어가는 자세와, 무릎으로 하중을 받으며 도끼날을 들어 올리는 자세를 추가했다. 도끼날은 제4컷 [140,132]에서 시작 후 350ms에 닿는다. 접촉 자세 160ms, 전체 730ms이며 160×160 도트 셀의 발 기준점은 [80,144]다.

이 저장소 `e8d25734`의 [카르나 승인 아틀라스](../../masteries/karna.webp)와 [제작 기록](../../masteries/source.json)을 사용했다. 승인 셀 여덟 장의 RGBA를 보존했다. 새 셀은 승인 외형과 무기를 그대로 사용해 정수 픽셀 격자에서 그렸다.

```sh
python3 assets/melee/actions-v2/karna-ember-skewer/build.py assets/melee/masteries/karna.webp /tmp/karna-ember-skewer
```

이 명령은 게임용 WebP와 960×160 검수 PNG를 재현한다. `melee.html?technique=emberHew&branch=right` 훈련에서 가슴 정밀 받기와 강반격을 놓고 완성기를 예약하면 재생된다.

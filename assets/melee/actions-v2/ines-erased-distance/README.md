# 이네스 · 지워진 거리

사라진 발자국 왼쪽 완성기에 몸을 낮춰 들어가는 자세와 두 단검을 거두며 일어나는 자세를 추가했다. 제4컷 [130,104]에 시작 후 210ms에 닿는다. 접촉 자세 130ms, 전체 500ms다. 160×160 도트 셀과 발 기준점 [80,144]를 사용한다.

이 저장소 `e8d25734`의 [이네스 승인 아틀라스](../../masteries/ines.webp)와 [제작 기록](../../masteries/source.json)을 사용했다. 승인 여덟 셀의 RGBA를 보존했다. 기존 [청록 잔영 효과](../../effects-v2/ines-erased-distance/README.md)는 [원래 초안 PR #217](https://github.com/jbseo-commits/9-baseball/pull/217)에 있다. 준비 효과와 접촉 효과는 6컷의 제4컷을 함께 참조한다.

```sh
python3 assets/melee/actions-v2/ines-erased-distance/build.py assets/melee/masteries/ines.webp /tmp/ines-erased-distance
```

게임용 WebP와 960×160 검수 PNG를 재현한다. `melee.html?technique=shadowStep&branch=left` 훈련에서 잔영 회피 완성기를 예약해 장판을 벗어나면 재생된다.

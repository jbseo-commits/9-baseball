# 리브 · 회전의 날끝

가시의 원무 오른쪽 완성기에 앞발에 체중을 실으며 자루를 세우는 자세와 갈고리를 당겨 거두는 자세를 추가했다. 제4컷 [154,133]에 시작 후 260ms에 닿는다. 접촉 자세 160ms, 전체 620ms다. 160×160 도트 셀과 발 기준점 [80,144]를 사용한다.

이 저장소 `e8d25734`의 [리브 승인 아틀라스](../../masteries/liv.webp)와 [제작 기록](../../masteries/source.json)을 썼다. 승인 여덟 셀의 RGBA를 보존했다. 기존 [회전 효과](../../effects-v2/liv-spinning-edge/README.md)는 [원래 초안 PR #211](https://github.com/jbseo-commits/9-baseball/pull/211)의 `7c8b7b5c`를 최신 기준에 적용했다. 준비 효과와 접촉 효과는 모두 6컷의 활성 제4컷을 참조한다.

```sh
python3 assets/melee/actions-v2/liv-spinning-edge/build.py assets/melee/masteries/liv.webp /tmp/liv-spinning-edge
```

같은 명령으로 게임용 WebP와 960×160 검수 PNG를 재현한다. `melee.html?technique=hookReap&branch=right` 훈련에서 가슴에 커트 가드와 정밀 받기를 놓고 완성기를 예약해 재생한다.

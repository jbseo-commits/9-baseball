# 잿가마 길에서 철침목 길까지 · 전장 원화 6장

[원화 의뢰서](../BACKDROP-COMMISSION-20261217.ko.md)의 다섯 장에 **꺼진 재의 행렬로**를 더했다. 3막에 들어서면 멀리 회랑과 붉은 등이 보이고, 재등 행렬장과 마주할 때 기존 전용 회랑으로 들어간다. 이로써 열 지역이 각기 다른 풍경을 갖는다.

## 전투 화면 비교

왼쪽은 의뢰 시점(`a3244f9`), 오른쪽은 이번 제작본이다. 915×412에서 같은 적과 같은 시드로 첫 손패를 열었다. 아래 표와 같은 순서다.

![잿가마 길, 꺼진 재의 행렬로, 이음돌 둑길, 각광 채석장, 염풍 갯벌, 철침목 길의 변경 전후](before-after.webp)

| 지역과 원본 PNG | 등록본 | 전투 확인 경로 | 장면의 기준 |
| --- | --- | --- | --- |
| [KILN · 잿가마 길](cinder.png) | [cinder](../../../assets/melee/bg-cinder.webp) | `melee.html?fight=KILN-N01` | 잿빛 가마들 사이 마지막 주황 불씨 |
| [ASH · 꺼진 재의 행렬로](ashroad.png) | [ashroad](../../../assets/melee/bg-ashroad.webp) | `melee.html?fight=ASH-E02` | 재가 날리는 길과 붉은 등 |
| [SCRIPT · 이음돌 둑길](causeway.png) | [causeway](../../../assets/melee/bg-causeway.webp) | `melee.html?fight=SCRIPT-N01` | 젖은 돌 위 봉인 등불과 쪽빛 수면 |
| [GLASS · 각광 채석장](quarry.png) | [quarry](../../../assets/melee/bg-quarry.webp) | `melee.html?fight=GLASS-N01` | 반사경과 마주 보는 청록 결정 |
| [TIDE · 염풍 갯벌](flats.png) | [flats](../../../assets/melee/bg-flats.webp) | `melee.html?fight=TIDE-N01` | 물이 빠진 소금 웅덩이와 등대 |
| [NAIL · 철침목 길](ironmile.png) | [ironmile](../../../assets/melee/bg-ironmile.webp) | `melee.html?fight=NAIL-N01` | 침목과 노란 신호등 |

비교 화면을 재현하려면 경로 끝에 `&seed=18&fighter=hero`를 붙인다. ASH·TIDE·NAIL은 `fighter=liv`로 촬영했다. 본 원정에서는 2막 KILN과 3막 ASH 일반·엘리트에 새 그림이 나온다. `ASH-B01`은 전용 `ash`를 유지한다. 기존 주물터와 묘지는 각각 REEL과 ROOT에 남겼다.

## 출처와 등록본 재현

이 폴더의 1672×941 PNG 6장은 지역 설정에 맞춰 OpenAI ImageGen으로 새로 생성한 원본이다. 외부 작품의 이미지나 타사 에셋을 삽입하지 않았다. 비교표는 게임의 빌드 화면을 촬영해 나란히 배치했다. 게임에는 480×270 무손실 WebP만 등록한다.

저장소 루트에서 ImageMagick으로 다음과 같이 변환했다.

```sh
for key in cinder ashroad causeway quarry flats ironmile
do
  convert "docs/melee/backdrops-20261217/$key.png" -sample '480x270!' -strip \
    -define webp:lossless=true -quality 100 "assets/melee/bg-$key.webp"
done
```

[전장 목록](../../../assets/melee/stages/stage-manifest.json)과 [레이어 구성](../../../assets/melee/stages/layers/layer-plan.json)에 등록하고, 그림의 실제 광원에 맞춰 조명과 그림자, 입자 위치를 조정했다. 새 여섯 곳은 비와 번개를 끄고 각 지역의 기존 음악과 환경음을 유지한다.

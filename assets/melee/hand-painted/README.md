# 보상부터 전투까지 이어지는 그림

공용 22장, 검은 검사와 리브의 전용 카드 각 17장, 네 덱의 완성기 각 2장이다. 공용 카드에서는 얼굴과 고유 장비를 드러내지 않는다. 인물이 나오는 카드는 한 사람당 서너 장뿐이다. 모든 이름은 실제 카드 정의와 성장 경로에서 읽는다. 이름과 숫자, 범위는 그림에 굽지 않는다.

원본은 [3D 밑그림과 도트 정리 스크립트](../../../docs/melee/pixel-redraw/cards)다. 물건은 빛과 형태를 3D로 먼저 잡고 정해 둔 팔레트에서 색을 고른다. 인물은 새로 만들지 않고 게임에 있는 `finisher-cinematic-v1`과 `ego-refusal` 원화에서 뽑는다. 외부 이미지나 코드를 편입하지 않았다. 별도 외부 라이선스나 표기 요건은 없다.

크기는 128×96이다. 폰에서는 가운데 네모만 보이므로 중요한 것을 가운데 96칸 안에 둔다. 다시 만드는 법은 위 폴더의 `README.md`에 있다. 좌표는 왼쪽 위를 (0, 0)으로 둔다. `focus`는 시선이 머무르는 밝은 자리다. 전투의 충돌 판정에는 쓰지 않는다.

시작 덱의 선행 카드와 연계 카드는 [별도 여덟 장](../first-cards/README.md)을 쓴다. 보상 그림과 완성기 예고는 카드 한 장의 순간을 보여 주고, 전용기 시연은 기존 연속 동작으로 재생한다.

## 검은 검사

| 검은 검사 / 맹세의 날 / CARD | 검은 검사 / 철야 찌르기 / CARD | 검은 검사 / 붉은 파문 / CARD | 검은 검사 / 추격의 박자 / CARD |
| --- | --- | --- | --- |
| ![hero-oathEdge.png](hero-oathEdge.png) | ![hero-ironPoint.png](hero-ironPoint.png) | ![hero-scarfBreak.png](hero-scarfBreak.png) | ![hero-pursuitBeat.png](hero-pursuitBeat.png) |

| 검은 검사 / 철야의 벼림 / CARD | 검은 검사 / 핏실 좁히기 / CARD | 검은 검사 / 발굽 가드 / CARD | 검은 검사 / 철침의 초점 / CARD |
| --- | --- | --- | --- |
| ![hero-midnightSteel.png](hero-midnightSteel.png) | ![hero-redLine.png](hero-redLine.png) | ![hero-stepGuard.png](hero-stepGuard.png) | ![hero-ironSet.png](hero-ironSet.png) |

| 검은 검사 / 칼등 교차 / CARD | 검은 검사 / 칼자국 새기기 / CARD | 검은 검사 / 파고드는 베기 / CARD | 검은 검사 / 칼 돌려막기 / CARD |
| --- | --- | --- | --- |
| ![hero-knifeBridge.png](hero-knifeBridge.png) | ![hero-heroNotch.png](hero-heroNotch.png) | ![hero-heroLunge.png](hero-heroLunge.png) | ![hero-heroWhirl.png](hero-heroWhirl.png) |

| 검은 검사 / 칼 돌려 거두기 / CARD | 검은 검사 / 검 끝 고르기 / CARD | 검은 검사 / 피로 새긴 맹세 / CARD | 검은 검사 / 검흔 베기 / CARD |
| --- | --- | --- | --- |
| ![hero-heroSheathe.png](hero-heroSheathe.png) | ![hero-heroFocus.png](hero-heroFocus.png) | ![hero-heroScar.png](hero-heroScar.png) | ![hero-heroRelease.png](hero-heroRelease.png) |

| 검은 검사 / 맹세의 일격 / CARD | 검은 검사 / 붉은 쐐기 / CARD | 검은 검사 / 무혈의 두 걸음 / CARD | 검은 검사 / 칠흑의 관통 / CARD |
| --- | --- | --- | --- |
| ![hero-heroOath.png](hero-heroOath.png) | ![hero-scarfBreak-breach.png](hero-scarfBreak-breach.png) | ![hero-scarfBreak-tempo.png](hero-scarfBreak-tempo.png) | ![hero-ironPoint-rip.png](hero-ironPoint-rip.png) |

| 검은 검사 / 철야 봉쇄 / CARD |
| --- |
| ![hero-ironPoint-crush.png](hero-ironPoint-crush.png) |


## 리브

| 리브 / 자루 가로막기 / CARD | 리브 / 갈고리 고정 / CARD | 리브 / 가시 휩쓸기 / CARD | 리브 / 지렛대 받기 / CARD |
| --- | --- | --- | --- |
| ![liv-shaftGuard.png](liv-shaftGuard.png) | ![liv-hookBind.png](liv-hookBind.png) | ![liv-hookReap.png](liv-hookReap.png) | ![liv-leverGuard.png](liv-leverGuard.png) |

| 리브 / 갈고리 거두기 / CARD | 리브 / 가시뿌리 가드 / CARD | 리브 / 자루 반동 / CARD | 리브 / 축 세우기 / CARD |
| --- | --- | --- | --- |
| ![liv-resetHook.png](liv-resetHook.png) | ![liv-reapRoot.png](liv-reapRoot.png) | ![liv-reapBack.png](liv-reapBack.png) | ![liv-bindShaft.png](liv-bindShaft.png) |

| 리브 / 갈고리 걸쇠 / CARD | 리브 / 가시 심기 / CARD | 리브 / 낫 돌려막기 / CARD | 리브 / 낫 돌려 거두기 / CARD |
| --- | --- | --- | --- |
| ![liv-bindLatch.png](liv-bindLatch.png) | ![liv-livBarb.png](liv-livBarb.png) | ![liv-livWhirl.png](liv-livWhirl.png) | ![liv-livFurl.png](liv-livFurl.png) |

| 리브 / 낮게 쓸기 / CARD | 리브 / 감아쥐기 / CARD | 리브 / 피 묻은 가시 / CARD | 리브 / 가시 거두기 / CARD |
| --- | --- | --- | --- |
| ![liv-livSweep.png](liv-livSweep.png) | ![liv-livCoil.png](liv-livCoil.png) | ![liv-livBleed.png](liv-livBleed.png) | ![liv-livReap.png](liv-livReap.png) |

| 리브 / 수확의 낫질 / CARD | 리브 / 가시밭 쓸기 / CARD | 리브 / 회전의 날끝 / CARD | 리브 / 굳은 축의 매듭 / CARD |
| --- | --- | --- | --- |
| ![liv-livHarvest.png](liv-livHarvest.png) | ![liv-hookReap-crush.png](liv-hookReap-crush.png) | ![liv-hookReap-rip.png](liv-hookReap-rip.png) | ![liv-hookBind-guard.png](liv-hookBind-guard.png) |

| 리브 / 끊긴 걸쇠 / CARD |
| --- |
| ![liv-hookBind-retreat.png](liv-hookBind-retreat.png) |


## 공용

| 공용 / 전열 짚기 / CARD | 공용 / 짧은 베기 / CARD | 공용 / 빈틈 좁히기 / CARD | 공용 / 되감는 가로막기 / CARD |
| --- | --- | --- | --- |
| ![shared-laneProbe.png](shared-laneProbe.png) | ![shared-quickCut.png](shared-quickCut.png) | ![shared-advanceWedge.png](shared-advanceWedge.png) | ![shared-foldedRow.png](shared-foldedRow.png) |

| 공용 / 이음 받기 / CARD | 공용 / 묶음 버티기 / CARD | 공용 / 틈새 받아내기 / CARD | 공용 / 엇물린 반격 / CARD |
| --- | --- | --- | --- |
| ![shared-pivotStep.png](shared-pivotStep.png) | ![shared-overlapBrace.png](shared-overlapBrace.png) | ![shared-sleeveSeal.png](shared-sleeveSeal.png) | ![shared-crossCut.png](shared-crossCut.png) |

| 공용 / 칼길 열기 / CARD | 공용 / 되받는 십자 / CARD | 공용 / 맞받을 채비 / CARD | 공용 / 숨 고르기 / CARD |
| --- | --- | --- | --- |
| ![shared-slashRelay.png](shared-slashRelay.png) | ![shared-crossCurrent.png](shared-crossCurrent.png) | ![shared-lastWord.png](shared-lastWord.png) | ![shared-readyBreath.png](shared-readyBreath.png) |

| 공용 / 기력 비축 / CARD | 공용 / 피의 값 / CARD | 공용 / 상처 읽기 / CARD | 공용 / 결 모으기 / CARD |
| --- | --- | --- | --- |
| ![shared-storeStrength.png](shared-storeStrength.png) | ![shared-bloodPrice.png](shared-bloodPrice.png) | ![shared-scarReading.png](shared-scarReading.png) | ![shared-gatherEdge.png](shared-gatherEdge.png) |

| 공용 / 상처 베기 / CARD | 공용 / 축 터뜨리기 / CARD | 공용 / 마지막 숨 / CARD | 공용 / 강철 신경 / CARD |
| --- | --- | --- | --- |
| ![shared-woundCut.png](shared-woundCut.png) | ![shared-edgeBurst.png](shared-edgeBurst.png) | ![shared-lastBreath.png](shared-lastBreath.png) | ![shared-ironNerve.png](shared-ironNerve.png) |

| 공용 / 일도양단 / CARD | 공용 / 흐름 뒤집기 / CARD |
| --- | --- |
| ![shared-cleave.png](shared-cleave.png) | ![shared-tideTurn.png](shared-tideTurn.png) |

# 관문의 네 전사

캐릭터 선택에서 전신과 초상을 전환할 수 있다. 전환한 상태로 다른 인물을 고르면 같은 구도에서 표정을 비교할 수 있다. 원정 덱 선택, 보상, 완성 덱, 체력바에서는 작은 화면용 얼굴을 사용한다.

| 인물 | 캐릭터 선택 | 첫 관문 카드 배치 | 9연타 연습 영상 |
|---|---|---|---|
| 리브 | [갈고리와 긴 땋은 머리](liv-select.png) | [금사와 녹색 옷자락](liv-plan.png) | [리브](liv-nine.webm) |
| 카르나 | [사자 견갑과 붉은 머리](karna-select.png) | [도끼를 받치는 자세](karna-plan.png) | [카르나](karna-nine.webm) |
| 세라 | [은발과 남색 흉갑](sera-select.png) | [방패와 수평으로 든 검](sera-plan.png) | [세라](sera-nine.webm) |
| 이네스 | [금장 땋은 머리와 깃털](ines-select.png) | [높이가 다른 두 칼](ines-plan.png) | [이네스](ines-nine.webm) |

[리브 초상](face-desktop-liv.png) · [카르나 모바일 초상](face-phone-karna.png) · [이네스 세로 입력](trial-ines.png) · [세라 가로 입력](trial-sera.png)

## 동작과 판정

- 네 인물의 전투 대기 도트를 각각 160×160 칸에 배치했다. 같은 그림을 쓰는 착지와 회수에도 새 그림과 아홉 부위 좌표를 함께 사용한다. 검은 검사는 전투 원본을 유지했다.
- 기존 패링, 피격, 연계, 완성기 그림에는 인물별 팔레트를 적용했다. 이 동작들은 기존 장비를 착용한 모습이 남아 있어 새 대기 자세와 소매, 갑옷, 옷자락의 세부 모양이 다를 수 있다.
- 실제 게임에서 촬영한 첫 관문의 카드 배치와 별도의 완성 덱 연습 영상이다. 연습 영상은 권장 카드 세 장을 놓고 완성기를 예약한 뒤 결정을 누른 한 턴이다. 빌드는 `melee-CJTlr_K9.js`이다.
- [기존 방어 자료](../roster-responses)는 인물 원화 교체 전의 기록이다. [이번 원화](../../../assets/melee/portraits)와 [전투 색상표](../../../src/melee/stage/fighter-palette.js)를 기준으로 비교할 때는 [검수 절차](../../../scripts/melee-expedition/README-practice.md)를 사용한다.

# 고밀도 도트 다시 그리기 — 시안

작가 지적(2026-12-24): 「마지막 배」, 「화살촉의 각인」, 보상 카드 그림의 품질이 낮다. 3D 말고 고밀도 픽셀 아트로, 장면에 맞게 코드로 다시 그린다.

**상태: 배 장면만 게임에 들어갔다. 나머지는 연결하지 않은 시안이다.**

## 판정 (2026-12-24)

- `skiff.png`의 리브와 카드 3장은 **불합격**이다. 사람이 마네킹처럼 보이고, 카드 셋은 같은 낫을 되풀이한다. 게임에 쓰지 않는다.
- `arrow.png`는 고쳐야 쓸 수 있다. 불빛이 핏자국처럼 보이고 바닥 화살이 많다.
- `boat-under/boat.png`(320×404)는 **3D 밑그림 위에 도트를 정리한** 배와 바다다. 예전 배 장면보다 낫지만, `bg-gate-sunset.webp`보다는 구름과 먼 성의 묘사가 단순하다.

### 게임에 들어간 배 장면

작가가 2026-12-24에 승인했다. `assets/melee/prologue/last-boat.png`와 `last-boat.json`이고, 리브의 기억 「마지막 배」에서만 쓴다. `boat.png`와 `boat-liv.png`는 승인받은 세로 시안이다.

- 배경은 640×500 한 장이다. 화면 비율에 따라 보이는 창을 옮기고 리브는 따로 놓는다(`src/melee/art/last-boat.js`).
- 물결 8장, 등불 3장, 눈물 6장, 감은 눈 1장이 움직인다. 움직임 줄이기 설정에서는 뺨에 눈물이 맺힌 한 장으로 멈춘다.
- 리브의 머리·땋은 머리·어깨는 `portraits/liv-face.webp`, 표정은 `ego-refusal/liv-fear.webp`를 맞춰 붙이고 노을 역광으로 명암을 다시 잡았다. 감은 눈과 눈물은 이 장면에서 새로 찍었다.
- 다시 만들기: `pip install bpy numpy scipy pillow` 뒤 `boat-under`에서 `python boat.py . under.png`(빛과 부품 지도, 약 3분), `for k in 0 1 2 3 4 5 6 7; do python over.py under f$k.npz $k; done`, `python seat.py`, `python pack.py last-boat`. 3D에서는 빛의 세기와 부품 경계만 읽고, 색은 모두 정해 둔 팔레트에서 고른다.

### 처음 시안

| 파일 | 격자 | 대신할 그림 |
| --- | --- | --- |
| `skiff.png` | 320×404 | `listening-place.png`의 리브 장면(세로 화면) |
| `arrow.png` | 320×493 | `gate-traces.png`의 리브 화살 장면(세로 화면) |
| `card-hookReap.png` 외 2장 | 128×96 | 64×48 카드 그림 |

- `kit.py`가 붓이다. 모양·명암·팔레트 선택을 원화 격자 한 칸 단위로 정한다. 3D 렌더, 생성 이미지, 기존 그림을 쓰지 않는다.
- 다시 만들기: 이 폴더에서 `python skiff.py`, `python arrow.py`, `python cards.py`. numpy, scipy, Pillow가 필요하다.
- 각인 글자는 시스템의 IPA Gothic 글꼴 모양을 격자에 옮겨 새겼다. 정식 반입 전에 글꼴 사용 조건을 확인한다.

남은 일은 [그림 전수검사](../ART-AUDIT.ko.md)에 있다. 화살촉 장면과 카드의 두 번째 시안은 [`cards`](cards)에 있고, 위의 `arrow.png`와 카드 3장을 대신한다.

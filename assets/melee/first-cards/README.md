# 관문에서 갈리는 여덟 장

처음부터 가진 네 장과 첫 승리 뒤 고를 수 있는 네 장이다. 선택 화면, 덱 열람, 보상과 손패에서 같은 파일을 쓴다. 이름, 수치와 범위는 게임이 올린다.

| 인물 / 기술 / 용도 | 게임 ID | 초점 |
| --- | --- | --- |
| 검은 검사 / 사선 비켜받기 / CARD | redFlank | 칼 옆을 스치는 화살 |
| 검은 검사 / 핏길 추격 / CARD | redPursuit | 전진하는 손목과 교차하는 궤적 |
| 검은 검사 / 철침점 새기기 / CARD | ironMark | 한 지점을 짚는 날끝 |
| 검은 검사 / 같은 자리를 꿰다 / CARD | ironSting | 표식을 뚫고 나온 날 |
| 리브 / 뿌리 내린 자루 / CARD | rootCross | 낮게 고정한 자루 |
| 리브 / 뿌리째 쓸기 / CARD | lowReap | 땅에서 튀는 흙과 초승날 |
| 리브 / 축심 받기 / CARD | latchCenter | 손을 받침 삼은 축 |
| 리브 / 걸쇠 가로막기 / CARD | hingeRing | 걸쇠와 날의 맞물림 |

## 제작과 권리

게임의 기존 무기와 덱 설정에 맞춰 이 저장소에서 새로 그린 도트다. 외부 그림·영상·폰트의 픽셀을 넣지 않았다. 정수 좌표와 팔레트 원본은 `scripts/melee-first-cards.mjs`, 공용 그리기 함수는 `scripts/lib/melee-pixels.mjs`, 인코더는 기존 `scripts/lib/png.mjs`다. 별도로 반입한 저작물과 추가 표기 요건은 없다.

저장소 최상위에서 `node scripts/melee-first-cards.mjs`로 PNG와 manifest를 다시 만든다. 논리 크기는 64×48, 배경을 포함한 불투명 그림이다. manifest의 focus는 왼쪽 위를 (0,0)으로 하는 피격점이나 손의 강조점이다. 하단 12픽셀에는 조작 표시와 겹칠 핵심 동작을 두지 않는다. `tests/melee/first-cards.test.js`에서 실파일의 크기·색 수·불투명도·주요 명암 배치와 손패 연결을 검사한다.

# 기존 구현 확인 기록

2026-12-05, 연결된 GitHub에서 읽기 전용 확인. 고정 커밋: `eeb4db696eb6c98eeffc882548427ff7062c90d3` (이전 PR #162 계열). 이 커밋을 현재 폐허 관문 작업본으로 간주하지 않는다. 지정 `7d39c7e6`은 로컬 작업본이며, 이 환경에서는 확인하지 못했다.

기준 URL: https://github.com/jbseo-commits/9-baseball/tree/eeb4db696eb6c98eeffc882548427ff7062c90d3

| 확인한 경로 | 확인 내용 | 시안 적용의 한계 |
| --- | --- | --- |
| `src/duel/hitter-classes.js` | slugger-v1, 좁게·크게, 실제 starterKinds. 다른 세 직업 정의 | 새 손패는 시작 덱 복제가 아니다 |
| `src/duel/hitter-builds.js` | 준비 + 주카드 커버 1칸 + 주카드 적중 + 보조만의 적중 아님일 때 +6 | 시안은 정밀 패링 성공에 연결하는 판타지 해석 |
| `src/duel/cards.js` | setup/place/defend/slug의 ID, 이름, point/cross, 비용 0/1/2/2 | 판타지 명칭·패링 의미·기본 피해는 제안 |
| `src/duel/battle-vnext/view-model.js` | 공개 probabilities/readLevel/knownPitchZones 및 실제 커밋 계획의 role/order/aimZone/coverage/cost | 시안의 후보 가중치는 모두 공개된 가상의 패턴이다. 실제 숨은 확률을 노출한 자료가 아니다 |
| `src/duel/battle-vnext/BattleScene.jsx` | PersistentPublicIntent, pitch-personality, slugger-feedback 연결 | 실제 런타임 모듈을 통째로 이식하거나 호출한 것은 아니다 |
| `src/duel/battle-vnext/pitch-personality.js` | rush 시간 warp, q-depth, sweep/float-drop의 끝점 0 오프셋 | side-on 화면에 맞춰 sweep을 비행 방향의 수직 축으로 바꾸고 음수 진폭을 사용했다. 기존 식 그대로라는 주장은 하지 않는다 |
| `src/duel/battle-vnext/slugger-feedback.js` | 실제 주카드 적중/종류 조건의 별도 슬러거 피드백 | 시안의 place 패링 +6 표시는 새로운 어댑터 제안이며 원본 helper 호출 결과가 아니다 |
| `docs/qa/visible-intent-20261121/README.md` | 상대 HP 위 공개 9존 유지, 선택~결과의 공개 스냅샷, 다음 선택 시 갱신 | 해당 QA의 선택적 Slugger 아트에는 합성 로더 검증이 포함된다. 최신 원화·폐허 관문 증거가 아니다 |

예전 로컬 부분 사본의 course-public-snapshot/course-presentation도 참고했지만 현재 런타임에서 활성화된 구현이라고 주장하지 않는다. 실제 확인하지 못한 `pitch-trajectory.js` 경로를 출처로 삼지 않는다.

기존 야구 규칙을 모두 확정 폐기하거나 외형별로 직업을 새로 만드는 방향이 아니다. 승인된 외형과 기존 클래스·덱 성격을 분리해 연결하는 시안이다. 기존 작업본으로 옮길 때는 위 파일들의 현재 버전과 변경점을 다시 대조한다.

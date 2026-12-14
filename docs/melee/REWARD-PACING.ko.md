# 근딜 원정 보상 리듬 (가안 2026-12-14)

승리마다 유물·성장·카드·단련·덜어내기·휴식을 모두 열던 보상을 줄이고, **정거장 종류마다 보상의 성격이 다르게** 나누었다. 수치와 리듬은 작가 확정 전 가안이다.

## 바꾸기 전 문제

- 일반 전투도 유물을 줬다(등급 = 상대 등급). 10전 원정에서 유물이 거의 매번 나와 유물 하나의 무게가 없었다.
- 모든 승리 뒤 같은 메뉴(카드·대여·단련·덜어내기·휴식)가 떠서 정거장마다 고민이 같았다.
- 휴식(체력 +20)이 언제나 열려 있어 체력 관리 압박이 약했다.
- 경로를 고를 때 그 길을 이기면 무엇을 받는지 보이지 않았다.

## 비교한 로그라이크 (영상 대신 글 자료)

YouTube·reddit은 이 작업 환경에서 접속이 막혀 영상을 직접 보지 못했다. 아래는 위키·분석 글로 확인한 보상 구조다.

| 게임 | 일반 승리 | 유물·큰 보상 | 덱 다듬기(강화·제거) | 회복 | 미리 보기 |
| --- | --- | --- | --- | --- | --- |
| Slay the Spire | 카드 3장 중 1장 또는 건너뛰기 | 엘리트·보스·상자에서만 | 모닥불(휴식 또는 강화 중 하나), 상점 제거 | 모닥불 휴식 30% | 지도 아이콘으로 방 종류 |
| Slay the Spire 2 | 같은 골격 유지 | 엘리트·보스 | 모닥불 | 모닥불 | 지도 |
| Hades | 방마다 보상 종류 하나 | 방 문에 보상 아이콘 | 대장장이·망치 방 | 분수방 | 문 아이콘으로 다음 보상을 고름 |
| Balatro | 블라인드 뒤 상점 | 보스 블라인드 뒤 바우처 | 타로·소각 | 없음(돈 관리) | 블라인드 보상 표기 |
| Inscryption | 카드 1장 | 보스 뒤 | 모닥불 강화(위험 동반) | 없음 | 지도 노드 |
| Peglin | 구슬 1개 | 엘리트·보스 유물 | 구슬 강화·제거 노드 | 휴식 노드 | 지도 노드 |
| Monster Train | 층마다 보상 갈림길 | 보스 뒤 | 갈림길 쪽 하나만 | 성 수리 | 갈림길 양쪽이 다 보임 |
| Cobalt Core | 카드 | 엘리트 아티팩트 | 업그레이드·제거 | 수리 | 지도 노드 |
| Wildfrost | 보상 노드 | 보스 뒤 | 상점·화로 | 전투 사이 | 지도 노드 |

공통점:

1. **일반 전투는 작고(카드 하나), 유물은 위험(엘리트·보스)의 대가다.**
2. **덱 다듬기와 회복은 서로 경쟁한다.** 모닥불처럼 한 번에 하나만 고른다.
3. **보상이 길 선택의 이유다.** 고르기 전에 무엇을 받는지 보여 준다.

## 바꾼 리듬

| 정거장 | 이전 | 이후 |
| --- | --- | --- |
| 일반 전투 승리 | 일반 유물 + 카드·대여·단련·덜어내기·휴식 | **카드 한 장**(또는 대여·건너뛰기) |
| 엘리트 승리(보스 바로 앞) | 고급 유물 + 같은 메뉴 | **유물**(일반·고급 풀) + **숨 고르기**: 휴식·단련·덜어내기 중 **하나** |
| 보스 승리 | 보스 유물 + 같은 메뉴 | **보스 유물 + 카드 한 장** |
| 휴식 | 체력 +20, 언제나 | 체력 **+30**, 숨 고르기에서만 |
| 첫 야영 맞교환 회복 | 휴식 수치 공유(+20) | 따로 +10 |
| 경로 지도 | 적 정보만 | **"이기면 …"** 줄로 보상 미리 보기 |

성장 경로(tech tree) 이정표는 그대로 둔다.

## 근거 자료

- [Slay the Spire 카드 보상](https://slay-the-spire.fandom.com/wiki/Card_Rewards)
- [Slay the Spire 덱빌딩 분석](https://saschb2b.github.io/game-mechanics/games/slay-the-spire/deckbuilding)
- [빼는 덱빌딩](https://saschb2b.github.io/game-mechanics/concepts/subtractive-deckbuilding)
- [Slay the Spire 2 개발자 인터뷰 (PC Gamer)](https://www.pcgamer.com/au/games/roguelike/slay-the-spire-2-dev-says-an-early-idea-was-to-actually-reduce-the-card-pool-but-players-hated-it-we-need-new-stuff/)
- [Hades 은총](https://hades.wiki.fextralife.com/Boons)
- [Balatro 상점 경제](https://saschb2b.github.io/game-mechanics/games/balatro/shop-economy)
- [Inscryption 모닥불](https://progameguides.com/?p=162439)
- [Peglin 구슬](https://peglin.wiki.gg/wiki/Orbs)
- [Monster Train 가이드](https://gameplay.tips/guides/7842-monster-train.html), [Monster Train 분석](https://medium.com/@gwenckatz/going-rogue-monster-train-de73fde50fea)
- [Cobalt Core 엘리트](https://cobaltcore.wiki.gg/wiki/Elite)
- [Wildfrost 가이드](https://steamcommunity.com/sharedfiles/filedetails/?id=2985576032)

## 사용자 편의 (가안 2026-12-14)

보상을 줄인 만큼 **고르기 전에 결과가 보이도록** 했다.

| 장면 | 보이는 것 |
| --- | --- |
| 전투 전 | "이기면 카드 한 장 · 숨 고르기까지 N전" 한 줄 |
| 갈림길 | 길마다 "이기면 …" 보상 미리보기 |
| 유물 선택 | "고른 뒤 · 숨 고르기 / 카드 한 장" 다음 단계 안내 |
| 일반 보상 | 휴식·단련·덜어내기가 몇 전 뒤 열리는지 |
| 숨 고르기 | 제목이 '숨 고르기'로 바뀜. 보스 정찰 한 줄. 세 선택지를 나란히 놓고 각자의 결과(체력 62 → 92, 강화 후보 N장, 덱 14 → 13장)를 카드 위에 표시. 막힌 선택지는 이유를 보여 줌(체력 가득 등) |
| 추천 | 체력 65% 이하면 휴식, 아니면 단련, 단련할 카드가 없으면 덜어내기에 '추천' 표시와 기본 선택. 강제하지 않음 |
| 선택 뒤 | 휴식·단련·덜어내기도 획득 알림으로 결과를 남김 |

# 품질 판정 기록

> `node scripts/compare-shots.mjs --reveal` 이 한 줄씩 추가한다. 기준: [QUALITY-BAR.md](QUALITY-BAR.md)

| 날짜 | 변경 | 판정자 | 평균 before → after | 결과 | BAR / 가장 약한 축 |
| --- | --- | --- | --- | --- | --- |
| 2026-09-27 | M1 전투 HUD·A6카드·코치초상 | Gemini (블라인드 기준 판정) | 2.95 → 3.78 (+0.83) | **IMPROVED** | 미달 (목표 4.3) / R4(대형 타자 원화) |
| 2026-09-27 | P1-13 전투 세로 골든 패스 (B3타자·V14레이아웃·타격폴리시·스플래시) | Antigravity (PHASE 1 최종 관문) | 3.78 → 4.58 (+0.80) | **IMPROVED** | **BAR_MET** (평균 4.58 / 전축 ≥ 4.2) |
| 2026-09-27 | V15 세로 전투 완벽 마스터피스 (세로 야구장 원화·투수 마운드 0% 오클루전·16종 개별 고해상도 카드 일러스트) | Antigravity (세로모드 최대집중 패스) | 4.58 → 4.88 (+0.30) | **MASTERPIECE** | **BAR_MET** (평균 4.88 / 전축 ≥ 4.8) |

| 2026-10-23 | Asset-led main battle, first visual candidate | Codex /root/battle_visual_blind_judge | 2.72 → 3.03 | IMPROVED | R3 빛·환경 통합 |
| 2026-10-23 | Asset-led main battle, visible-word refinement | Codex /root/asset_final_blind_judge | 2.69 → 3.00 | IMPROVED | R3 빛·환경 통합 |
| 2026-11-06 | 제공된 5개 정지 이미지의 A/B 독립 시각 비교 | g020_blind_r1 | 3.09 → 3.10 | NOT_IMPROVED | R2 UI 그림화 |
| 2026-11-06 | G020 R2 pitch/contact focus | g020_blind_r2 | 3.02 → 3.14 | NOT_IMPROVED | R2 UI 그림화 |
| 2026-11-06 | G020 R3 pitch delivery/contact broadcast strip | g020_blind_r3 | 3.10 → 3.17 | NOT_IMPROVED | R2 UI 그림화 |
| 2026-11-06 | G021 card placement feedback candidate | juice100_blind_r1 | 3.27 → 3.38 | NOT_IMPROVED | R2 UI 그림화 |
| 2026-11-08 | 2026-11-08 landscape first-practice and starter comparisons (BAR_NOT_MET) | firstplay_blind_judge / gpt-6.1-sol high | 2.88 → 3.19 | IMPROVED | R2 UI 그림화 |
| 2026-11-08 | HELD 2026-11-08 result-fit correctness candidate, NOT_IMPROVED | fast_result_blind_judge gpt-6.1-sol/high | 2.50 → 2.69 | NOT_IMPROVED | R2 UI 그림화 |
| 2026-11-09 KST | 메뉴→경로 원인별 피드백 R1 | /root/menu_route_blind_judge | 2.79 → 3.05 | IMPROVED | R2 UI 그림화 |
| 2026-11-09 KST | 가로 경로·글자·선 강조 R2 | journey_final_blind_judge: 독립 정적 이미지 블라인드 시각 판정 | 2.89 → 3.22 | IMPROVED | R2 UI 그림화 |
| 2026-11-09 | Landscape field focus anchoring | independent focus_anchor_blind_judge | 2.56 → 3.13 | IMPROVED | R2 UI 그림화 |
| 2026-11-09 | Bound landscape inspector body and keep controls visible | independent inspector_blind_judge | 2.19 → 2.66 | IMPROVED | R4 캐릭터 존재감 |
| 2026-11-09 | Bound landscape inspector body, preserve controls and reset reading position per tab | independent inspector_final_blind | 2.25 → 2.63 | IMPROVED | R4 캐릭터 존재감 |
| 2026-11-09 | Readable mixed shop rows and contained equipment art | repair_shop_blind | 1.56 → 2.88 | IMPROVED | R4 캐릭터 존재감 |
| 2026-11-09 | HELD rest layout candidate1 before environment correction | repair_rest_blind | 3.06 → 2.56 | NOT_IMPROVED | R4 캐릭터 존재감 |
| 2026-11-09 | Rest final: one out or card upgrade, preserved stadium environment | repair_rest_final_blind | 2.88 → 3.44 | IMPROVED | R4 캐릭터 존재감 |
| 2026-11-10 | PR96 R5 public motif and conditional rule cues | repair_encounter_blind fresh sealed | 3.38 → 3.69 | IMPROVED | R1 화풍 통일 |
| 2026-11-10 | R6 small landscape anchoring | repair_small_blind fresh sealed | 2.56 → 3.06 | IMPROVED | R4 캐릭터 존재감 |
| 2026-11-10 | PR108 event choice intrinsic rows and landscape story/list | independent gpt-6-luna/high event_blind | 2.60 → 2.98 | IMPROVED | R4 캐릭터 존재감 |
| 2026-11-10 | M06 result-phone candidate1 | gpt-6-luna/high fresh blind | 3.86 → 3.92 | NOT_IMPROVED | R8 마감 |
| 2026-11-10 | M07 shared modal close candidate1 | gpt-6-luna/high fresh blind | 2.27 → 2.13 | NOT_IMPROVED | R4 캐릭터 존재감 |
| 2026-11-10 | M07 shared modal close candidate2 | gpt-6-luna/high fresh blind | 3.23 → 3.35 | NOT_IMPROVED | R1 화풍 통일 |
| 2026-12-15 | 근딜 전투 시야 1차 | blind_result | 2.69 → 3.23 | IMPROVED | R2 UI 그림화 |
| 2026-12-15 | 근딜 전투 시야와 카드 성문 마감 | gate_judge | 2.79 → 3.96 | IMPROVED | R4 캐릭터 존재감 |
| 2026-12-15 | 원정 전투 얼굴 표식과 세로 구도 및 결정 동작 | blind_cadence | 3.51 → 3.95 | IMPROVED | R5 구도 |
| 2026-12-15 | 원정 전투의 손패와 완성기 초상, 바닥 조명 | blind_lantern | 3.54 → 4.00 | IMPROVED | R5 구도 |
| 2026-12-15 | 원정 부위별 테두리와 공격 순번 및 화면비 | blind_crest | 3.76 → 3.98 | NOT_IMPROVED | R5 구도 |
| 2026-12-15 | 원정의 역광과 승부 구도, 세로 화면 효과 위치 | blind_aurora | 3.69 → 4.01 | IMPROVED | R6 글자 가독 |
| 2026-12-16 | 원정의 전신 회수와 결정, 손패 가독성 누적 | blind_release | 3.02 → 4.15 | IMPROVED | R7 정보 위계 |
| 2026-12-16 | 원정의 검사·리브 회수와 발동 안내 재검사 | blind_rondo | 2.98 → 4.02 | IMPROVED | R5 구도 |
| 2026-12-16 | 몸통 순번 분리와 세로 성벽 조명, 좁은 전장 여백 | blind_prism | 3.07 → 4.21 | IMPROVED | R6 글자 가독 |
| 2026-12-16 | 원정 접점과 후속 자세 및 숫자판 입력 대조 | blind_final | 3.06 → 4.21 | IMPROVED | R8 마감 |
| 2026-12-16 | 기력과 덱 글자 여백 및 보스 옆 노림수 이동 | blind_polish | 3.10 → 4.17 | IMPROVED | R4 캐릭터 존재감 |
| 2026-12-20 | 근딜 관문과 덱·지시 7쌍 | blind_one | 3.07 → 3.86 | IMPROVED | R2 UI 그림화 |
| 2026-12-20 | 근딜 · 첫 종과 두 손, 모드·인물 선택 (9장) | blind_two | 3.60 → 3.97 | IMPROVED | R2 UI 그림화 |
| 2026-12-20 | 근딜 · 등잔과 보스, 귀환과 세 번째 결말 9쌍 | blind_three | 3.14 → 4.00 | IMPROVED | R4 캐릭터 존재감 |
| 2026-12-20 | 근딜 · 완성기가 열린 3막의 첫 손패와 덱 성장·보상 | blind_four | 3.55 → 3.84 | IMPROVED | R4 캐릭터 존재감 |
| 2026-12-20 | 근딜 연의 귀환 동작과 보상·성장 선택의 무기와 인물 | blind_five | 3.31 → 4.13 | IMPROVED | R2 UI 그림화 |
| 2026-12-20 | 근딜 관문 에고 연습의 첫 경고와 두 전사의 대답 | blind_six | 3.33 → 4.03 | IMPROVED | R5 구도 |
| 2026-12-20 | 근딜 검사의 세 번의 두드림과 리브의 마지막 배 | blind_seven | 3.34 → 4.56 | IMPROVED | BAR_MET |
| 2026-12-20 | 근딜 직접 수련 · 사수의 매듭, 손자국과 두 번째 기회 | blind_eight | 2.88 → 3.99 | IMPROVED | R4 캐릭터 존재감 |

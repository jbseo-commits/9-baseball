# Fighting-Game Mannequin Motion Library 100 (v2.0-normalized)

전체 격투게임 핵심 동작 **100종 (총 400 키프레임)**을 10색 표준 마네킹(`160×160`, `PIVOT=[80, 144]`, 이진 알파)으로 구축한 리타게팅 마스터 라이브러리입니다.

## 구성
- `strips/`: 100종 가로 4×1 스트립 (`640×160` PNG)
- `sheets/`: 100종 2×2 시트 (`320×320` PNG — 나노바나나3 레퍼런스 바로 투입용)
- `catalog.json`: 100종 메타데이터 (카테고리, 한/영 동작명, 레퍼런스 격투게임)
- `mannequin_library_100_contact_sheet.png`: 10×10 전체 100종 카탈로그 보드
- `normalization-report.json`, `normalize_library.py`: 정규화 기록·스크립트 (아래 참고)

## 100종 전체 목록

| # | 카테고리 | 동작명 (KR) | Motion (EN) | 레퍼런스 |
|---:|---|---|---|---|
| 001 | 이동·회피·방어 | 고속 대시 & 백스텝 | Fast Dash & Backstep | Guilty Gear / KOF |
| 002 | 이동·회피·방어 | 패링 & 가드 반격 | Parry & Deflect Counter | SF3 / Sekiro |
| 003 | 검술·발도 | 고속 3연속 베기 | Fast 3-Hit Slash Combo | Guilty Gear / BlazBlue |
| 004 | 대검·창·특수무기 | 양손 대검 내려찍기 | Heavy Overhead Cleave | Soulcalibur / SamSho |
| 005 | 검술·발도 | 발도술 일섬 피니셔 | Iaijutsu Flash Finisher | SamSho / DMC |
| 006 | 대검·창·특수무기 | 공중 도약 내려찍기 | Aerial Dive Launcher | Guilty Gear / MvC |
| 007 | 장풍·원거리 | 점프 회피 사격 | Jump Evade Bow Shot | Action / Granblue |
| 008 | 피격·바운드·기상 | 피격 넉백 & 낙법 기상 | Hitstun Knockback & Ukemi | SF / KOF / GG |
| 009 | 이동·회피·방어 | 스웨이 & 위빙 회피 | Sway & Weaving Evade | Tekken / KOF |
| 010 | 이동·회피·방어 | 전방 구르기 긴급회피 | Emergency Forward Roll | KOF / Smash |
| 011 | 이동·회피·방어 | 백대시 캔슬 (KBD) | Korean Backdash Cancel | Tekken |
| 012 | 이동·회피·방어 | 하이 점프 & 에어 대시 | High Jump & Air Dash | Guilty Gear / BlazBlue |
| 013 | 이동·회피·방어 | 삼각 벽차기 점프 | Triangle Wall Jump | SF Chun-Li / GG |
| 014 | 이동·회피·방어 | 저스트 가드 충격 흡수 | Just Guard Absorb | SF3 / Garou |
| 015 | 이동·회피·방어 | 슈퍼아머 버티기 돌진 | Super Armor Charge | SF4 Focus / Zangief |
| 016 | 이동·회피·방어 | 순간이동 텔레포트 잔상 | Teleport Blink Afterimage | MK / UNI / BlazBlue |
| 017 | 펀치·타격 | 잽 & 원투 스트레이트 | Jab & One-Two Straight | SF / Boxing |
| 018 | 펀치·타격 | 크라우칭 로우 잽 연타 | Crouching Low Jab Rapid | SF / KOF |
| 019 | 펀치·타격 | 어퍼컷 대공 펀치 | Anti-Air Uppercut Punch | SF / Tekken |
| 020 | 펀치·타격 | 스텝 엘보 스트라이크 | Step-In Elbow Strike | Tekken / Virtua Fighter |
| 021 | 펀치·타격 | 숄더 태클 돌진 | Shoulder Tackle Ram | Tekken Paul / SF |
| 022 | 펀치·타격 | 백피스트 회전 타격 | Spinning Backfist | Virtua Fighter / Tekken |
| 023 | 펀치·타격 | 장저 쌍장 밀치기 | Double Palm Thrust | VF / KOF / SF |
| 024 | 펀치·타격 | 오버헤드 해머피스트 | Overhead Hammerfist Slam | SF / Guilty Gear |
| 025 | 펀치·타격 | 1인치 촌경 단타 충격 | One-Inch Punch | Virtua Fighter / Tekken |
| 026 | 펀치·타격 | 바디 블로우 리버 훅 | Body Blow Liver Hook | SF Dudley / Boxing |
| 027 | 킥·발차기 | 하이 킥 & 라운드하우스 | High Roundhouse Kick | SF / KOF |
| 028 | 킥·발차기 | 하단 후리기 스윕 킥 | Crouching Low Sweep Kick | SF / KOF |
| 029 | 킥·발차기 | 도끼찍기 액스 킥 | Overhead Axe Kick | KOF Kim / Tekken |
| 030 | 킥·발차기 | 드롭 킥 양발 날라차기 | Flying Drop Kick | Tekken / KOF |
| 031 | 킥·발차기 | 회전 뒤돌려차기 | Spinning Back Kick | Tekken / TKD |
| 032 | 킥·발차기 | 점프 다이브 킥 급강하 | Airborne Dive Kick | SF Yun / Cammy |
| 033 | 킥·발차기 | 공중 점프 강킥 | Jumping Heavy Kick | SF / KOF |
| 034 | 킥·발차기 | 플라잉 니 킥 무릎치기 | Flying Muay Thai Knee | SF Sagat / Tekken |
| 035 | 킥·발차기 | 슬라이딩 저공 태클 킥 | Low Sliding Tackle Kick | SF / KOF |
| 036 | 킥·발차기 | 이단 앞차기 더블 킥 | Double Front Snap Kick | KOF / Tekken |
| 037 | 대공·승룡 | 상승 회전 어퍼컷 ※ | Rising Spiral Uppercut ※ | Street Fighter |
| 038 | 대공·승룡 | 공중제비 서머솔트 킥 ※ | Somersault Arc Kick ※ | SF Guile |
| 039 | 대공·승룡 | 도약 주먹 어퍼컷 ※ | Leaping Fist Uppercut ※ | SF Sagat |
| 040 | 대공·승룡 | 라이징 태클 회전 대공 | Rising Tackle Spin | Fatal Fury Terry |
| 041 | 대공·승룡 | 화염 상승 베기 ※ | Flame Rising Slash ※ | Guilty Gear Sol |
| 042 | 대공·승룡 | 전광 스텝 어퍼 ※ | Lightning Step Uppercut ※ | Tekken Mishima |
| 043 | 대공·승룡 | 검 상승 찌르기 대공 ※ | Rising Blade Thrust ※ | Guilty Gear Ky |
| 044 | 대공·승룡 | 크레센트 문 초승달 베기 | Crescent Moon Rising Slash | SamSho / BlazBlue |
| 045 | 대공·승룡 | 공중 상승 드릴 킥 | Rising Drill Kick | SF / Guilty Gear |
| 046 | 대공·승룡 | 대공 사슬 갈고리 | Anti-Air Chain Hook | GG Axl / MK Scorpion |
| 047 | 장풍·원거리 | 양손 기공탄 ※ | Twin-Palm Energy Blast ※ | Street Fighter |
| 048 | 장풍·원거리 | 회전 참격파 ※ | Spinning Slash Wave ※ | SF Guile |
| 049 | 장풍·원거리 | 지면 충격파 타격 ※ | Ground Wave Strike ※ | Fatal Fury Terry |
| 050 | 장풍·원거리 | 공중 사선 기공탄 ※ | Diagonal Air Blast ※ | SF Akuma |
| 051 | 장풍·원거리 | 차지 빔 레이저 발사 | Charged Beam Cannon | MvC / DBFZ |
| 052 | 장풍·원거리 | 단검 3연속 부채꼴 투척 | Triple Kunai Fan Throw | GG Chipp / SamSho |
| 053 | 장풍·원거리 | 거대 에너지 구체 투척 | Giant Energy Sphere Toss | DBFZ / SF |
| 054 | 장풍·원거리 | 지면 가시 소환 스파이크 | Ground Spike Summon | BlazBlue / UNI |
| 055 | 장풍·원거리 | 쌍권총 고속 난사 | Dual Pistol Rapid Barrage | GG Happy Chaos / BB Noel |
| 056 | 잡기·반격기 | 업어치기 기본 잡기 | Judo Shoulder Throw | SF / KOF |
| 057 | 잡기·반격기 | 스크류 파일드라이버 | Spinning Piledriver | SF Zangief |
| 058 | 잡기·반격기 | 저먼 수플렉스 | German Suplex Arch | Tekken King / KOF |
| 059 | 잡기·반격기 | 공중 잡기 에어 스로우 | Air Throw Mid-Air Slam | SF / Guilty Gear |
| 060 | 잡기·반격기 | 초크슬램 내려꽂기 | Chokeslam Spike | Tekken / KOF |
| 061 | 잡기·반격기 | 파워 밤 커맨드 잡기 | Power Bomb Command Grab | GG Potemkin / Tekken |
| 062 | 잡기·반격기 | 합기도 당수 반격기 | Aikido Parry Counter | Tekken Asuka / VF |
| 063 | 잡기·반격기 | 멱살 연속 무릎찍기 | Collar Grab Knee Barrage | SF / KOF |
| 064 | 잡기·반격기 | 다리 걸어 꺾기 로우 반격 | Low Leg-Trip Counter | Tekken / DOA |
| 065 | 잡기·반격기 | 공중 요격 대공 잡기 | Heavenly Air Buster Grab | Guilty Gear Potemkin |
| 066 | 검술·발도 | 단발 강베기 대참 | Heavy Single Katana Cleave | Samurai Shodown |
| 067 | 검술·발도 | 고속 전방 찌르기 론지 | High-Speed Sword Lunge | SamSho / Soulcalibur |
| 068 | 검술·발도 | 쌍검 X자 교차 베기 | Dual-Blade X-Cross Slash | GG / BlazBlue / SC |
| 069 | 검술·발도 | 회전 회오리 원형 베기 | Whirlwind 360 Spinning Slash | Guilty Gear / SC |
| 070 | 검술·발도 | 발도 납도 다단 참격 | Iai Multi-Slash Sheathe | SamSho / DMC Vergil |
| 071 | 검술·발도 | 검기 파동 날리기 ※ | Sword Energy Wave ※ | Guilty Gear Ky |
| 072 | 검술·발도 | 공중 횡베기 점프 슬래시 | Jumping Horizontal Air Slash | Guilty Gear / BlazBlue |
| 073 | 검술·발도 | 역수 단검 암살 백스탭 | Reverse-Grip Dagger Backstab | Soulcalibur Taki / SamSho |
| 074 | 대검·창·특수무기 | 장창 3연속 고속 찌르기 | Long Spear Triple Thrust | Soulcalibur / GBVS |
| 075 | 대검·창·특수무기 | 장창 회전 광역 휩쓸기 | Polearm Wide Spinning Sweep | Soulcalibur Seong Mi-na |
| 076 | 대검·창·특수무기 | 대검 수평 풀스윙 날리기 | Greatsword Full Horizontal Swing | Soulcalibur Nightmare / GG |
| 077 | 대검·창·특수무기 | 워해머 지면 강타 | Warhammer Ground Shockwave | Soulcalibur Astaroth |
| 078 | 대검·창·특수무기 | 대형 낫 끌어당기기 후킹 | Giant Scythe Hook Pull | GG Testament / BlazBlue |
| 079 | 대검·창·특수무기 | 사슬 낫 원거리 휘두르기 | Kusarigama Long Chain Whip | GG Axl / MK |
| 080 | 대검·창·특수무기 | 거대 방패 돌진 배시 | Greatshield Rush Bash | Soulcalibur / GBVS |
| 081 | 대검·창·특수무기 | 채찍 다단 중거리 타격 | Multi-Hit Whip Crack | KOF Whip / BlazBlue |
| 082 | 난격·초필살기 | 초고속 연타 킥 ※ | Rapid Flurry Kicks ※ | SF Chun-Li |
| 083 | 난격·초필살기 | 초고속 연속 장타 ※ | Rapid Palm Barrage ※ | SF Honda / KOF |
| 084 | 난격·초필살기 | 광폭 난무 피니시 ※ | Wild Rush Finisher ※ | KOF Iori |
| 085 | 난격·초필살기 | 돌진 폭발 주먹 ※ | Dash Burst Punch ※ | Fatal Fury Terry |
| 086 | 난격·초필살기 | 암전 다단 난격 ※ | Blackout Multi-Hit Rush ※ | SF Akuma |
| 087 | 난격·초필살기 | 회전 돌진 킥 ※ | Spinning Advance Kick ※ | SF Ryu / Ken |
| 088 | 난격·초필살기 | 3단 연속 공중 레이브 | 3-Hit Air Rave Combo | MvC / DBFZ |
| 089 | 난격·초필살기 | 공중 연환 킥 ※ | Aerial Flurry Kick Combo ※ | KOF Kim |
| 090 | 난격·초필살기 | 초고속 잔상 6연참 난무 | 6-Slash Afterimage Barrage | GG / BlazBlue / SamSho |
| 091 | 난격·초필살기 | 지면 붕괴 메테오 스매시 | Meteor Smash Ground Crater | DBFZ / Guilty Gear |
| 092 | 피격·바운드·기상 | 상단 경직 피격 리액션 | High Hitstun Head Snap | SF / KOF / Tekken |
| 093 | 피격·바운드·기상 | 하단 피격 무릎 꿇기 | Low/Gut Hitstun Crumple | SF / Tekken |
| 094 | 피격·바운드·기상 | 공중 띄워짐 런치 피격 | Launched Juggle Spin | Tekken / MvC / GG |
| 095 | 피격·바운드·기상 | 벽 바운드 월스플랫 충격 | Wall Bounce Splat | Guilty Gear / Tekken |
| 096 | 피격·바운드·기상 | 바닥 바운드 리바운드 | Ground Bounce Rebound | MvC / Tekken / DBFZ |
| 097 | 피격·바운드·기상 | 가드 크러시 방어 붕괴 | Guard Crush Shatter | KOF / SF / GG |
| 098 | 피격·바운드·기상 | 스턴 기절 비틀거림 | Dizzy Stun Wobble | SF / KOF |
| 099 | 피격·바운드·기상 | 퀵 스탠드 구르기 기상 | Quick Stand Tech Roll | KOF / GG / SF |
| 100 | 피격·바운드·기상 | 전투 대기 & 도발·승리 | Combat Idle & Victory Taunt | SF / KOF / GG |

※ 실제 게임 고유 기술명이던 18종(037·038·039·041·042·043·047·048·049·050·071·082~087·089)은 일반 동작명으로 바꿨다. 파일명(`code`)도 새 이름을 따른다. `catalog.json`에 `renamed_from_signature_move: true`로 표시. 레퍼런스 열은 장르 참고용으로만 남긴다.

## 정규화 (v2.0-normalized)

원본은 같은 동작 안에서도 프레임마다 인물 크기가 최대 1.3~1.5배 달라 리타게팅하면 몸이 커졌다 작아졌다 한다. `normalize_library.py`로 맞췄다.

- 기준: 머리(#FFD84D) 크기. 전체 프레임 중앙값 16.79px(면적 제곱근)에 각 프레임을 맞춘다.
- 방법: 피벗 `[80,144]`(발밑) 기준 확대·축소, 최근접 보간 → 이진 알파·팔레트 유지. 배율은 0.6~1.6으로 제한.
- 머리가 가려지거나 돌아간 프레임(016 f2, 043 f2)은 그 동작의 중앙값을 쓴다.
- 몸이 셀(160px) 밖으로 나가지 않게 확대를 제한한다. 이 때문에 원래 작은 프레임 86장은 목표까지 다 키우지 못했다(검기·잔상은 가장자리에서 잘릴 수 있음).
- 001~008은 이전 배치라 머리색이 주황(뒷다리와 같은 색상)이라 측정이 불가 → 원본 그대로 둔다. 이미 크기가 고르다.
- 결과: 동작 안 프레임 간 머리 크기 비(최대/최소) 중앙값 1.31 → 1.04, 1.3배 넘는 동작 51 → 5개.
- 프레임별 측정값·배율·제한 여부: `normalization-report.json`.

재실행: `python3 -I normalize_library.py <원본 폴더> <출력 폴더>` (Pillow 필요).

## 검수 표시

- 086 f4: 뒷모습. 앞/뒤 팔다리 색이 더 이상 가까운 쪽/먼 쪽을 뜻하지 않는다. `review_flags`로 표시, 픽셀은 그대로.

# 에셋 조사와 출처

새로 반입한 외부 그래픽 파일은 0개다. 기존 배우 PNG의 판형, 픽셀 격자, 발 위치와 광원 방향을 화풍 기준으로 사용했다.

## 재작화 80종의 원화와 산출물

개별 포즈를 그린 ImageGen 원화 시트에서 `sprite-gen`으로 포즈를 추출하고, [패커](production/pack.py)로 160×160 픽셀 격자에 배치했다. [재작화 목록](production/README.ko.md)의 각 적 폴더에 원화 파일명, SHA-256, 격자 간격과 등록 좌표를 담은 `art.json`이 있다. 아틀라스, GIF, 프레임 명세와 검수 기록은 브랜치에 포함했다.

확인한 원화 시트 115장 중 밀랍 봉인병 `SCRIPT-N02`의 두 장은 [화풍 비교 자료](style-study/README.ko.md)에 포함했다. 나머지 113장은 작업 공간의 `/workspace/generated_images`에 보관했다. 새로 체크아웃한 브랜치에서 아틀라스와 GIF를 검수할 수 있으며, 113장의 아틀라스를 원화부터 다시 패킹하려면 해당 원화 시트가 필요하다.

## 배우·배경·소품

- **네 외형 기준.** [검토 브랜치의 원본 ZIP](https://github.com/jbseo-commits/9-baseball/blob/7ff5869f09af992716cf637c1ad4592a9fd3277b/docs/previews/melee-tactical-body-v2/art/melee-pixel-v1/melee-pixel-runtime-assets.zip) SHA-256 `726d92c24dcdcef0a87fcbd68296a9f4215be5751e388f0fb52bdf45c588b394`. 이번 요청의 승인 범위는 네 외형을 화풍 기준으로 쓰는 데 적용했다. ZIP의 기존 기록에서 검사 17개 동작과 나머지 각 8개 동작은 검토 후보로 명시된다. 아틀라스 내부 각 프레임과 GIF를 비교용으로 다뤘고 4종 중 기존 적용 파일은 검사와 궁수다. ZIP 그림에 관한 외부 상업 이용·수정·별도 재배포 조건은 원본 도구의 Apache 2.0과 별개이며 저장된 문서에 명시돼 있지 않다.
- **검사·궁수 런타임.** [배우 계약](../ASSET-CONTRACT.md), [현행 아트 출처](../../../assets/melee/v1/SOURCE-README.md), [포즈별 SHA·생성 기록](../../../assets/melee/v1/SOURCE-provenance.json). `e966f858b64305818dab38f4aa7192bf2b233fb0`의 `assets/melee/v1/{hero,archer}.{png,json}`. 기존 반입에서 정확히 2×였던 격자를 1×로 줄이고 픽셀은 재작화 없이 사용했다. 새 검수 화면은 이 파일을 읽는 기존 무대를 호출한다. 신규 적 아틀라스 내에 기존 PNG 픽셀을 재사용한 곳은 없다.
- **배경과 분리 소품.** 현행 `assets/melee/bg-gate.png`는 최초 반입 `b535e24`, Git blob `671df0b6daa931a9d1d901742fd6ef6862d055cdd`, SHA-256 `0a3e22ea0eea8f9b05ca2506b923d978eb1cdefd31458eb45e2c6942d5190628`. 원래 전투 무대가 렌더링하는 단일 이미지로 재사용했다. 인수인계에는 별도로 `source/assets/ruined-gate.png`(아래 고정 리비전, blob `5519cdd7c4a14c16c68bdd353e88e0e40b73a40c`)가 들어 있다. 두 파일의 해시가 다르고 동일 그림에서 파생됐는지와 현행 배경의 개별 권리·표기 요건은 확인되지 않았다. 선언된 `bg-sky/far/mid/ground/front`와 분리 가능한 폐허 소품은 현행 근딜 트리에 없다. 외부 후보는 소품 범주만 조사했다.
- **과거 전투 목업.** [인수인계](https://github.com/jbseo-commits/9-baseball/blob/7ff5869f09af992716cf637c1ad4592a9fd3277b/docs/previews/melee-tactical-body-v2/HANDOFF.ko.md)와 [v0.1 전투 기획](https://github.com/jbseo-commits/9-baseball/blob/7ff5869f09af992716cf637c1ad4592a9fd3277b/docs/previews/melee-tactical-body-v2/MELEE_REBIRTH_COMBAT_PLAN_v0.1.md). 당시의 검사·궁수 포즈 PNG 2개, 폐허 이미지, Noto OFL이 동봉된 글꼴 2개는 코드 렌더 목업의 재현 자료다. 벽면·지면·횃불은 한 장에 합성돼 있다.

| ZIP 안의 원본 경로 | SHA-256 | 이번 사용 |
| --- | --- | --- |
| `heroine/atlas.png` | `4a0848c84ee2ebd5b820f7356094ca3ab47fda04302a94ba9af9ec212774a927` | 화풍과 검사 런타임 대조 |
| `archer/atlas.png` | `c24295452544bf64d570573b30f85610208d0912c22551aae2adca9cabd6c92f` | 장궁 조준 실루엣 대조 |
| `crossbow/atlas.png` | `86cddd417e88d3f59e7e8a7fbf2febc00244bfc982c78fa1ce929031120381b9` | 석궁 조준·장비 실루엣 대조 |
| `mage/atlas.png` | `dd2c81f0c9e53c19af51205bf463f56a71f26429014543f7a141d053c16bc1ea` | 주문 예고·복식 대조 |

## 효과와 제작 구조

| 분류 | 원본과 수정·권리 | 이번 사용 |
| --- | --- | --- |
| 패링·가드·피격·도탄 | `patch-gg/pixelfx`의 `src/fx/impacts/{parry,hit-spark,ricochet,blunt-hit}.js`와 의존 코어. 기존 vendoring 리비전 `a84159688af3ca37a4be05a0d422b94451b2e24e` 및 추가 `5294518ce7c72e48b6100a744596e0acf57f2826`. MIT는 상업 이용·수정·재배포 시 저작권과 허가문 유지. 소스 수정 없이 호출 옵션 사용. | 기존 `spawnRecipe` 호출. [LICENSE](../../../src/vendor/pixelfx/LICENSE)와 [NOTICE](../../../src/vendor/pixelfx/NOTICE.md)의 원 저자·Sprite Fusion·Hollow Crown 출처 유지. |
| 나머지 공용 효과 | 위 pixelfx의 impacts·melee·lightning·arcane·projectiles·weather·ui 모듈. 핀과 개별 파일은 기존 NOTICE 표에 있다. | 기존 무대의 비·불씨·안개·그림자 재사용. 특수 궤적·지면 예고 모양은 검수 코드에서 작성했다. 카드 미반입. |
| 발 기준점과 클립 | `docs/melee/ASSET-CONTRACT.md`, `src/melee/art/assets.js`, `src/melee/stage/`의 160×160, (80,144), 스케일 1.25, 9부위 접촉 프레임 관례를 따라감. | 신규 명세에도 프레임 사각형, 시간, 반복 여부, 발 기준점, 방출·피격 좌표 저장. 검수에서 기존 검사와 공격 접촉 포즈를 재사용. |
| 도트 제작 스킬 | [sprite-gen 4.4.0 SKILL.md](https://github.com/aldegad/sprite-gen/blob/42a5a497358b1647b2ac6d5b1a80d3dffdcaacf4/SKILL.md), 공식 [Apache 2.0](https://github.com/aldegad/sprite-gen/blob/42a5a497358b1647b2ac6d5b1a80d3dffdcaacf4/LICENSE). 상업 이용·수정·재배포에 LICENSE·필요 NOTICE 유지 조건. 기존 수입·패킹의 upstream, 스킬의 장면 합성은 기존 그림의 레이어 구성에 해당. | ZIP 계약과 패킹 형식을 참조했다. 새 프레임은 각 적의 관절, 장비 키, 재질에 맞춰 만든 래스터 원본이다. 새 upstream 파일 없음. |
| 도트 스태킹 참고 | GitHub의 `jjsjb88-alt/sprite-stacking`은 별도 프로젝트다. 근딜에서 사용한다는 근거가 없고 현재 손그림 2D 격자와 방식이 다르다. | 채택 없음. |
| 독립 환경 소품 후보 | 공식 후보 [Kenney Pixel Platformer Blocks](https://kenney.nl/assets/pixel-platformer-blocks)와 [0x72 DungeonTileset II v1.7](https://0x72.itch.io/dungeontileset-ii)는 제공처에서 CC0로 표시한다. | 18×18 블록과 16×16 탑다운 타일의 격자·투영·명암이 측면 폐허 무대와 맞지 않아 채택하지 않았다. ZIP 내부 개별 파일 경로와 조건 확인은 직접 반입 후보가 생길 때 필요하다. |

Python과 Pillow를 출력 도구로 사용했다. 생성된 각 명세에서 해당 아틀라스 원본 파일과 상태를 추적할 수 있다.

## 초기 후보 제작 기록

초기 대표 배치의 배우와 장비는 [픽셀 원본](source/actors.py)에서 160×160 격자에 직접 그렸다. 초기 후속 후보 74종은 [프로필](source/profiles.json), [몸과 장비 연결부](source/rigs.py), [장비 형상](source/devices.py), [공격 박자와 패킹](source/series.py)을 사용했다. 초기 명세에는 프로필과 제작 파일의 SHA-256이 있고, 브라우저 검수 기록에는 아틀라스가 연결된 명세의 SHA-256이 있다. [검수 화면 궤적](review.js)은 초기 후보와 재작화를 모두 지원한다.

## 화풍 비교 샘플

밀랍 봉인병의 원화 두 장과 격자 변환에 실제 사용한 GitHub `sprite-gen` 리비전·파일 경로는 [비교 샘플](style-study/README.ko.md)에 기록했다. 장면의 공용 패링·가드·피격 효과는 기존 MIT vendoring을 사용했다.

캐릭터 재사용 후보로 LuizMelo의 `Monsters Creatures Fantasy`와 Ansimuz의 `GothicVania Swamp`를 검토 목록에 추가했다. LuizMelo는 배포 페이지에서 상업 사용 가능한 CC0 애니메이션을 명시한다. Ansimuz는 CC0로 측면 사격·부상 동작을 제공하며 압축 파일 다운로드는 이번 환경에서 HTTP 403을 반환했다. 두 후보는 공식 배포 페이지에 근거한 조사 단계로, 비교 샘플에 반입된 파일은 0개다. [LuizMelo 원본](https://luizmelo.itch.io/monsters-creatures-fantasy) · [Ansimuz 원본](https://opengameart.org/content/gotthicvania-swamp)

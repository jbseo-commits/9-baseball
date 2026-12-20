# 원정 플레이 방식

[덱빌딩 모드로 열기](https://jbseo-commits.github.io/9-baseball/previews/codex-melee-gate-dialogue/melee.html?ego=0) · [에고 모드로 열기](https://jbseo-commits.github.io/9-baseball/previews/codex-melee-gate-dialogue/melee.html?ego=1)

타이틀에서 금색 **덱빌딩 모드** 또는 청록색 **에고 모드**를 고른 뒤 게임을 시작한다. 모드를 바꾸면 그 방식으로 진행 중인 원정만 표시된다. 모드 선택만으로 저장을 시작하거나 기존 원정을 종료하지 않는다.

| 구분 | 덱빌딩 모드 | 에고 모드 |
| --- | --- | --- |
| 전투 | 손패에서 카드를 고르고 부위를 지정한 뒤 결정한다. | 인물이 카드를 놓는다. 버릇과 말풍선을 보고 전투 지시를 바꾼다. |
| 원정과 콤보 | 기존 인물별 저장을 그대로 읽는다. | 같은 인물이라도 별도 저장한다. |
| 공통 진행 | 두 모드 모두 직접 덱과 보상을 선택한다. | 인물별 이야기, 귀환록과 성장 해금을 공유한다. |

브랜치 프리뷰와 메인은 원정과 설정을 따로 저장한다. 예전 프리뷰에서 메인과 함께 쓰던 기록은 메인에서 이어 갈 수 있다. 프리뷰별 저장과 [검수 범위](alpha-integration.ko.md)를 확인할 수 있다.

전사마다 에고 원정에 처음 나서면 관문에서 잠깐 기다린다. 금빛으로 표시한 지시는 지금 드러난 버릇에 대응한다. 셋 중 하나를 고르면 전사가 카드를 고른다. 고르지 않아도 ‘맡긴다’로 싸운다. 지시는 전투 안에서 유지되고 다음 전투는 다시 ‘맡긴다’로 시작한다.

## 튜토리얼부터 시작하기

[쪽문에서 첫 원정까지 조작 안내](../FIRST-PLAY.ko.md)를 보며 진행할 수 있다. 덱빌딩은 **프롤로그 시작**에서 네 합을 직접 싸운다. 에고는 **에고 지시 연습**에서 세 가지 중 하나를 고른 뒤 두 합 동안 전사의 반응을 본다. 지시는 바꿀 때까지 유지된다. ‘맡긴다’는 전사의 버릇까지 그대로 두므로 일치율이 오르지 않는다. 이후 **관문 이야기**에서 직접 배치를 익히거나 선택한 모드의 원정으로 간다. 진행 중인 원정이 있으면 그 원정으로 돌아간다.

| 인물 | 덱빌딩 · 프롤로그 | 에고 · 지시 연습 |
| --- | --- | --- |
| 검은 검사 | [넓은 가드](https://jbseo-commits.github.io/9-baseball/previews/codex-melee-gate-dialogue/melee.html?learn=1&ego=0&fighter=hero) | [자만과 굳혀](https://jbseo-commits.github.io/9-baseball/previews/codex-melee-gate-dialogue/melee.html?learn=1&ego=1&fighter=hero) |
| 리브 | [자루 가로막기](https://jbseo-commits.github.io/9-baseball/previews/codex-melee-gate-dialogue/melee.html?learn=1&ego=0&fighter=liv) | [머뭇거림과 몰아쳐](https://jbseo-commits.github.io/9-baseball/previews/codex-melee-gate-dialogue/melee.html?learn=1&ego=1&fighter=liv) |

## 원정 덱을 바로 선택하기

| 인물 | 직접 배치 | 전투 지시 |
| --- | --- | --- |
| 검은 검사 | [덱빌딩](https://jbseo-commits.github.io/9-baseball/previews/codex-melee-gate-dialogue/melee.html?ego=0&run=new&fighter=hero) | [에고](https://jbseo-commits.github.io/9-baseball/previews/codex-melee-gate-dialogue/melee.html?ego=1&run=new&fighter=hero) |
| 리브 | [덱빌딩](https://jbseo-commits.github.io/9-baseball/previews/codex-melee-gate-dialogue/melee.html?ego=0&run=new&fighter=liv) | [에고](https://jbseo-commits.github.io/9-baseball/previews/codex-melee-gate-dialogue/melee.html?ego=1&run=new&fighter=liv) |

저장 위치는 현재 브라우저의 사이트 저장소다. 이전에 모드 표시가 없었던 원정은 덱빌딩에서 이어진다. 다른 도메인에 있는 개인용 플레이판의 저장 기록은 옮겨지지 않는다.

## 검수

`VITE_BASE=/9-baseball/previews/codex-melee-gate-dialogue/ pnpm run build:review` 후 같은 하위 경로에서 빌드를 서비스한다. `BASE_URL`에 그 디렉터리의 전체 주소를 지정해 `node scripts/qa-melee-modes.mjs`를 실행한다. 임시 프로필에서 검사의 두 원정을 각각 체력 57과 100으로 둔 뒤 타이틀을 오가며 모드 전환, 새로고침, 수동 전투와 지시 화면을 확인한다. 리브를 추가해 두 저장이 나란히 보이는 상태에서 다섯 뷰포트의 버튼 영역을 검사한다.

같은 환경에서 `node scripts/qa-melee-lessons.mjs`를 실행하면 검사와 리브의 한 번 선택 후 두 합 자동 진행, 두 번째 합에서 지시 변경, 맡긴다 유지, 거부와 따름, 다시 연습, 덱 선택, 원정 보존을 확인한다.

### 컷신과 전투의 연결

- `node scripts/qa-melee-scenes.mjs`로 세계 이야기의 장터와 묶인 사수, 두 전사의 직접 배치 네 합과 덱 선택을 재생한다. `QA_ONLY=intro`, `QA_ONLY=hero`, `QA_ONLY=liv`로 나눠 볼 수 있다. 복습할 때 2·3·4합의 목표가 검사는 가슴 → 오른 어깨 → 복부, 리브는 복부 → 복부 → 가슴이어야 한다. 3합의 붉은 촉을 확인한다.
- `node scripts/qa-melee-returns.mjs`는 체력을 낮춘 검수용 저장에서 실제 패배를 일으킨다. 쓰러진 상대와 전장 → 관문에서 일어남 → 모닥불로 이동하는 동안 귀환 기록이 변하지 않는지 확인한다. 이후 연과 대화하고 새 원정에서 첫 손패와 재대결 기록을 확인한다.
- `tests/melee/story-cuts.test.jsx`는 원정 완주 횟수와 약속에 따른 결말 순서, 무기 접촉과 반사, 명령에 대한 반응을 확인한다. 2회에는 주인공이 박자를 듣고, 3회에는 직접 답한다. 결말을 복습해도 보상과 완주 횟수는 변하지 않는다.
- 기존 전투, 이동, 초상, 적 도감, 관문과 전장 리소스를 재사용한다. 종과 무기를 쥔 손은 `FirstBell.jsx`, 장터의 줄과 주머니, 사수의 발목에 묶인 줄은 `IntroStage.jsx`, 관문의 비는 `GateRain.jsx`에서 논리 픽셀 단위로 그린다. 외부 이미지와 음원을 추가하지 않았다.

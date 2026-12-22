# Privacy notice

_Last updated 2026-12-22_

9ZONE HOMEBOUND ("the game") runs entirely in your browser. This notice describes
what the game stores and what it sends.

## What the game stores

The game keeps your progress in your browser's **local storage only**, on your
own device. Nothing is uploaded.

| Key | Contents |
| --- | --- |
| `9zone-v10-run` | the current run: deck, map progress, pitcher HP, statistics |
| `9zone-deckbuilder-v9` | tutorial deck progress |
| `9zone-zones-tour-v5` | onboarding tour state |

Clearing your browser storage, or using the in-game "start over" action, deletes
these. Because progress is local and not synced, clearing storage loses the run
permanently — there is no server copy to restore from.

### Melee expedition preview

The melee preview stores deck expeditions under `melee:deck-run:v1:<fighter>` in
local storage. If a checkpoint cannot be saved there, the current tab tries to
keep the run and the previous checkpoint in session storage under
`melee:deck-recovery:v1:<fighter>`. This can recover progress after a reload
in the same tab. A successful permanent save clears the temporary copy.
Closing the tab can discard that copy. If both stores are blocked, progress
lasts only during the current page visit. These records stay on your device.

### 근딜 모바일 알파의 기기 저장

검은 검사와 리브의 원정, 귀환록, 행동 설정은 브라우저에 남습니다.
덱빌딩과 에고의 원정은 따로 저장하며 같은 인물의 귀환록은 함께 씁니다.
동일한 기기의 같은 탭에서는 가장 크게 다친 턴을 복원하기 위해
인물과 모드별로 최근 연습 한 건의 시작 조건, 진행한 수, 손패 확인값을
세션 저장소에 보관합니다. 탭을 닫으면 연습 기록이 사라질 수 있습니다.

명장면은 게임 화면에서 직접 만들며 카메라나 마이크를 사용하지 않습니다.
브라우저가 지원하면 사진과 무음 영상을 인물별로 한 편씩 IndexedDB에
보관합니다. 공유와 내보내기는 사용자가 직접 실행합니다. 기기 밖으로
보낸 파일과 다운로드한 파일은 브라우저의 사이트 데이터 삭제와 별개입니다.

타이틀의 **제작 출처 → 모바일 알파 검수**에서 동의한 경우에만
모드별 조작 횟수, 첫 두 선택까지의 시간, 플레이한 첫날과 복귀 여부,
시작 경로, 덱빌딩 경험과 직접 체크한 항목을 기기에 기록합니다.
**두 모드 결과 저장**은 첫날의 날짜를 제외한 JSON 파일을 내려받습니다.
다운로드와 운영체제 공유창의 처리 결과만 알 수 있으며 받는 사람은 기록하지 않습니다.
**검수 기록 삭제 및 중지**는 두 모드의 검수 기록만 지웁니다.
서버에 자동 전송하지 않습니다. 브라우저에서 사이트 데이터를 지우면
같은 출처의 다른 게임과 미리보기까지 진행 상황과 명장면이 삭제될 수 있습니다.

## What the game sends

**No automatic reporting, accounts, ads or third-party trackers.**

## Third-party requests

Both game entry points load fonts from the game host. The host receives
ordinary requests for the game and its assets. Its normal access logs can
include the IP address and user agent. The publisher does not receive any
of the optional on-device alpha reports through this process.

## Game audio and input

The baseball game synthesises sound with the Web Audio API. The melee game also loads music and sound assets from the game host. Input is processed on-device.

## Children

The games do not request names, contact information or age.

## Contact

Questions about this notice can go to the rights holder via the repository's
public issue tracker.
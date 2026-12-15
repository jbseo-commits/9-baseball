# 원정 20종 검수

## 전용 자원과 완성기

검은 검사는 검기, 리브는 장력, 카르나는 열기, 세라는 철벽, 이네스는 잔영을 사용합니다. 전투 정보 창에서 충전 조건과 효과를 확인할 수 있습니다. 전투마다 두 칸으로 시작하며 활성화를 취소하면 소모되지 않습니다. 관통탄의 완전 방어에는 정밀 받기가 필요합니다.

저장소 루트에서 아래와 같이 카드 선택, 실제 발동한 기술, 턴별 충전량, HP와 승패를 검증합니다. 다른 경로 묶음은 `ROUTE_DIR`로 `best`와 `proof.json`을 담은 폴더를 지정합니다.

```powershell
node scripts/melee-expedition/verify.cjs
$env:BALANCE_OUT = 'artifacts/balance.json'
node scripts/melee-expedition/balance.cjs 15
```

시드 1~15의 20개 경로에 같은 보상 선택 기준과 전투 점수를 적용한 자동 플레이 결과입니다. 분모는 각 300회입니다. 1~5는 조정에 사용했고 6~15는 이후 확인용으로 구분했습니다. 아래 비교의 세 방식 모두 일반 방어의 중심과 CONNECT 보정을 적용합니다.

| 운용 | 첫 보스 처치 | 완주 | 시드 6~15 완주 |
| --- | ---: | ---: | ---: |
| 전용 자원 비활성 | 258 | 158 | 104/200 |
| 전용 자원 자유 | 270 | 190 | 127/200 |
| 관통에만 정밀 사용, 자원 자유 | 217 | 145 | 96/200 |

완성기 촬영용 20회는 이 통계와 별도입니다. 최적 카드 조합이나 사람의 승률은 이 표로 판정할 수 없습니다. 관통에만 정밀을 쓴 경우 카르나의 후반 생존율을 더 검토할 필요가 있습니다.


이 폴더는 저장소의 `scripts/melee-expedition`에 둡니다. 검은 검사, 리브, 카르나, 세라, 이네스 순으로 인물당 네 경로를 재생합니다. 완주 가능한 시드를 선별한 기능 시험이므로 일반적인 승률을 나타내지 않습니다.

게임에서 허용하는 새 원정 주소로 시작합니다. 브라우저 컨텍스트를 매번 새로 만들고, 화면에 나온 손패의 종류와 순서가 미리 찾은 경로와 일치하는지 먼저 확인합니다. 카드 버튼과 1~9 부위 키, 보상 선택, 교체, 전용기 예약을 DOM에 자동 입력합니다. 한 원정에서 지정한 완성기 한 턴은 기본 속도로 끝까지 보고 나머지 턴은 게임 자체의 넘기기 버튼을 누릅니다. 저장 데이터를 넣거나 전투 결과를 변조하지 않습니다.

- 각 경로 파일의 bestCast는 1부터 시작하는 전투 번호와 턴 번호입니다.
- play.webm은 원정 전체를 녹화한 864×486 Playwright 원본입니다. 자동 입력과 게임 자체의 넘기기가 포함됩니다.
- live.gif는 해당 턴의 손패에서 방어와 완성기 발동, 결과까지 플레이 영상을 576×324, 초당 12장으로 변환한 파일입니다.
- action.gif는 게임 캔버스에서 직접 읽은 원본 해상도 동작 발췌입니다. 게임 시간에 맞추고 반복 마지막 장면에 380ms를 둡니다. 캔버스 밖에 있는 HTML 정보창은 포함하지 않습니다.
- share.gif는 같은 동작의 자세가 바뀌는 순간만 골라 용량을 줄였습니다. 움직임의 부드러움과 타격 시간은 원본 영상과 action.gif에서 확인합니다.
- draw.png, plan.png, result.png, cleared.png는 실제 브라우저 캡처입니다.
- cells 폴더는 실행 중 실제로 사용한 텍스처 셀입니다. 프레임 이름이 달라도 같은 그림이면 해시가 같습니다.
- fight-1.json부터 fight-10.json까지 각 전투의 기록 저장 버튼으로 내려받은 내역입니다. 각 턴의 체력과 적 HP, 거리, 승리 여부를 대조합니다.
- geometry.json은 게임 화면에 그려진 스프라이트의 좌표 변환을 이용해 계산한 손발과 날 끝, 9개 표적 위치와 실제 궤적 끝점, 판정 위치 사이의 차이를 기록합니다. RGBA 전체와 높이 160 중 100~149번째 줄의 픽셀 비교를 분리했습니다. 하단에는 장비와 의상도 포함될 수 있습니다.
- index.json의 실제 판정과 수치 검증은 미술 품질이나 모든 플레이어의 승률을 보증하지 않습니다. 실행 경로는 완주 가능한 시드로 미리 선별했습니다.

## 실행

Node.js, pnpm, npm, Python 3.10 이상, ffmpeg를 준비합니다. 저장소 루트에서 PowerShell로 실행합니다. ffmpeg가 PATH에 없다면 FFMPEG에 실행 파일의 전체 경로를 넣습니다. 전체 캡처에는 수 GB의 빈 공간이 필요합니다.

```powershell
pnpm install --frozen-lockfile
pnpm run build:review
Push-Location scripts/melee-expedition
npm install --no-package-lock
npx playwright install chromium
Pop-Location
python -m pip install 'Pillow>=10'
$env:OUT = 'artifacts/kinetic'
$env:CLIP_PYTHON = (Get-Command python).Source
$env:LANES = '1'
node scripts/melee-expedition/live.cjs all
python -X utf8 scripts/melee-expedition/audit.py
python -X utf8 scripts/melee-expedition/labels.py
node scripts/melee-expedition/video-health.cjs
python -X utf8 scripts/melee-expedition/timing.py --save
python -X utf8 scripts/melee-expedition/kits.py
```

기본 빌드 폴더는 dist, 로컬 포트는 5449입니다. STAGE와 PORT로 바꿀 수 있습니다. EXTERNAL=1이면 해당 포트에 이미 떠 있는 로컬 서버를 사용합니다. MELEE_ROOT는 소스 저장소 위치로 기본값은 현재 폴더입니다. OUT을 바꾸면 이전 결과를 보존합니다. LANES는 동시 원정 수입니다. 이번 검수에는 Windows D3D11과 두 개의 원정을 사용했습니다.

특정 기술만 확인할 때는 live.cjs의 all과 audit.py의 빈 인수 대신 각각 hero-0 liv-0처럼 입력합니다. 일부 경로만 검수하면 index-partial.json으로 끝냅니다. 나머지 네 명령은 20개 전체 실행 시 사용합니다.

## 모바일 소개와 갈림길 검사

실행 전 `$env:PHONE_CHECK = '1'`을 설정하고 `node scripts/melee-expedition/live.cjs hero-0`을 실행합니다. 320×480, 393×774, 568×320, 915×412에서 세 지역과 보스 소개, 갈림길을 차례로 확인합니다. 대사 폭, 보스 그림과의 겹침, 경로명 잘림, 버튼 중앙의 터치 가능 여부를 검사하며 해당 폴더에 PNG를 남깁니다. 일반 녹화 시에는 `$env:PHONE_CHECK = '0'`을 씁니다.

## 관찰 방법

검수 턴에서만 배포 빌드의 무대 tick과 runCue를 감싸 원래 함수를 호출한 뒤 기록합니다. 무대가 갱신되면 장면을 한 번 더 그려 캔버스 픽셀, 실제 텍스처, 발과 무기 끝 좌표를 읽습니다. 게임 시계와 난수, 저장 상태를 수정하지 않습니다. 픽셀 읽기와 기기 성능에 따라 캡처 수와 WebM 길이는 달라질 수 있습니다.

timing.json에는 브라우저 경과 시간 대비 누적 게임 시간의 비율을 턴 전체와 완성기 구간으로 나눠 저장합니다. 게임 내 감속이 포함된 턴은 1보다 작을 수 있습니다. 전체 WebM은 원속도이고 live.gif는 해당 영상을 초당 12장으로 변환한 발췌입니다. action.gif와 share.gif는 게임의 내부 시간을 따릅니다. GIF는 클립마다 고정된 256색 팔레트를 사용합니다. 원색 판정은 PNG를 기준으로 합니다.

## 두 조합으로 같은 완성기 검증

위의 실행 환경을 준비한 뒤 저장소 루트에서 실행합니다. 매 검사에서 새 출력 폴더를 지정하세요. `verify.cjs`는 선택한 경로 묶음의 `proof.json`을 다시 씁니다. [원정 결과와 대표 GIF](../../docs/melee/combat-review/README.md)도 확인할 수 있습니다.

```powershell
$env:COMPARISON = 'artifacts/comparison'
$env:CLIP_PYTHON = (Get-Command python).Source
$env:LANES = '1'
$env:OPENING_CASE = $null
foreach ($side in 'a', 'b') {
    $env:OUT = "$env:COMPARISON/$side"
    $env:ROUTE_DIR = if ($side -eq 'a') { 'scripts/melee-expedition/routes' } else { 'scripts/melee-expedition/alternate' }
    $env:WATCH_TURNS = if ($side -eq 'a') { '{"hero-2":["1-1","1-3","4-5","6-1"],"liv-0":["1-1","6-3","10-5"],"liv-2":["6-1"],"karna-0":["5-3"],"sera-2":["6-1"],"ines-1":["7-5"]}' } else { '{}' }
    node scripts/melee-expedition/verify.cjs
    node scripts/melee-expedition/live.cjs all
    python -X utf8 scripts/melee-expedition/audit.py
    python -X utf8 scripts/melee-expedition/labels.py
    python -X utf8 scripts/melee-expedition/audit-expedition.py
    node scripts/melee-expedition/video-health.cjs
    python -X utf8 scripts/melee-expedition/timing.py --save
}
node scripts/melee-expedition/compare.cjs
$env:WATCH_TURNS = $null
$env:ROUTE_DIR = $null
$env:OUT = "$env:COMPARISON/lesson"
$env:OPENING_CASE = 'lesson'
node scripts/melee-expedition/live.cjs hero-0 liv-0 hero-2 liv-2 karna-0 karna-2 sera-0 sera-2 ines-0 ines-2
$env:OUT = "$env:COMPARISON/pair"
$env:OPENING_CASE = 'pair'
node scripts/melee-expedition/live.cjs ines-0
$env:OPENING_CASE = $null
```

두 묶음의 입력과 마지막 방어 이후 자세, 처치 순서, 지지발 오차는 `pairs.json`에 기록됩니다. `matched`가 참인 경우에만 동일 시드·전투·턴과 손패를 검사합니다. 추가 연계 도전과 첫 보스는 첫 예고부터 달라져 별도로 녹화하며 전체 원정 통계에서 제외합니다.

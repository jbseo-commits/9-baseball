# 9연타 도전과 원정 방어 검수

전투 팔레트 변경 후에는 원화의 픽셀에 게임과 동일한 색상표를 한 번 적용해 비교합니다. 검수 폴더의 `palette_reference.py`에서 Node.js를 호출하며 알파와 각 칸의 좌표는 그대로 검사합니다. 원화 교체 전 영상은 해당 시점의 코드에서 검증합니다.

저장소의 scripts/melee-expedition에 설치한 Playwright와 Chromium, Pillow, ffmpeg를 씁니다. 저장소 루트에서 배포용 빌드를 먼저 만듭니다.

```powershell
pnpm run build:review
$env:OUT = 'artifacts/practice'
$env:LANES = '2'
node scripts/melee-expedition/nine.cjs all
python -X utf8 scripts/melee-expedition/audit-nine.py
python -X utf8 scripts/melee-expedition/nine-media.py
```

특정 인물만 확인할 때는 all과 audit-nine.py의 빈 인수에 각각 karna karna-miss처럼 입력합니다. 기존에 선택한 결과를 덮어쓰지 않게 OUT을 새 폴더로 지정합니다. 기본 빌드는 dist, 포트는 5450입니다. STAGE와 PORT로 바꿀 수 있습니다.

## 두 가지 배치

- 기본 검수에서는 브라우저에서 완성 덱을 열고 9연타 도전을 누릅니다. 추천된 첫 손패 세 장을 화면에 안내된 부위 키로 놓고 완성기를 예약합니다. 삼단 연사는 2·1·3, 5·4·6, 8·7·9 순서입니다.
- 이름 끝에 -miss를 붙인 대조군에서는 첫 손패 중 두 장을 떨어진 부위에 놓습니다. 가드, 패링, 피격이 한 턴에 섞입니다. 피격되면 체력이 줄고 9존 연속 방어 문구가 뜨지 않아야 합니다. 개별 완성기는 별도의 발동 조건에 따라 피격 뒤에도 나올 수 있습니다.
- 이 연습에서는 원정에 입장하지 않습니다. 20개 원정의 녹화와 로그는 별도로 확인합니다. 모든 경로는 사례 검수용으로 선별했으므로 일반적인 승률이나 패링 확률의 표본으로 삼지 않습니다.

## 확인할 자료

- play.webm에는 기본 속도 조작과 2턴 시작까지가 포함됩니다. live.gif는 턴 확정 약 1.75초 전부터의 WebM 영상을 576×324, 초당 12.5장으로 변환한 파일입니다. GIF 색상은 클립별 고정 팔레트를 씁니다.
- 각 record.json에는 입력, 화면에서 읽은 판정 문구, HP, 표시된 텍스처, 투사체 발사와 접촉 시점, 재생된 자세가 기록됩니다. audit.json에서 자세별 시간과 PNG 파일명을 확인합니다.
- 각 동작 갱신 시점에 아홉 개 표식의 실제 그리기 명령을 확인합니다. 각 타격은 직후 캔버스에서 아홉 표식의 색상을 검증합니다. 검수 기준은 해당 표식의 화면 좌표 주변 3×3 픽셀 중 하나 이상이 기준색의 50~105% 밝기에서 채널별 오차 20 이내인 경우입니다. 구석의 어두워지는 효과를 반영합니다. 마커의 가독성은 영상으로 추가 확인합니다.
- maxSocketDrift와 maxImpactDrift는 무대 좌표 기준 거리입니다. 캐릭터의 호흡과 이동, 반올림을 포함해 실제 회전 및 확대가 적용된 텍스처의 위치와 비교합니다.
- 이네스의 연발 방패병 교전은 일부 접촉에서 쌍검 연계 전용 자세를 사용합니다. 이 경우 궤적과 접촉이 같은 자세를 쓰는지, 두 번째 칼과 기본 방어 자세로 돌아오는지 확인합니다.
- 별도 원정 검수에서는 기존 원정 기록 도구 실행 뒤 같은 OUT에서 다음 명령을 실행하면 defense.json에 완성기 직전의 실제 방어 동작과 접촉 기록이 남습니다.

```powershell
python -X utf8 scripts/melee-expedition/audit-expedition.py
```

## 강반격, 피격과 중거리 패링

세 인물의 일반 결투도 비교할 수 있습니다. 밀착 결투 시드 1에서 머리에 정밀 받기를 놓고 강반격을 사용합니다. 시드 3에서는 공격이 향하지 않은 부위를 골라 상중하 피격을 차례로 확인합니다. 이네스는 연발 방패병을 상대할 때 쌍검 전용 자세로 연결하므로 시드 2의 중거리 결투에서 복부 방어 직후의 일반 자세를 별도로 확인합니다.

```powershell
$env:OUT = 'artifacts/duels'
node scripts/melee-expedition/nine.cjs duels
node scripts/melee-expedition/nine.cjs ines-release
python -X utf8 scripts/melee-expedition/duel-media.py
```

원정, 연습과 결투 결과를 각각 artifacts/expedition, artifacts/practice, artifacts/duels에 저장한 경우 아래 명령으로 세 인물의 방어 전환과 피격, 강반격 원본 72장을 검사합니다. 실제 사용한 텍스처를 PNG에서 해독한 RGBA와 픽셀 단위로 대조합니다.

```powershell
$env:PARITY_OUT = 'artifacts'
python -X utf8 scripts/melee-expedition/response-proof.py
```

## 적의 준비와 발사

저장소 루트에서 아래 명령으로 적 6종의 실제 전투 렌더러를 검사합니다. 시드와 비어 있는 방어 계획으로 전투를 계산하고 30Hz로 진행해 15fps의 전장 PNG와 검증 기록을 저장합니다. 화면 조작을 포함한 원정 녹화는 위의 별도 원정 도구를 사용합니다.

```powershell
$env:CHROME_CHANNEL = 'chromium'
node scripts/melee-expedition/enemy-stage.cjs . artifacts/enemies
```
